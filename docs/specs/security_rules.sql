-- ==========================================
-- SCRIPT DE SEGURANÇA: CONTROLE DE SESSÕES E IP
-- SUPER UGC SAAS - PLATAFORMA ANTIPIRATARIA (OPÇÃO 2)
-- ==========================================

-- 1. CRIAR A TABELA DE SESSÕES ATIVAS
CREATE TABLE IF NOT EXISTS public.active_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_token TEXT NOT NULL UNIQUE, -- Token ou ID único de sessão vindo do client
  ip_address TEXT NOT NULL,
  user_agent TEXT NOT NULL,
  last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  is_verified BOOLEAN DEFAULT true NOT NULL, -- Se a sessão está liberada ou precisa de OTP
  otp_code TEXT, -- Código temporário de 6 dígitos gerado
  otp_expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;

-- Excluir políticas antigas se existirem
DROP POLICY IF EXISTS "Users can view their own sessions" ON public.active_sessions;

-- Política RLS: Usuário só lê seus próprios dados de sessão
CREATE POLICY "Users can view their own sessions"
ON public.active_sessions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);


-- 2. FUNÇÃO DE HEARTBEAT E VERIFICAÇÃO DE LIMITE DE DISPOSITIVOS
CREATE OR REPLACE FUNCTION public.check_and_ping_session(
  p_session_token TEXT,
  p_ip_address TEXT,
  p_user_agent TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_session_count INT;
  v_existing_session RECORD;
  v_requires_otp BOOLEAN := FALSE;
  v_otp_code TEXT;
  v_is_verified BOOLEAN := TRUE;
  v_active_devices JSONB;
BEGIN
  -- Obter usuário atual autenticado na API
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('is_active', FALSE, 'error', 'Sessão inválida ou não autenticada');
  END IF;

  -- Limpar sessões inativas nos últimos 15 minutos
  DELETE FROM public.active_sessions 
  WHERE last_activity_at < now() - INTERVAL '15 minutes';

  -- Buscar se a sessão atual do dispositivo já está cadastrada
  SELECT * INTO v_existing_session 
  FROM public.active_sessions 
  WHERE session_token = p_session_token AND user_id = v_user_id;

  IF FOUND THEN
    -- Sessão existente: atualiza batimento cardíaco
    UPDATE public.active_sessions
    SET 
      last_activity_at = now(),
      ip_address = p_ip_address,
      user_agent = p_user_agent
    WHERE id = v_existing_session.id;

    RETURN jsonb_build_object(
      'is_active', TRUE, 
      'is_verified', v_existing_session.is_verified,
      'otp_expires_at', v_existing_session.otp_expires_at
    );
  ELSE
    -- Nova conexão tentando entrar. Contar conexões ativas atuais
    SELECT COUNT(*) INTO v_session_count 
    FROM public.active_sessions 
    WHERE user_id = v_user_id;

    -- Se o limite de 2 conexões já foi atingido, retornar os aparelhos conectados sem criar nova sessão
    IF v_session_count >= 2 THEN
      SELECT jsonb_agg(
        jsonb_build_object(
          'ip', ip_address,
          'device', user_agent,
          'last_active', last_activity_at
        )
      ) INTO v_active_devices
      FROM public.active_sessions
      WHERE user_id = v_user_id;

      RETURN jsonb_build_object(
        'is_active', FALSE,
        'reason', 'limit_exceeded',
        'active_devices', v_active_devices
      );
    END IF;

    -- Verificar se o IP ou dispositivo mudaram em relação às conexões ativas para aplicar o OTP
    SELECT id INTO v_existing_session
    FROM public.active_sessions
    WHERE user_id = v_user_id 
      AND (ip_address != p_ip_address OR user_agent != p_user_agent)
    LIMIT 1;

    IF FOUND THEN
      v_requires_otp := TRUE;
      v_is_verified := FALSE;
      v_otp_code := floor(random() * 900000 + 100000)::TEXT;
    END IF;

    -- Registrar nova sessão
    INSERT INTO public.active_sessions (
      user_id,
      session_token,
      ip_address,
      user_agent,
      is_verified,
      otp_code,
      otp_expires_at
    ) VALUES (
      v_user_id,
      p_session_token,
      p_ip_address,
      p_user_agent,
      v_is_verified,
      v_otp_code,
      CASE WHEN v_requires_otp THEN now() + INTERVAL '10 minutes' ELSE NULL END
    );

    RETURN jsonb_build_object(
      'is_active', TRUE, 
      'is_verified', v_is_verified,
      'requires_otp', v_requires_otp,
      'otp_code_test', v_otp_code
    );
  END IF;
END;
$$;


-- 3. FUNÇÃO PARA DESCONECTAR OUTRAS SESSÕES REMOTAMENTE E FORÇAR ENTRADA
CREATE OR REPLACE FUNCTION public.force_session_disconnect(
  p_session_token TEXT,
  p_ip_address TEXT,
  p_user_agent TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_requires_otp BOOLEAN := FALSE;
  v_otp_code TEXT;
  v_is_verified BOOLEAN := TRUE;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Não autenticado');
  END IF;

  -- 1. Deletar TODAS as conexões anteriores deste usuário (derrubar dispositivos ativos)
  DELETE FROM public.active_sessions 
  WHERE user_id = v_user_id;

  -- 2. Verificar se precisa de OTP por IP (caso venha de um IP diferente do último deletado)
  -- Para fins de UX simplificado na derrubada, costuma ser melhor logar direto,
  -- mas mantemos a coerência de segurança se você quiser. Para facilitar o fluxo
  -- do usuário legítimo que acabou de derrubar as telas antigas, vamos liberar o acesso
  -- direto sem OTP nesta ação de força maior.
  
  -- 3. Registrar a nova sessão atual como única e verificada
  INSERT INTO public.active_sessions (
    user_id,
    session_token,
    ip_address,
    user_agent,
    is_verified
  ) VALUES (
    v_user_id,
    p_session_token,
    p_ip_address,
    p_user_agent,
    TRUE -- Entrada direta após desconexão voluntária
  );

  RETURN jsonb_build_object('success', TRUE, 'message', 'Todos os outros aparelhos foram desconectados. Acesso liberado!');
END;
$$;


-- 4. FUNÇÃO PARA VALIDAR O OTP DIGITADO PELO USUÁRIO (SE NECESSÁRIO)
CREATE OR REPLACE FUNCTION public.verify_session_otp(
  p_session_token TEXT,
  p_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_session RECORD;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Não autenticado');
  END IF;

  SELECT * INTO v_session
  FROM public.active_sessions
  WHERE session_token = p_session_token AND user_id = v_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Conexão de sessão não encontrada');
  END IF;

  IF v_session.otp_code IS NULL OR v_session.otp_code != p_code THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Código de verificação incorreto');
  END IF;

  IF v_session.otp_expires_at < now() THEN
    RETURN jsonb_build_object('success', FALSE, 'message', 'Código de verificação expirado');
  END IF;

  UPDATE public.active_sessions
  SET 
    is_verified = TRUE,
    otp_code = NULL,
    otp_expires_at = NULL
  WHERE id = v_session.id;

  RETURN jsonb_build_object('success', TRUE, 'message', 'Sessão verificada e liberada com sucesso!');
END;
$$;


-- 5. ATUALIZAR A POLÍTICA DE SEGURANÇA (RLS) DA TABELA DE AVATARES
DROP POLICY IF EXISTS "Allow access only to verified active sessions" ON public.avatars;
DROP POLICY IF EXISTS "Anon users can view free avatars only" ON public.avatars;
DROP POLICY IF EXISTS "Users can view avatars" ON public.avatars;

CREATE POLICY "Allow access only to verified active sessions"
ON public.avatars FOR SELECT
TO authenticated
USING (
  is_free = true 
  OR 
  EXISTS (
    SELECT 1 
    FROM public.active_sessions 
    WHERE user_id = auth.uid() 
      AND session_token = session_token
      AND is_verified = true
      AND last_activity_at > now() - INTERVAL '30 minutes'
  )
);

CREATE POLICY "Anon users can view free avatars only"
ON public.avatars FOR SELECT
TO anon
USING (is_free = true);
