# Planejamento Técnico: Schema e Arquitetura de Banco de Dados (Supabase/PostgreSQL)

Este documento especifica a modelagem relacional de dados e chaves (DDL SQL) para a plataforma **Super UGC SaaS**, otimizada para o Supabase PostgreSQL.

---

## 1. Estrutura de Tabelas (SQL DDL Limpo)

Execute os comandos SQL abaixo no painel SQL Editor do seu Supabase para criar as tabelas e relacionamentos necessários. Como o desfoque de silhueta é feito por redimensionamento dinâmico direto na URL da imagem do Supabase, não precisamos de tabelas ou colunas extras de "previews" borrados.

```sql
-- 1. Habilitar extensões úteis
create extension if not exists "uuid-ossp";

-- 2. Tabela de Perfis de Usuários (profiles)
-- Vinculada diretamente ao Supabase Auth (auth.users)
create table public.profiles (
    id uuid references auth.users on delete cascade primary key,
    email text not null,
    status text not null default 'Gratuito', -- Opções: 'Gratuito', 'Premium', 'Expirado'
    access_expires_at timestamp with time zone,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Tabela de Avatares (avatars)
create table public.avatars (
    id bigserial primary key,
    avatar_id text unique not null, -- Ex: 'avatar_001'
    avatar_name text not null,      -- Nome único (Ex: 'Denise')
    gender text not null,           -- 'Masculino' | 'Feminino'
    age_group text not null,        -- 'Jovem' | 'Meia idade'
    style text not null,            -- 'UGC' | 'Influencer' | 'Podcast' | 'Expert-VSL'
    niches text[] not null,         -- Array de Nichos (Ex: {'Beleza', 'Saúde'})
    prompt_description text not null,
    video_prompt text not null,
    dialogue_pt_br text not null,
    
    -- Caminhos de mídias originais na nuvem
    media_path text not null,               -- Caminho original no bucket privado
    video_demo_path text,                   -- Caminho original do vídeo MP4 de demonstração (se houver)
    
    is_free boolean not null default false, -- Indica se está liberado gratuitamente para demonstração
    has_detailed_sheet boolean not null default false, -- Indica se tem poses extras cadastradas
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Tabela de Poses Extras (avatar_poses)
-- Relacionamento 1:N com a tabela avatars
create table public.avatar_poses (
    id bigserial primary key,
    avatar_id text references public.avatars(avatar_id) on delete cascade not null,
    pose_number integer not null, -- Ex: 1, 2, 3, 4, 5
    media_path text not null,     -- Caminho original da pose extra no bucket privado
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Tabela de Configurações Globais do Sistema (system_settings)
create table public.system_settings (
    key text primary key,
    value text not null,
    description text,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Inserir configuração inicial de faturamento (Billing Mode)
insert into public.system_settings (key, value, description)
values ('billing_mode', 'subscription', 'Define o modelo comercial: subscription (assinatura recorrente) ou lifetime (acesso único vitalício)');
```

---

## 2. Índices e Otimização de Performance
Para garantir que a busca instantânea e filtros por nichos no frontend carreguem em menos de 250ms, os seguintes índices devem ser criados:

```sql
-- Índice B-Tree para filtros de categoria básicos
create index idx_avatars_filters on public.avatars(gender, age_group, style);

-- Índice GIN para busca rápida dentro do array de nichos
create index idx_avatars_niches on public.avatars using gin (niches);

-- Índice para a tabela de poses adicionais
create index idx_avatar_poses_lookup on public.avatar_poses(avatar_id);
```

---

## 3. Políticas de Segurança (Row Level Security - RLS)

Para blindar o banco de dados contra inserções não autorizadas:

1. **Tabela `profiles`:**
   * Usuários autenticados podem ler apenas o seu próprio perfil.
   * Apenas o backend (chaves admin/webhook) pode alterar ou atualizar perfis.
2. **Tabela `avatars` e `avatar_poses`:**
   * Qualquer visitante (público) pode realizar consultas de leitura (`SELECT`). 
   * Apenas o administrador (robô com chave `service_role`) pode realizar operações de escrita (`INSERT`, `UPDATE`, `DELETE`).
3. **Tabela `system_settings`:**
   * Apenas leitura pública. Alteração restrita ao administrador.
