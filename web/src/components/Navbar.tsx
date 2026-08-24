import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { LogOut, User, Sparkles, AlertCircle, Sun, Moon } from 'lucide-react';

// Dark mode helper
function useDarkMode() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return { isDark, toggle: () => setIsDark(prev => !prev) };
}

export default function Navbar() {
  const navigate = useNavigate();
  const [sessionUser, setSessionUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const { isDark, toggle: toggleDark } = useDarkMode();

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessionUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    async function fetchProfile() {
      if (!sessionUser) {
        setProfile(null);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .single();

        if (error) throw error;
        setProfile(data);
      } catch (err) {
        console.warn('Erro ao obter perfil do usuário:', err);
      }
    }

    fetchProfile();
  }, [sessionUser]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const getStatusBadge = () => {
    if (!profile) return null;
    const status = profile.status || 'Gratuito';

    if (status === 'Premium') {
      return (
        <span className="flex items-center gap-1 text-[11px] font-bold text-accent bg-accent/10 px-2 py-0.5 rounded-full border border-accent/20">
          <Sparkles className="h-3 w-3 fill-accent" />
          Premium
        </span>
      );
    } else if (status === 'Expirado') {
      return (
        <span className="flex items-center gap-1 text-[11px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
          <AlertCircle className="h-3 w-3" />
          Expirado
        </span>
      );
    }
    return (
      <span className="text-[11px] font-bold text-text-secondary bg-zinc-100 px-2 py-0.5 rounded-full border border-zinc-200">
        Gratuito
      </span>
    );
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-background/90 backdrop-blur-md border-b border-border-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between transition-all">
        <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <img 
            src="/assets/logo/logo horizontal fundo transparente.png" 
            alt="Super UGC" 
            className="h-12 sm:h-16 md:h-20 scale-[1.4] sm:scale-[1.6] md:scale-[1.8] origin-left object-contain -my-2 select-none pointer-events-none"
          />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Dark/Light Mode Toggle */}
          <button
            onClick={toggleDark}
            className="p-2 rounded-xl border border-border-light bg-white hover:border-text-secondary hover:bg-zinc-50 transition-all"
            title={isDark ? 'Modo Claro' : 'Modo Escuro'}
          >
            {isDark
              ? <Sun className="h-4 w-4 text-amber-500" />
              : <Moon className="h-4 w-4 text-text-secondary" />
            }
          </button>

          {sessionUser ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* User info chip — clickable to profile */}
              <Link
                to="/perfil"
                className="hidden sm:flex items-center gap-2 text-xs text-text-secondary font-medium mr-1 bg-zinc-50 border border-border-light rounded-full pl-2 pr-3 py-1 hover:border-accent/30 hover:bg-white transition-all"
              >
                <span className="h-5 w-5 rounded-full bg-zinc-200 flex items-center justify-center text-text-secondary">
                  <User className="h-3.5 w-3.5" />
                </span>
                <span className="truncate max-w-[120px]">{sessionUser.email}</span>
                {getStatusBadge()}
              </Link>

              {/* Mobile: only status badge linking to profile */}
              <Link to="/perfil" className="sm:hidden">
                {getStatusBadge()}
              </Link>

              {profile?.status === 'Expirado' && (
                <Link 
                  to="/acesso-expirado" 
                  className="hidden md:flex text-[12px] font-bold text-red-500 hover:underline mr-1"
                >
                  Reativar acesso
                </Link>
              )}

              <button 
                onClick={handleLogout} 
                className="text-[13px] font-semibold text-text-secondary hover:text-foreground transition-colors px-2 flex items-center gap-1.5"
                title="Sair"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="text-[13px] font-semibold text-text-secondary hover:text-foreground transition-colors px-2">Entrar</Link>
              <Link to="/login?signup=true" className="btn-primary px-5 py-2 text-[13px] h-9 shadow-sm shadow-accent/20">Criar conta</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
