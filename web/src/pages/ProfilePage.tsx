import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import Navbar from '../components/Navbar';
import { 
  Sparkles, LogOut, Crown, Clock, CheckCircle2, 
  ArrowRight, User, CreditCard, ShieldCheck, Zap, Star
} from 'lucide-react';

interface Plan {
  key: string;
  label: string;
  price: number;
  days: number;
  months: string;
  checkout_url: string;
  badge?: string;
  highlight?: boolean;
}

const PLANS: Plan[] = [
  {
    key: 'trimestral',
    label: '3 Meses',
    price: 27,
    days: 90,
    months: '3 meses',
    checkout_url: 'https://ggcheckout.com/checkout/superugc-3m', // Substitua pelo link real
    badge: 'Mais Popular',
    highlight: false,
  },
  {
    key: 'semestral',
    label: '6 Meses',
    price: 57,
    days: 180,
    months: '6 meses',
    checkout_url: 'https://ggcheckout.com/checkout/superugc-6m', // Substitua pelo link real
    highlight: true,
    badge: 'Melhor Custo-Benefício',
  },
  {
    key: 'anual',
    label: '1 Ano',
    price: 97,
    days: 365,
    months: '12 meses',
    checkout_url: 'https://ggcheckout.com/checkout/superugc-1ano', // Substitua pelo link real
    highlight: false,
  },
];

function PlanCard({ plan, email, isCurrentPlan }: { plan: Plan; email: string; isCurrentPlan?: boolean }) {
  const handleCheckout = () => {
    const emailParam = email ? `?email=${encodeURIComponent(email)}` : '';
    window.open(`${plan.checkout_url}${emailParam}`, '_blank');
  };

  return (
    <div
      className={`relative rounded-2xl border p-5 flex flex-col gap-4 transition-all duration-300 ${
        plan.highlight
          ? 'border-accent bg-gradient-to-b from-accent/5 to-transparent shadow-lg shadow-accent/10 scale-[1.02]'
          : 'border-border-light bg-white hover:border-accent/40 hover:shadow-md'
      }`}
    >
      {/* Badge */}
      {plan.badge && (
        <div className={`absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full whitespace-nowrap ${
          plan.highlight
            ? 'bg-accent text-white shadow-sm'
            : 'bg-zinc-800 text-white'
        }`}>
          <Star className="h-2.5 w-2.5 fill-current" />
          {plan.badge}
        </div>
      )}

      {isCurrentPlan && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500 text-white whitespace-nowrap">
          <CheckCircle2 className="h-2.5 w-2.5" />
          Plano Atual
        </div>
      )}

      <div>
        <p className="text-[12px] font-semibold text-text-muted uppercase tracking-wide mb-1">{plan.label}</p>
        <div className="flex items-end gap-1">
          <span className="text-[11px] text-text-secondary font-medium">R$</span>
          <span className="text-3xl font-bold text-foreground leading-none">{plan.price}</span>
        </div>
        <p className="text-[12px] text-text-muted mt-1">por {plan.months}</p>
      </div>

      <ul className="flex flex-col gap-2 text-[12px] text-text-secondary">
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          Acesso ilimitado à biblioteca
        </li>
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          {plan.days} dias de acesso
        </li>
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          Todos os novos avatares incluídos
        </li>
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          Prompts de imagem e vídeo
        </li>
      </ul>

      <button
        onClick={handleCheckout}
        className={`w-full py-3 rounded-full font-bold text-[13px] flex items-center justify-center gap-2 transition-all duration-200 mt-auto ${
          plan.highlight
            ? 'bg-accent text-white hover:bg-accent-hover shadow-md shadow-accent/20 hover:-translate-y-0.5'
            : 'bg-zinc-900 text-white hover:bg-zinc-800 hover:-translate-y-0.5'
        } active:translate-y-0 active:scale-95`}
      >
        <CreditCard className="h-3.5 w-3.5" />
        Assinar Agora
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [sessionUser, setSessionUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        navigate('/login');
        return;
      }
      setSessionUser(session.user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        navigate('/login');
      } else {
        setSessionUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);


  useEffect(() => {
    async function fetchProfile() {
      if (!sessionUser) return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .single();
        if (error) throw error;
        setProfile(data);
      } catch (err) {
        console.warn('Erro ao carregar perfil:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, [sessionUser]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  // Compute plan info
  const status = profile?.status || 'Gratuito';
  const isPremium = status === 'Premium';
  const isExpired = status === 'Expirado';

  const expiresAt = profile?.access_expires_at ? new Date(profile.access_expires_at) : null;
  const now = new Date();

  const daysRemaining = expiresAt
    ? Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  // Find which plan the user is likely on based on days remaining
  const detectPlan = () => {
    if (!isPremium || !expiresAt) return null;
    if (daysRemaining > 180) return 'anual';
    if (daysRemaining > 60) return 'semestral';
    if (daysRemaining > 0) return 'trimestral';
    return null;
  };
  const currentPlanKey = detectPlan();

  // Progress bar value (0-100)
  const progressPercent = (() => {
    if (!isPremium || !expiresAt) return 0;
    const totalDays = currentPlanKey === 'anual' ? 365 : currentPlanKey === 'semestral' ? 180 : 90;
    return Math.round((daysRemaining / totalDays) * 100);
  })();

  // Email initials
  const emailInitials = sessionUser?.email
    ? sessionUser.email.slice(0, 2).toUpperCase()
    : 'U';

  const statusConfigMap: Record<string, { label: string; color: string; icon: any }> = {
    Premium: { label: 'Premium Ativo', color: 'text-accent bg-accent/10 border-accent/20', icon: Sparkles },
    Expirado: { label: 'Acesso Expirado', color: 'text-red-600 bg-red-50 border-red-200', icon: Clock },
    Gratuito: { label: 'Plano Gratuito', color: 'text-text-secondary bg-zinc-100 border-zinc-200', icon: User },
  };

  const statusConfig = statusConfigMap[status] || { label: status, color: 'text-text-secondary bg-zinc-100 border-zinc-200', icon: User };

  const StatusIcon = statusConfig.icon;

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* Background decorative */}
      <div className="absolute top-0 right-0 w-[40%] aspect-square rounded-full bg-accent/5 blur-[120px] pointer-events-none" />

      <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col gap-8">
        
        {/* Header: User Info */}
        <section className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Avatar/Initials */}
          <div className="relative">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-accent/20 to-accent/5 border border-accent/20 flex items-center justify-center text-2xl font-bold text-accent select-none">
              {emailInitials}
            </div>
            {isPremium && (
              <div className="absolute -bottom-1.5 -right-1.5 bg-accent rounded-full p-1 shadow-md">
                <Crown className="h-3 w-3 text-white" />
              </div>
            )}
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-title text-2xl sm:text-3xl text-foreground">Meu Perfil</h1>
              <span className={`flex items-center gap-1.5 text-[12px] font-bold px-3 py-1 rounded-full border ${statusConfig.color}`}>
                <StatusIcon className="h-3.5 w-3.5" />
                {statusConfig.label}
              </span>
            </div>
            <p className="text-text-secondary text-[14px] mt-1">{sessionUser?.email}</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-[13px] font-semibold text-text-secondary hover:text-red-500 transition-colors px-3 py-2 rounded-xl hover:bg-red-50 border border-transparent hover:border-red-100"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </section>

        {/* Plan Card */}
        {isPremium && expiresAt && (
          <section className="bg-white rounded-2xl border border-border-light p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-sans font-bold text-lg text-foreground">Seu Plano Atual</h2>
                <p className="text-text-secondary text-[13px] mt-0.5">
                  Acesso ativo até {expiresAt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span className="text-[12px] font-bold text-emerald-700">Ativo</span>
              </div>
            </div>

            {/* Days remaining */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-semibold text-text-secondary flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Dias restantes
                </span>
                <span className={`text-[13px] font-bold ${daysRemaining <= 7 ? 'text-red-500' : daysRemaining <= 30 ? 'text-amber-500' : 'text-emerald-600'}`}>
                  {daysRemaining} dias
                </span>
              </div>
              <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    daysRemaining <= 7 ? 'bg-red-500' : daysRemaining <= 30 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(2, progressPercent)}%` }}
                />
              </div>
              {daysRemaining <= 30 && (
                <p className="text-[11px] text-amber-600 font-semibold mt-2 flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Sua assinatura expira em breve. Renove para não perder o acesso!
                </p>
              )}
            </div>

            {/* Upgrade hint */}
            <div className="text-[12px] text-text-muted border-t border-border-light pt-4">
              Quer estender seu acesso? Escolha um plano abaixo para renovar ou fazer upgrade.
            </div>
          </section>
        )}

        {/* Expired Banner */}
        {isExpired && (
          <section className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center gap-4">
            <div className="shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <Clock className="h-5 w-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-[14px] text-red-700">Seu acesso expirou</p>
              <p className="text-[12px] text-red-600 mt-0.5">Assine um dos planos abaixo para voltar a ter acesso ilimitado à biblioteca.</p>
            </div>
          </section>
        )}

        {/* Free user banner */}
        {status === 'Gratuito' && (
          <section className="bg-gradient-to-r from-accent/10 to-accent/5 border border-accent/20 rounded-2xl p-5 flex items-center gap-4">
            <div className="shrink-0 w-10 h-10 bg-accent/20 rounded-full flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-accent" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-[14px] text-foreground">Desbloqueie acesso completo</p>
              <p className="text-[12px] text-text-secondary mt-0.5">Assine um plano e tenha acesso ilimitado a todos os avatares, prompts e novidades semanais.</p>
            </div>
          </section>
        )}

        {/* Plans Section */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <Crown className="h-5 w-5 text-accent" />
            <h2 className="font-sans font-bold text-lg text-foreground">
              {isPremium ? 'Renovar ou Fazer Upgrade' : 'Escolha seu Plano'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-4 mt-4">
            {PLANS.map((plan) => (
              <PlanCard
                key={plan.key}
                plan={plan}
                email={sessionUser?.email || ''}
                isCurrentPlan={currentPlanKey === plan.key}
              />
            ))}
          </div>

          <p className="text-center text-[11px] text-text-muted mt-6">
            🔒 Pagamento 100% seguro via ggCheckout. Após a confirmação, seu acesso é liberado automaticamente.
          </p>
        </section>

        {/* Quick links */}
        <section className="flex items-center justify-center gap-6 text-[13px] text-text-secondary border-t border-border-light pt-6">
          <Link to="/" className="hover:text-foreground transition-colors flex items-center gap-1.5 font-semibold">
            ← Voltar ao catálogo
          </Link>
        </section>
      </main>
    </div>
  );
}
