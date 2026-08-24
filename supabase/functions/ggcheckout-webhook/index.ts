import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? "";
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? "";
    const webhookSecret = Deno.env.get('WEBHOOK_SECRET') ?? "";
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration env variables.");
    }

    // Validate webhook authenticity
    if (webhookSecret) {
      const headerSecret = req.headers.get('x-webhook-secret') 
        || req.headers.get('authorization')?.replace('Bearer ', '');
      
      if (headerSecret !== webhookSecret) {
        console.warn("Webhook request rejected: invalid secret.");
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      console.warn("WEBHOOK_SECRET not configured. Skipping auth validation.");
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload = await req.json();
    console.log("Webhook payload received:", JSON.stringify(payload));

    // Extract email from typical webhook structures
    const email = payload.email || 
                  payload.buyer_email || 
                  payload.customer_email || 
                  payload.user_email || 
                  payload.customer?.email || 
                  payload.data?.email ||
                  payload.payment?.customer?.email;
                  
    if (!email) {
      console.warn("Email not found in webhook payload:", payload);
      return new Response(JSON.stringify({ error: "Email not found in payload" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract event/status
    const event = (payload.event || payload.status || payload.type || payload.payment?.status || "").toLowerCase();
    
    // Determine status
    let newStatus = 'Gratuito';
    let expiresAt: string | null = null;

    const approvalEvents = [
      "pix paid", "pix_paid", "card paid", "card_paid", "payment.paid", 
      "compra_aprovada", "assinatura_ativa", "payment.succeeded", "charge.succeeded", 
      "active", "approved", "completed", "succeeded", "paid"
    ];
    const expirationEvents = [
      "pix refunded", "pix_refunded", "card refunded", "card_refunded", "payment.refunded",
      "card failed", "card_failed", "pix failed", "pix_failed", "payment.failed",
      "pix expired", "pix_expired", "card expired", "card_expired",
      "cobranca_falhou", "reembolso", "assinatura_cancelada", "subscription.deleted", 
      "charge.failed", "refunded", "expired", "canceled", "failed"
    ];

    if (approvalEvents.includes(event)) {
      newStatus = 'Premium';
      
      // Determine duration based on plans/offers
      let days = 30; // default to monthly
      const planName = (
        payload.plan || 
        payload.product_name || 
        payload.plan_name || 
        payload.payment?.plan?.name ||
        payload.payment?.product?.name ||
        payload.payment?.offer?.name ||
        ""
      ).toLowerCase();

      const amountCents = Number(
        payload.amount || 
        payload.payment?.amount || 
        payload.price || 
        payload.payment?.price || 
        0
      );

      // Check if amount is in cents (e.g. 2700) or float (e.g. 27.00)
      const amountValue = amountCents >= 100 ? amountCents / 100 : amountCents;

      if (
        planName.includes("anual") || 
        planName.includes("1 ano") || 
        planName.includes("1_ano") || 
        planName.includes("year") || 
        Math.round(amountValue) === 97
      ) {
        days = 365;
      } else if (
        planName.includes("semestral") || 
        planName.includes("6 meses") || 
        planName.includes("6_meses") || 
        planName.includes("semester") || 
        Math.round(amountValue) === 57
      ) {
        days = 180;
      } else if (
        planName.includes("trimestral") || 
        planName.includes("3 meses") || 
        planName.includes("3_meses") || 
        planName.includes("quarter") || 
        Math.round(amountValue) === 27
      ) {
        days = 90;
      } else {
        days = 30; // default to monthly
      }
      
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + days);
      expiresAt = expireDate.toISOString();
    } else if (expirationEvents.includes(event)) {
      newStatus = 'Expirado';
      expiresAt = null;
    } else {
      console.log(`Unknown or ignored event: ${event}`);
      return new Response(JSON.stringify({ message: `Ignored unknown event: ${event}` }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update profile in database
    const { data, error } = await supabase
      .from('profiles')
      .update({ status: newStatus, access_expires_at: expiresAt })
      .eq('email', email)
      .select();

    if (error) {
      console.error("Error updating profile in Supabase:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!data || data.length === 0) {
      console.warn(`Profile not found for email: ${email}. Attempting lookup in auth users to see if profile needs creation.`);
      // If profile is not found, we could try to create one, or just return an error
      return new Response(JSON.stringify({ error: `Profile not found for email: ${email}` }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Successfully updated profile for ${email}. Status: ${newStatus}, Expires: ${expiresAt}.`);

    return new Response(JSON.stringify({ success: true, message: `Status updated to ${newStatus}` }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Webhook processing error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
