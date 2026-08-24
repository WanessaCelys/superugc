import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Mail, Lock, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isSignUpDefault = searchParams.get('signup') === 'true';

  const [isSignUp, setIsSignUp] = useState(isSignUpDefault);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sync state with URL search params when it changes
  useEffect(() => {
    setIsSignUp(searchParams.get('signup') === 'true');
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (isForgotPassword) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/login`,
        });
        if (error) throw error;
        setSuccessMsg('E-mail de recuperação enviado! Verifique sua caixa de entrada.');
      } catch (err: any) {
        setErrorMsg(err.message || 'Erro ao enviar e-mail de recuperação.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (isSignUp) {
      if (password !== confirmPassword) {
        setErrorMsg('As senhas não coincidem.');
        setIsLoading(false);
        return;
      }
      if (password.length < 6) {
        setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (data.user && data.session === null) {
          setSuccessMsg('Cadastro realizado! Por favor, verifique seu e-mail para confirmar a conta.');
        } else {
          setSuccessMsg('Cadastro realizado com sucesso!');
          setTimeout(() => navigate('/'), 1500);
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Ocorreu um erro ao cadastrar.');
      } finally {
        setIsLoading(false);
      }
    } else {
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        navigate('/');
      } catch (err: any) {
        setErrorMsg(err.message || 'E-mail ou senha inválidos.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decorative Blur Circles */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] aspect-square rounded-full bg-accent/5 blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] aspect-square rounded-full bg-accent/5 blur-[100px] pointer-events-none"></div>

      {/* Back button */}
      <button 
        onClick={() => navigate('/')} 
        className="absolute top-6 left-6 flex items-center gap-2 text-text-secondary hover:text-foreground transition-colors font-medium text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao catálogo
      </button>

      <div className="max-w-md w-full saas-card p-8 sm:p-10 flex flex-col gap-6 bg-white relative z-10">
        <div className="flex flex-col items-center gap-2 text-center">
          <img 
            src="/assets/logo/logo horizontal fundo transparente.png" 
            alt="Super UGC Logo" 
            className="h-10 sm:h-12 object-contain mb-2"
          />
          <h2 className="font-title text-2xl sm:text-3xl text-foreground">
            {isForgotPassword ? 'Recuperar senha' : isSignUp ? 'Criar sua conta' : 'Entrar na plataforma'}
          </h2>
          <p className="text-text-secondary text-[14px]">
            {isForgotPassword
              ? 'Informe seu e-mail e enviaremos um link para redefinir sua senha'
              : isSignUp 
                ? 'Comece agora mesmo a explorar avatares realistas' 
                : 'Faça login para gerenciar sua assinatura e acessar os prompts'}
          </p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 text-sm p-3.5 rounded-2xl border border-red-100 flex gap-2">
            <span className="font-semibold">Erro:</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 text-emerald-600 text-sm p-3.5 rounded-2xl border border-emerald-100 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-bold text-foreground">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-text-muted" />
              <input
                type="email"
                required
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border-light bg-zinc-50 focus:bg-white focus:ring-1 focus:ring-accent focus:border-accent text-sm outline-none transition-all"
              />
            </div>
          </div>

          {!isForgotPassword && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-bold text-foreground">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-text-muted" />
                <input
                  type="password"
                  required
                  placeholder="Sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border-light bg-zinc-50 focus:bg-white focus:ring-1 focus:ring-accent focus:border-accent text-sm outline-none transition-all"
                />
              </div>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(true);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="text-[12px] text-accent hover:underline font-semibold self-end mt-0.5 transition-all"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
          )}

          {isSignUp && !isForgotPassword && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-bold text-foreground">Confirmar Senha</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-text-muted" />
                <input
                  type="password"
                  required
                  placeholder="Confirme a senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border-light bg-zinc-50 focus:bg-white focus:ring-1 focus:ring-accent focus:border-accent text-sm outline-none transition-all"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full py-3 text-sm mt-2 shadow-lg shadow-accent/20"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Carregando...
              </>
            ) : (
              isForgotPassword ? 'Enviar link de recuperação' : isSignUp ? 'Cadastrar' : 'Entrar'
            )}
          </button>
        </form>


        <div className="flex justify-center text-xs mt-2 border-t border-border-light pt-5">
          <p className="text-text-secondary font-medium">
            {isForgotPassword ? 'Lembrou a senha?' : isSignUp ? 'Já tem uma conta?' : 'Ainda não tem conta?'}
            <button
              onClick={() => {
                setIsForgotPassword(false);
                if (!isForgotPassword) setIsSignUp(!isSignUp);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="text-accent hover:underline font-bold ml-1 transition-all"
            >
              {isForgotPassword ? 'Voltar ao login' : isSignUp ? 'Faça login' : 'Cadastre-se grátis'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
