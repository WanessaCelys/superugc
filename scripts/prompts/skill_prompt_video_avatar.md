# Skill: Geração de Prompts Descritivos para Vídeos de Avatares (Video Prompts)

Esta skill define as diretrizes para analisar uma imagem de avatar e gerar um prompt descritivo detalhado em formato **JSON** para criação de vídeos UGC ultra-realistas de 8 segundos em ferramentas de IA geradoras de vídeo (como Google Veo, OpenAI Sora, Kling, Luma Dream Machine, Runway Gen-3).

---

## 1. Diretrizes Principais de Estilo e Estética

### Objetivo Visual:
*   Aparência de vídeo caseiro gravado em celular (selfie handheld).
*   Influenciadores reais gravando de forma espontânea, natural e imperfeita.
*   Pele realista com poros visíveis, marcas de expressão e imperfeições naturais.
*   **Proibido:** Estética cinematográfica, iluminação hollywoodiana tridimensional, efeitos de estúdio profissional, rostos plásticos ou brilho de filtro de beleza excessivo (aparência de inteligência artificial de baixa qualidade/CGI).

---

## 2. Formato de Saída (JSON)

Toda análise e geração de prompt de vídeo de avatar deve resultar estritamente em um JSON válido com a seguinte estrutura de chaves:

```json
{
  "avatar_name": "[Nome brasileiro escolhido para o avatar adequado à sua fisionomia e gênero]",
  "video_prompt": "[Prompt de vídeo completo em inglês, composto pelos blocos descritos abaixo]",
  "estimated_niches": ["Nicho 1", "Nicho 2"],
  "dialogue_pt_br": "[Fala exata de 8 segundos em português do Brasil descrita na seção 7]"
}
```

---

## 3. Estrutura do `video_prompt` (Inglês)

O prompt gerado para o campo `video_prompt` deve ser composto por 12 blocos contíguos de parágrafos na ordem descrita abaixo, separados por quebras de linha:

### 3.1. Introdução do Vídeo
Define o tipo de vídeo, energia e enquadramento inicial.
*   *Fórmula:* `Amateur ultra realistic UGC video of a confident [Age]-year-old [Ethnicity] [Gender] inside [Location/Scenario] recording natural and organic content like a real influencer selfie video.`

### 3.2. Descrição do Rosto e Fisionomia
Detalhar com precisão os traços da pessoa.
*   *Exigência:* Descrever pele com textura real, poros sutis, linhas de expressão leves, detalhes sob os olhos, cor dos olhos, formato da boca e nariz, e sobrancelhas/cílios naturais.
*   *Restrição:* NUNCA sugerir pele perfeita demais. Exemplo: `natural texture, subtle pores, soft expression lines, realistic under-eye details, [eye color] eyes, glossy natural lips, delicate facial structure, and authentic human imperfections.`

### 3.3. Cabelo
*   *Exigência:* Descrever cor, textura, comprimento e estilo exato (ex: dividido ao meio, desalinhado de forma natural).

### 3.4. Roupa
*   *Exigência:* Descrição curta e específica da peça de roupa, tecido e caimento.
*   *Restrição:* Não usar cores de forma genérica. Descrever o tecido (ex: `soft matte ribbed fabric`, `textured cotton`).

### 3.5. Objeto (Se aplicável)
*   *Exigência:* Descrever um pequeno objeto que o avatar segura de forma casual (ex: fone de ouvido, copo de café, aplicador de batom/skincare, caneta, celular secundário).

### 3.6. Ação
*   *Exigência:* Movimentos humanos naturais no início e meio do vídeo.
*   *Exemplo:* `At the beginning of the video, she places the coffee cup on the desk beside her and starts speaking naturally to the camera like she is talking to a close friend.`

### 3.7. Fala (Diálogo PT-BR)
Indicação no prompt sobre o áudio e a fala simulada.
*   *Fórmula no Prompt em Inglês:* `Dialogue in Brazilian Portuguese: "[Texto exato da fala do avatar]"`

### 3.8. Comportamento Humano (Gatilhos de Realismo)
Movimentos sutis obrigatórios para quebrar o aspect estático de IA.
*   *Fórmula exata a incluir:* `Natural [feminine/masculine] behavior, subtle blinking, relaxed facial muscles, realistic breathing, authentic micro expressions, natural eye movement, and slight handheld movement.`

### 3.9. Cenário (Background)
*   *Exigência:* Descrever a mobília e elementos de fundo (ex: interior de carro, escritório doméstico, quarto iluminado) com reflexos naturais e iluminação de janela/teto realista.

### 3.10. Câmera
*   *Fórmula exata a incluir:* `Recorded with an invisible iPhone 16 Pro Max front camera, handheld selfie framing, natural depth of field, soft HDR, realistic smartphone exposure, slight handheld shake, and believable homemade smartphone video aesthetic.`

### 3.11. Áudio
*   *Fórmula exata a incluir:* `Authentic audio capture with soft ambient [location] sounds and realistic smartphone microphone compression.`

### 3.12. Finalização Técnica
*   *Fórmula exata a incluir:*
    `No plastic AI skin, no excessive glow, no beauty filter, no CGI appearance.`
    `2K resolution.`
    `Vertical format 9:16.`
    `Duration: 8 seconds.`

---

## 4. Geração e Adaptação da Fala (Diálogo de 8 Segundos)

A fala gerada em `dialogue_pt_br` deve soar natural, amigável, durar cerca de **8 segundos** e ser adaptada aos nichos mais adequados do avatar identificados pelo Gemini.

### Regras de Escolha do Nome do Avatar:
1. Escolher um nome amigável brasileiro (ex: *Luna, Júlia, Mariana, Beatriz, Gabriela* para mulheres; *Lucas, Mateus, Gabriel, Felipe, Thiago* para homens).
2. O nome deve condizer com a idade estimada e aparência do avatar.

### Estrutura da Fala:
*   *Modelo:* **“Oi, eu sou [Nome], um(a) avatar do Super UGC. Sou perfeito(a) para te ajudar a vender produtos de [Nichos Selecionados] de forma natural e realista.”**

#### Exemplos de Falas por Nicho:
*   **Beleza / skincare + Moda feminina:**
    > “Oi, eu sou Luna, uma avatar do Super UGC. Sou perfeita para te ajudar a vender produtos de beleza, moda e skincare de forma natural e realista.”
*   **Saúde + Emagrecimento:**
    > “Oi, eu sou o Lucas, um avatar do Super UGC. Sou perfeito para te ajudar a vender produtos de saúde, bem-estar e emagrecimento de forma natural e realista.”
*   **IA / Renda Extra:**
    > “Oi, eu sou o Thiago, um avatar do Super UGC. Sou perfeito para te ajudar a vender produtos de finanças, renda extra e tecnologia de forma natural e realista.”

---

## 5. Exemplo de JSON Completo Gerado

```json
{
  "avatar_name": "Luna",
  "estimated_niches": ["Beleza / skincare", "Moda feminina", "Saúde"],
  "dialogue_pt_br": "Oi, eu sou Luna, uma avatar do Super UGC. Sou perfeita para te ajudar a vender produtos de beleza, moda e saúde de forma natural e realista.",
  "video_prompt": "Amateur ultra realistic UGC video of a confident 20-year-old albino woman inside her parked luxury car recording natural and organic content like a real influencer selfie video.\n\nShe has extremely pale albino skin with natural texture, subtle pores, soft expression lines, realistic under-eye details, soft green-gray eyes, glossy natural lips, invisible blonde eyebrows and eyelashes, delicate facial structure, and authentic human imperfections.\n\nLong straight icy platinum blonde hair parted naturally in the middle with soft realistic strands.\n\nShe is wearing a fitted bubblegum pink athletic zip-up top made from soft matte ribbed fabric with subtle stitching details and natural fabric folds.\n\nShe is casually holding an open glossy pink lip gloss applicator.\n\nAt the beginning of the video, she places the lip gloss on the seat beside her and starts speaking naturally to the camera like she is talking to a close friend.\n\nDialogue in Brazilian Portuguese: \"Oi, eu sou Luna, uma avatar do Super UGC. Sou perfeita para te ajudar a vender produtos de beleza, moda e saúde de forma natural e realista.\"\n\nNatural feminine behavior, subtle blinking, relaxed facial muscles, realistic breathing, authentic micro expressions, natural eye movement, and slight handheld movement.\n\nModern black luxury car interior with soft natural daylight entering through the windows and subtle street movement outside.\n\nRecorded with an invisible iPhone 16 Pro Max front camera, handheld selfie framing, natural depth of field, soft HDR, realistic smartphone exposure, slight handheld shake, authentic audio capture, soft ambient car sounds, and believable homemade smartphone video aesthetic.\n\nNo plastic AI skin, no excessive glow, no beauty filter, no CGI appearance.\n\n2K resolution.\n\nVertical format 9:16.\n\nDuration: 8 seconds."
}
```
