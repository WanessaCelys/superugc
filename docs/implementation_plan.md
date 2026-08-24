# Blueprint - Super UGC SaaS (Biblioteca de Avatares)

Este documento detalha o plano arquitetural para transformar o sistema local do Super UGC em uma plataforma comercializável, altamente segura e escalável de Biblioteca de Avatares.

---

## User Review Required

> [!IMPORTANT]
> **Segurança de APIs e Chaves no Frontend**
> Seguindo as diretrizes oficiais de segurança para SaaS em 2026, nenhuma chave privada do Supabase, API Key da Google Cloud ou segredos de webhook ficará exposto no código ou pacotes javascript enviados ao navegador. Todas as requisições autenticadas passarão por uma camada de servidor (Server-Side) ou API intermediária que assina os URLs do storage sob demanda para o usuário logado com plano ativo.

> [!WARNING]
> **Efeito Desfocado (Blur) & Download Não Autorizado**
> As mídias bloqueadas terão um efeito de desfoque visual aplicado diretamente via CSS (ex: `filter: blur(12px)`) com marca d'água em cima. No entanto, para evitar que usuários experientes inspecionem o código HTML e baixem a imagem limpa, a imagem em alta resolução **nunca** será enviada ao navegador de usuários não assinantes. Enviaremos apenas uma miniatura de baixa qualidade e já pré-desfocada no próprio servidor de mídias para proteção absoluta contra prints e engenharia reversa.

---

## Open Questions

> [!IMPORTANT]
> 1. **Documentação do Webhook da ggcheckout:** Você possui o manual ou o formato JSON enviado pela ggcheckout no momento da aprovação/cancelamento da compra? Precisamos dele para programar a escuta exata dos eventos de assinatura.
> 2. **Layout das Poses Extras (Ficha Detalhada):** Como deseja estruturar o nome das poses extras no Google Drive para que o robô admin saiba que elas pertencem ao mesmo avatar? Exemplo: Uma subpasta com o ID do avatar ou sufixos nos arquivos (ex: `avatar_001_pose1.jpg`, `avatar_001_pose2.jpg`).

---

## Proposed Changes

### 1. Camada de Dados & Armazenamento (Supabase)

#### [NEW] [Esquema do PostgreSQL (Supabase)]
Implementação de tabelas relacionais na nuvem para persistência rápida e segurança:
* **Tabela `profiles`**: Controla o e-mail do usuário, token de acesso, status da assinatura (ativo/cancelado) e ID da transação da ggcheckout.
* **Tabela `avatars`**: Contém o ID do avatar, nome, gênero, faixa etária, estilo de gravação, nichos (array de tags), prompt de imagem, prompt de vídeo, diálogo padrão e se ele pertence ao plano gratuito/demonstração.
* **Tabela `avatar_poses`**: Armazena os links e descrições das 4 a 5 poses extras (ângulos alternativos) para os avatares selecionados de ficha detalhada.

#### [NEW] [Supabase Storage]
* Bucket `avatars-media` contendo as imagens originais e demonstrações em pastas organizadas por ID (privado, acessível apenas via URLs assinadas).
* Bucket `avatars-previews` contendo as imagens públicas desfocadas de baixa resolução para não assinantes.

---

### 2. Camada de Serviço & Integração de Pagamento (Backend API)

#### [NEW] [Gateway de Webhook ggcheckout]
* Criação de um endpoint endpoint `/api/v1/ggcheckout-webhook` altamente seguro (com checagem de assinatura de payload de segurança).
* **Fluxo de Eventos:**
  * `compra_aprovada` / `assinatura_ativa` -> Atualiza o status do perfil do usuário para `Premium` no Supabase e ativa o acesso.
  * `assinatura_cancelada` / `atraso_pagamento` / `reembolso` -> Bloqueia instantaneamente o acesso do usuário, alterando o status para `Gratuito`.

#### [NEW] [API de Geração de URLs Assinadas]
* Endpoint `/api/v1/get-avatar-assets` que valida se o token do usuário logado é Premium. Em caso positivo, gera chaves temporárias do Supabase Storage para exibir a imagem/vídeo limpa na resolução original.

---

### 3. Camada de Apresentação (Frontend SaaS)

#### [NEW] [Interface Web - React / Vite ou Next.js]
* **Tela de Vitrine:** Listagem rápida com scroll infinito e filtros dinâmicos de nichos, gênero, estilo e idade.
* **Efeito Blur Dinâmico:** Se o avatar for Premium e o usuário for gratuito, o componente renderizará a preview borrada com um overlay de cadeado ("Assine para liberar o prompt e a imagem original").
* **Player de Áudio Integrado:** Execução rápida das falas de voz sugeridas.
* **Cópia Instantânea:** Botão de um clique para copiar os prompts de imagem ou vídeo gerados pelas IAs.
* **Ficha Detalhada (Modal/Página do Avatar):** Para os avatares selecionados, exibição de um carrossel de poses extras com ângulos alternativos (com a mesma regra de proteção e blur para visitantes).

---

### 4. Painel Administrativo de Ingestão (Evolução do Robô Local)

#### [MODIFY] [organize_avatars.py](file:///F:/app/SUPERUGC/organize_avatars.py)
* Integração da biblioteca `supabase-py` no script.
* Após classificar cada imagem/vídeo localmente e garantir a integridade dos dados (Quality Gate), o robô fará:
  1. O upload do arquivo original para o bucket privado `avatars-media` do Supabase.
  2. A geração e upload de uma versão desfocada pré-processada em baixa qualidade para o bucket público `avatars-previews`.
  3. A inserção dos metadados completos direto na tabela `avatars` do banco de dados PostgreSQL.
* Isso permitirá manter o site 100% atualizado de forma automática apenas rodando o script local no seu computador!

---

## Verification Plan

### Automated & Integration Tests
* Executar testes locais simulando eventos HTTP de webhook (payloads da ggcheckout de compra aprovada, rejeitada e expirada) para validar se o banco do Supabase atualiza os perfis em menos de 1 segundo.
* Validar que as requisições diretas de mídias sem a assinatura temporária de token retornam erro HTTP 403 (Acesso Negado) no Storage.

### Manual Verification
* Visualizar a interface localmente no navegador e verificar se o efeito blur e o bloqueio de cliques funcionam perfeitamente para visitantes sem conta logada.
* Testar a adição de um novo avatar no Drive e certificar que o robô local atualiza a base de dados em nuvem, refletindo o novo avatar instantaneamente no frontend.
