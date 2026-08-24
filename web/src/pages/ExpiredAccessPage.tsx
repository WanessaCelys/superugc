import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { AlertOctagon, ArrowLeft, CreditCard, Loader2 } from 'lucide-react';
import businessRules from '../business_rules.json';

export default function ExpiredAccessPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function getSession() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user && user.email) {
          setEmail(user.email);
        }
      } catch (err) {
        console.error('Error fetching user email:', err);
      } finally {
        setIsLoading(false);
      }
    }
    getSession();
  }, []);

  const handleReactivate = () => {
    const baseCheckoutUrl = businessRules.billing.checkout_url || 'https://ggcheckout.com/checkout/id';
    const emailParam = email ? `?email=${encodeURIComponent(email)}` : '';
    window.location.href = `${baseCheckoutUrl}${emailParam}`;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decorative Blur Circle */}
      <div className="absolute top-[-20%] right-[-10%] w-[50%] aspect-square rounded-full bg-red-500/5 blur-[100px] pointer-events-none"></div>

      {/* Back button */}
      <button 
        onClick={() => navigate('/')} 
        className="absolute top-6 left-6 flex items-center gap-2 text-text-secondary hover:text-foreground transition-colors font-medium text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        Ir para o catálogo público
      </button>

      <div className="max-w-md w-full saas-card p-8 sm:p-10 flex flex-col gap-6 bg-white relative z-10 border-red-100 shadow-lg shadow-red-500/5">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="h-14 w-14 rounded-full bg-red-50 flex items-center justify-center text-red-500 border border-red-100">
            <AlertOctagon className="h-7 w-7" />
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-title text-2xl sm:text-3xl text-foreground">
              Acesso Expirado
            </h2>
            <p className="text-text-secondary text-[14px] leading-relaxed">
              Sua assinatura expirou. Clique no botão abaixo para atualizar seus dados de pagamento e restabelecer seu acesso ilimitado à biblioteca.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <button
              onClick={handleReactivate}
              className="btn-primary w-full py-3.5 text-[15px] shadow-lg shadow-accent/20 flex items-center justify-center gap-2"
            >
              <CreditCard className="h-4 w-4" />
              Reativar Assinatura
            </button>
            <button
              onClick={() => navigate('/')}
              className="btn-secondary w-full py-3 text-[14px]"
            >
              Voltar ao catálogo
            </button>
          </div>
        )}

        <div className="text-center text-[11px] text-text-muted mt-2 border-t border-border-light pt-5">
          {email && (
            <p className="font-medium">
              Logado como: <span className="text-text-secondary">{email}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
