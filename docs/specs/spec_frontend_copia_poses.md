# Feature Spec: Interface Visual, Cópia de Prompts e Poses Extras

Esta especificação define o comportamento e a estrutura dos componentes de frontend para exibição dos avatares, o mecanismo inovador de cópia de prompts para consistência de rostos em IAs geradoras, e a ficha detalhada de avatares com mídias extras.

---

## 1. Grid de Avatares e Posicionamento do Botão de Cópia

A vitrine exibirá os avatares em um grid responsivo (formato de cartão/card vertical com proporção de tela de celular 9:16).

```
┌────────────────────────────────────────┐
│                                        │
│               [IMAGEM]                 │
│         (Aspect-Ratio 9:16)            │
│         (Com Blur se for Premium       │
│          e usuário Gratuito)           │
│                                        │
│                                        │
│                                        │
│                                  ┌───┐ │
│                                  │📋 │ │ <-- Botão "Copiar Prompt"
│                                  └───┘ │     (Absolute: bottom-3 right-3)
└────────────────────────────────────────┘
```

### Regras Visuais do Card:
* **Container:** `position: relative; overflow: hidden; border-radius: 12px;`
* **Botão de Cópia:** Posicionado de forma absoluta no canto inferior direito:
  ```css
  .copy-prompt-btn {
    position: absolute;
    bottom: 12px;
    right: 12px;
    z-index: 10;
    background: rgba(15, 23, 42, 0.6); /* Slate escuro semitransparente */
    backdrop-filter: blur(8px); /* Efeito glassmorphism */
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s ease-in-out;
  }
  .copy-prompt-btn:hover {
    background: rgba(15, 23, 42, 0.9);
    transform: scale(1.05);
  }
  ```

---

## 2. Mecânica de Cópia de Prompt para Consistência de Rosto

Para que o usuário consiga gerar novas fotos do mesmo avatar mantendo a fisionomia consistente (consistência de personagem) em geradores de imagem como Midjourney, Flux ou ChatGPT, a plataforma usará a técnica de **Image-to-Image Prompting**.

Ao clicar no botão "Copiar Prompt de Imagem", a plataforma executará os seguintes passos em segundo plano:
1. **Recupera o Prompt:** Lê o prompt de imagem do avatar cadastrado no banco (ex: `Medium shot of a beautiful young Brazilian woman with tan skin...`).
2. **Recupera a URL Assinada (Premium):** Gera a URL temporária válida da imagem limpa hospedada no Supabase Storage.
3. **Concatena os Dados:** Junta a URL da imagem de referência no início do prompt de texto, separado por um espaço.
4. **Copia para a Área de Transferência:**
   * **Formato do texto copiado:** `https://supabase.co/storage/v1/object/sign/avatars/avatar_001.jpg?token=xyz Medium shot of a beautiful young Brazilian woman with tan skin...`
5. **Resultado na IA:** Quando o assinante cola esse texto completo no Midjourney ou Flux, a IA lê a URL de referência no início, carrega a face original do avatar como base física e aplica o prompt textual para gerar a imagem, garantindo que o novo rosto gerado seja idêntico e consistente com o personagem original da biblioteca!

---

## 3. Ficha Detalhada (Modal) e Poses Extras

Avatares selecionados de alta qualidade terão a flag `has_detailed_sheet = true`. Ao clicar em qualquer parte do card do avatar (exceto no botão de cópia), abre-se um Modal de Ficha Completa.

### Estrutura do Modal:
1. **Lado Esquerdo (Visualizador):** Exibe a imagem principal (ou o vídeo de demonstração tocando em loop de 8 segundos se o usuário clicar no botão de pré-visualização) e um carrossel horizontal de miniaturas contendo as **4 a 5 poses extras** (ângulos e expressões corporais alternativas).
2. **Lado Direito (Ações de Prompt):**
   * Exibe o nome do avatar, gênero, faixa etária e nichos sugeridos.
   * **Box 1 (Prompt de Imagem):** Caixa de texto mostrando o prompt do avatar com o botão "Copiar Prompt".
   * **Box 2 (Prompt de Vídeo + Fala):** Caixa de texto mostrando o prompt de vídeo parametrizado contendo a fala sugerida em português (com indicação visual para o usuário reescrever a fala no espaço delimitado).
   * **Player de Vídeo de Demonstração:** Um player de vídeo integrado (MP4 em loop de 8s) com o avatar dublado demonstrando visualmente a fala padrão (inicialmente configurado para 50 avatares selecionados).

### Proteção nas Poses Extras:
* As 4 a 5 mídias adicionais de poses alternativas ficam hospedadas em uma tabela vinculada (`avatar_poses`) e seguem a mesma regra de proteção:
  * Exibidas com Blur estático de 12px para usuários gratuitos.
  * Carregadas via URLs assinadas e limpas para assinantes Premium.
