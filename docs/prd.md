# Documento de Requisitos do Produto (PRD) - Super UGC SaaS

Este documento define a especificação funcional e os requisitos de produto para a plataforma **Super UGC**, uma biblioteca SaaS premium de avatares realistas para marketing digital e criativos de alta conversão.

---

## 1. Overview & Contexto (O Porquê)

### O Problema
Produtores digitais, afiliados de tráfego pago (Meta/Google Ads), criadores de conteúdo do TikTok Shop e gestores de VSLs (Video Sales Letters) enfrentam dificuldades para escalar seus anúncios. Contratar atores reais é caro e demorado, e criar avatares de inteligência artificial realistas do zero exige conhecimento técnico complexo de prompts e consistência de imagem.

### A Solução
O Super UGC oferece uma biblioteca pronta de avatares hiper-realistas pré-classificados por nichos de mercado (saúde, beleza, renda extra, etc.), acompanhados de prompts de imagem e vídeo otimizados e falas de áudio padrão prontas para uso.

### Público-Alvo (Personas)
1. **Afiliados e Produtores Iniciantes:** Não sabem criar avatares realistas ou não têm tempo para aprender engenharia de prompt.
2. **Vendedores de TikTok Shop:** Precisam de agilidade e escala, testando múltiplos personagens diferentes rapidamente.
3. **Gestores de Tráfego Ads:** Criam criativos de anúncios para produtos físicos ou digitais e precisam de rostos consistentes de "experts" e depoimentos UGC para elevar as taxas de conversão de suas páginas de vendas.

---

## 2. Métricas de Sucesso (KPIs)
* **Taxa de Conversão da Landing Page:** Porcentagem de visitantes gratuitos que se convertem em assinantes pagos.
* **Retenção de Assinaturas (Churn Rate):** Permanência dos planos recorrentes (mensal/trimestral/anual).
* **Uso da Plataforma (Engajamento):** Número de cliques no botão "Copiar Prompt" por usuário cadastrado por dia.

---

## 3. Jornadas Críticas do Usuário (Critical User Journeys - CUJs)

### CUJ 1: O Visitante (Descoberta e Demonstração)
* **Fluxo:** O visitante acessa a vitrine pública do site. Ele visualiza uma lista em grade (grid) dos avatares disponíveis.
* **Acesso:** 
  * Alguns avatares selecionados de demonstração estão liberados (imagem limpa, fala audível e botão de cópia ativo).
  * Todos os outros avatares premium aparecem **bloqueados com um efeito desfocado (blur)** na imagem e um ícone de cadeado.
* **Decisão:** Ele assiste ao vídeo de demonstração do avatar falando, testa a cópia de um prompt e decide assinar para liberar os premium.

### CUJ 2: O Comprador (Assinatura, Renovação e Reativação via ggcheckout)
* **Fluxo de Compra:** O visitante clica em "Assinar", escolhe um dos planos (Mensal, Trimestral ou Anual) e é redirecionado para a página de vendas da **ggcheckout**.
* **Liberação:** Após o pagamento ser processado, a ggcheckout dispara um webhook para a plataforma Super UGC. O sistema cria/atualiza a conta do usuário no Supabase Auth e altera seu status para Premium.
* **Renovação Automática:** Em caso de renovação bem-sucedida, a ggcheckout dispara o webhook de renovação e o sistema estende o acesso do usuário automaticamente.
* **Bloqueio Imediato por Falha:** Se o pagamento da renovação falhar (ex: cartão recusado) ou a assinatura for cancelada, o webhook notifica o sistema e o acesso Premium do usuário é **bloqueado de imediato** (o site volta a exibir previews desfocados).
* **Página de Reativação Fácil:** O ex-assinante bloqueado visualiza uma página de aviso clara e amigável: *"Seu acesso à biblioteca expirou. Clique aqui para atualizar seus dados e assinar novamente."* com um botão que o redireciona diretamente ao checkout de compra da ggcheckout para ele reativar o acesso em segundos.

### CUJ 3: O Assinante (Cópia e Consistência)
* **Fluxo:** O assinante logado filtra os avatares por gênero, idade, estilo (UGC, Expert, Podcast) e nicho.
* **Cópia de Prompt:** Ele passa o mouse sobre a imagem limpa do avatar e clica no botão "Copiar Prompt de Imagem" localizado no **canto inferior direito da foto**.
* **Prompt com Link Anexo:** O sistema copia para a área de transferência do usuário o texto estruturado do prompt contendo a URL da imagem de referência no início (ex: `[IMAGE_URL] Detailed description...`). Isso permite que, ao colar o prompt no Midjourney/Flux, a IA gere uma nova imagem mantendo a semelhança e consistência do personagem.
* **Prompt de Vídeo:** O usuário copia o prompt de vídeo contendo a fala em português e a instrução de ângulo de câmera em inglês, altera a fala padrão se desejar, e gera o vídeo na IA de sua preferência.

### CUJ 4: O Administrador (Atualização de Acervo)
* **Fluxo:** O proprietário do site adiciona novos arquivos de imagem no Google Drive. Ele executa o robô de ingestão localmente. 
* **Automação:** O robô baixa os novos avatares, classifica a etnia, gênero e nichos através da API do Gemini, gera o prompt de imagem/vídeo, salva a imagem original em um bucket privado, cria uma versão pré-borrada em baixa resolução no bucket público, e atualiza o banco de dados. Os novos avatares aparecem no site de forma imediata.

---

## 4. Escopo (In & Out of Scope)

### Dentro do Escopo (MVP)
* Vitrine premium com sistema de filtros rápidos (nicho, idade, gênero, estilo).
* Player de vídeo de demonstração integrado para exibição rápida de 8 segundos do avatar em ação (inicialmente disponível para 50 avatares selecionados).
* Proteção contra pirataria e prints (imagens premium borradas diretamente no servidor de mídias).
* Botão de cópia de prompt integrado ao canto inferior direito da imagem do avatar.
* Anexo automático da URL de referência da imagem no texto do prompt copiado.
* Ficha detalhada (página do avatar) para personagens selecionados contendo carrossel de 4 a 5 poses extras em ângulos alternativos.
* Integração de webhook de segurança com a ggcheckout para gerenciar assinaturas.
* Flexibilidade de migração futura para plano vitalício único (Lifetime) sem quebrar o banco de dados.

### Fora do Escopo (Versões Futuras)
* Geração direta de imagens ou renderização de vídeos por IA dentro da plataforma (o processamento é feito pelo usuário em ferramentas externas).
* Clonagem de voz integrada ou conversão automática de texto em fala pelo site.

---

## 5. Requisitos Funcionais e Regras de Negócio (Configuráveis via business_rules.json)

Todas as regras descritas nesta seção são controladas diretamente pelo arquivo central [business_rules.json](file:///F:/app/SUPERUGC/business_rules.json). Alterações naquele arquivo aplicarão as mudanças dinamicamente no frontend e backend sem necessidade de reescrita de código.

### [REQ-01] Proteção de Imagem com Blur Seguro
* **Regra:** O frontend nunca receberá o link da imagem original de avatares Premium para usuários gratuitos.
* **Implementação:** O servidor de mídias servirá uma miniatura borrada (intensidade configurada em `security.blur_intensity_px` e marca d'água em `security.watermark_text`). O download direto da imagem limpa é bloqueado/permitido via flag `security.allow_direct_image_download`.

### [REQ-02] Botão de Cópia e Consistência de Prompt
* **Regra:** O botão de cópia de prompt de imagem tem sua posição visual definida pela chave `ui.copy_button_position` (Padrão: `bottom-right`).
* **Formato do prompt copiado:** O link de referência da imagem limpa será incluído na posição configurada em `ui.image_reference_position_in_prompt` (Padrão: `start`).
  * Exemplo de formato: `[REFERENCIA_DA_IMAGEM_STORAGE_URL] [PROMPT_DO_AVATAR]`

### [REQ-03] Planos de Cobrança e Bloqueio
* **Preços de Teste:** Definidos na chave `billing.plans` (Mensal: R$ 27, Trimestral: R$ 57, Anual: R$ 97).
* **Bloqueio por Falha:** Em caso de falha de cobrança na renovação, o acesso Premium é cortado imediatamente sem período de carência.
* **Modelo Vitalício (Lifetime):** Se a cobrança passar para taxa única de acesso vitalício, altera-se `billing.billing_mode` para `lifetime`, fazendo o sistema ignorar as datas de expiração recorrente automaticamente.

### [REQ-04] Página de Reativação Fácil
* **Regra:** Se o acesso do usuário estiver com status `Expirado`, ao tentar interagir com recursos Premium ou clicando no aviso de expiração, ele visualizará uma tela/página de bloqueio simples direcionando-o para a URL de checkout parametrizada em `billing.checkout_url` para reativação rápida da assinatura.

### [REQ-05] Ficha Detalhada (Poses Extras)
* **Regra:** Avatares com ficha detalhada ativa carregarão a galeria de poses extras dinamicamente. O acesso visual às imagens adicionais segue as mesmas regras de autenticação e proteção por desfoque descritas no REQ-01.

### [REQ-06] Gestão de Avatares Gratuitos
* **Regra:** A liberação visual (sem blur) de qualquer avatar de demonstração é controlada no banco de dados via campo `is_free`. O administrador pode gerenciar essa lista dinamicamente alterando esse campo no banco.

---

## 6. Requisitos Não-Funcionais (Segurança e Performance)
* **[NFR-01] Ocultação de Chaves de API:** Credenciais e chaves do Supabase DB, Stripe ou Webhooks de pagamento nunca devem ser salvas ou expostas no código do cliente (frontend Javascript). Toda a autenticação e chamadas críticas devem ocorrer por Server-Side.
* **[NFR-02] Tempo de Carregamento:** A vitrine de avatares com grid de imagens e busca instantânea deve ser renderizada em menos de 300ms, utilizando cache de metadados e compressão nas imagens de preview.

---

## 7. Changelog (Histórico de Alterações)
* **2026-05-20 (v1.0):** Criação da primeira versão do PRD alinhada com as histórias de usuário, diretrizes de desfoque, gateway ggcheckout e painel administrador do robô local.
