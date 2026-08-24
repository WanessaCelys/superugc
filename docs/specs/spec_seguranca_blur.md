# Feature Spec: Segurança de Mídia e Silhueta de Visualização Segura

Este documento especifica o comportamento técnico e as regras de segurança para proteção do acervo do **Super UGC**, garantindo que as imagens e vídeos originais não sejam expostos a usuários gratuitos e visitantes.

---

## 1. Regras de Negócio (O Comportamento)
* **Visitantes e Usuários Gratuitos:** Só têm acesso visual limpo a avatares marcados como `is_free = true`. Todos os avatares Premium (`is_free = false`) devem aparecer de forma escurecida na vitrine:
  * Exibição em **baixa resolução extrema** (silhueta quadriculada).
  * Renderização com **30% de opacidade** sobreposta a um **gradiente e fundo preto**.
  * Acesso a prompts e vídeos de demonstração completamente bloqueados.
* **Assinantes Premium:** Visualizam todas as imagens em alta resolução e assistem a todos os vídeos de demonstração originais de forma limpa, com acesso total aos prompts de cópia.
* **Prevenção contra Pirataria:** O navegador de um usuário gratuito nunca recebe a imagem original em alta resolução. Caso ele abra o DevTools (F12) e remova a opacidade ou o fundo escuro via CSS, a imagem física que ele possui continua sendo uma miniatura quadriculada de 15px.

---

## 2. Arquitetura Técnica & Fluxo de Mídias

A nuvem do Supabase armazena apenas **um único arquivo original** por avatar (sem imagens secundárias borradas duplicadas), simplificando o banco e o processo de upload do robô:

```
[Robô Admin Local] ──── Upload Mídia Original ────> [Bucket Privado (avatars-media)]

[Usuário Gratuito]  ── Requisita miniatura ──> Supabase Image Resizer (width=15px) ──> Exibe no card (CSS Opacity 30% + Fundo Preto)

[Usuário Premium]   ── Requisita acesso    ──> API Server (JWT Auth) ──> URL Assinada (5 min) ──> Visualiza Imagem Original Limpa
```

### A. Exibição para Usuários Gratuitos (Miniatura e Silhueta Segura)
1. O frontend requisita a imagem do avatar Premium ao Supabase Storage passando os parâmetros nativos de redimensionamento na URL (ex: `https://.../storage/v1/object/public/avatars-media/avatar_001.jpg?width=15&resize=contain`).
2. O arquivo resultante enviado ao navegador do usuário pesa menos de 1 KB.
3. O componente CSS do frontend estica esta miniatura e aplica o estilo visual da silhueta:
   ```css
   .avatar-card-locked {
     background-color: #000000; /* Fundo preto */
     background-image: linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.8) 100%); /* Gradiente escuro */
     position: relative;
     overflow: hidden;
   }
   .avatar-image-locked {
     width: 100%;
     height: 100%;
     object-fit: cover;
     opacity: 0.3; /* Opacidade a 30% configurada no business_rules.json */
   }
   ```
4. **Vídeos de Demonstração:** Vídeos de 8 segundos consomem muita banda e não podem ser expostos. Para usuários gratuitos, o carregamento do arquivo `.mp4` de demonstração é **desativado**. Apenas exibimos a silhueta da imagem estática com um ícone de cadeado.

### B. Exibição para Usuários Premium (Asset Original Limpo)
1. O frontend faz uma chamada à API interna: `/api/v1/get-avatar-asset?id=avatar_001`.
2. A API valida o JWT do usuário com o Supabase Auth.
3. Se o status no banco for `Premium`, a API gera uma **URL Assinada Temporária (Signed URL)** válida por 300 segundos (5 minutos) apontando para o arquivo original no bucket privado.
4. O frontend carrega a imagem em alta resolução e ativa o player do vídeo de demonstração original de 8 segundos.

---

## 3. Plano de Teste e Validação
1. **Verificação de Segurança (F12):** Acessar a página com conta gratuita. Abrir o DevTools (F12) e forçar a propriedade CSS `.avatar-image-locked` para `opacity: 1.0` e remover a cor de fundo preta. O resultado esperado é uma imagem extremamente pixelada e ilegível de 15px, impossível de ser impressa, baixada ou reaproveitada.
2. **Consumo de Tráfego:** Garantir que o tráfego de rede para visitantes gratuitos carregue imagens de tamanho inferior a 2 KB cada e que nenhuma requisição a arquivos MP4 seja disparada para usuários não pagantes.
