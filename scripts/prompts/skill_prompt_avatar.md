# Skill: Geração de Prompts Descritivos para Imagens de Avatares (Image Prompts)

Esta skill define as diretrizes para analisar uma imagem de avatar e gerar um prompt descritivo detalhado em inglês. O prompt gerado é otimizado para ser copiado e colado diretamente em geradores de imagem por IA (como Midjourney, Flux, Stable Diffusion, DALL-E 3) para recriar avatares idênticos de forma natural, com aspecto de fotografia real tirada de celular, incluindo imperfeições humanas e sem efeitos cinematográficos artificiais.

---

## 1. Estrutura de Análise Detalhada (Imagem)

A análise da imagem deve cobrir com alta precisão os seguintes aspectos:

```mermaid
graph TD
    A[Avatar Image] --> B[1. Enquadramento e Pose]
    A --> C[2. Anatomia e Características Físicas]
    A --> D[3. Vestuário e Acessórios Detalhados]
    A --> E[4. Cenário, Mobília e Objetos]
    A --> F[5. Iluminação e Estilo Realista]
```

### 1.1. Enquadramento, Ângulo e Pose
*   **Enquadramento:** Defina o enquadramento exato (ex: *selfie shot*, *close-up portrait*, *medium bust shot*).
*   **Pose:** Descreva a pose do corpo. Onde estão os braços e as mãos? O que o avatar está fazendo com elas? (ex: *holding the phone with one hand*, *gesturing with one hand raised*, *arms crossed*, *leaning back on a chair*).

### 1.2. Anatomia e Características Físicas Detalhadas
*   **Idade e Gênero:** Ex: *a 32-year-old woman*, *a man in his late 40s*.
*   **Etnia:** Especifique os traços étnicos visíveis (ex: *Caucasian*, *Latina*, *Black*, *East Asian*, *Middle Eastern*).
*   **Cabelo:** Estilo, textura, corte e cor exatos. (ex: *messy dark brown shoulder-length wavy hair*, *sleek platinum blonde bob with bangs*, *short black curly afro*).
*   **Expressão Facial e Olhar:** Descreva a expressão natural e a direção do olhar (ex: *looking directly at the camera with a gentle warm smile*, *talking naturally with lips slightly parted*, *confident and relaxed look*).
*   **Braços, Mãos e Pele:** Descreva detalhes de visibilidade física (ex: *veins slightly visible on the forearm*, *natural hands with simple nails*, *relaxed fingers*).

### 1.3. Vestuário e Acessórios Detalhados
*   **Roupas:** Tipo de tecido, cor, modelo e caimento (ex: *wearing a textured beige ribbed knit sweater*, *a loose gray cotton t-shirt with creasing*, *a formal navy blue blazer over a white crew neck shirt*).
*   **Acessórios:** Detalhes de joias, óculos, fones ou microfone de lapela (ex: *a pair of thin silver hoop earrings*, *black rectangular glasses*, *a tiny black lapel microphone clipped to the collar*).

### 1.4. Cenário, Mobília e Objetos (Background)
*   **Ambiente:** Onde o avatar está (ex: *a cozy modern bedroom*, *a home office*, *a vibrant kitchen*).
*   **Mobília:** Elementos específicos no fundo (ex: *a wooden bookshelf filled with books*, *a fabric sofa*, *a minimalist desk*).
*   **Objetos:** Elementos secundários (ex: *a laptop open on the desk*, *a ceramic mug*, *a green potted plant on a shelf*, *a ring light reflected in the window*).

### 1.5. Iluminação e Estilo Realista (Fórmula Obrigatória de Qualidade)
Evite termos profissionais como "cinematic lighting", "85mm lens" ou "studio photography". O foco é o realismo amador com estilo de foto tirada no dia a dia.
*   **Iluminação:** Descreva de onde vem a luz (ex: *soft natural window light from the left side*, *warm ceiling lamp glow*).
*   **Texturas Naturais e Imperfeições:** Pele realista com poros, linhas de expressão suaves, textura real de tecidos e superfícies, sem brilho ou filtros de beleza excessivos.

---

## 2. Estrutura do Prompt e Encerramento Obrigatório

O prompt gerado deve seguir a seguinte estrutura gramatical em **inglês**:

> **[Pose, Angle & Framing] of a [Ethnicity, Age and Gender] with [Detailed Physical Features, Hair & Expression], wearing [Detailed Clothing & Accessories], in a [Detailed Background Scenario with furniture and objects], [Lighting Style]. [Mandatory Natural Realism Suffix]**

### Suffix de Realismo Obrigatório (Deve ser incluído EXATAMENTE assim no final de todos os prompts):
> **"natural skin textures, visible pores, soft expression lines, no excessive shine. Amateur mobile phone photo taken with iPhone 16 Pro Max, natural depth of field, soft HDR, 2K resolution, 9:16 aspect ratio."**

---

## 3. Exemplo de Prompt Completo Gerado

*   **Imagem original:** Uma mulher jovem, latina, sorrindo casualmente no quarto, tirando uma selfie com blusa de lã.
*   **Prompt em Inglês Gerado:**
    > *"A natural selfie shot of a friendly 25-year-old Latina woman with long wavy dark brown hair and a warm authentic smile, holding the phone with one hand while the other hand rests casually near her collarbone. She is wearing a cozy cream-colored knitted woolen sweater with soft folds. She is standing in her cozy bedroom with a neatly made bed and a light-colored wooden wardrobe in the background, soft morning sunlight filtering through the window from the side. natural skin textures, visible pores, soft expression lines, no excessive shine. Amateur mobile phone photo taken with iPhone 16 Pro Max, natural depth of field, soft HDR, 2K resolution, 9:16 aspect ratio."*
