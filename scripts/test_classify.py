import os
import json
from google import genai
from google.genai import types

api_key = "AIzaSyDWzKJ3nZROKgpwQ2FTmdiUWYdWWmVPvwI"
client = genai.Client(api_key=api_key)

image_path = r"F:\app\SUPERUGC\downloaded_raw\avatar homens\4a1bb986-6dff-4b3e-9374-699e217f4343.png"

if not os.path.exists(image_path):
    print(f"File not found: {image_path}")
    exit(1)

with open(image_path, "rb") as f:
    image_bytes = f.read()

prompt = """
Analise esta imagem ou vídeo de avatar. Ela é usada para ofertas e produtos de marketing.
Responda estritamente em formato JSON válido com a seguinte estrutura:
{
  "gender": "Masculino", "Feminino" ou "Nao identificado",
  "age_group": "Jovem", "Meia idade" ou "Senior",
  "style": "UGC", "Expert/VSL", "Caseiro", "Podcast", "Programa de TV" ou "Influencer",
  "niches": [lista de 1 a 4 nichos aplicáveis deste grupo: "Beleza / skincare", "Emagrecimento", "IA / renda extra", "Relacionamento", "Saúde", "nutraceuticos", "Cabelo", "Maternidade", "Produtos de casa", "Espiritualidade", "Moda feminina"],
  "prompt_description": "Um prompt descritivo super detalhado em inglês para recriar este avatar exatamente igual e natural em ferramentas de IA. O prompt deve descrever: 1. A pose, enquadramento e o que o avatar está fazendo com as mãos e braços. 2. A etnia (ex: Caucasian, Latina, Black, East Asian), idade e gênero. 3. Características físicas detalhadas do rosto, olhar e cabelo. 4. Detalhes minuciosos das roupas e tecidos. 5. O cenário completo com mobílias, objetos ao fundo e a iluminação. Termine o prompt OBRIGATORIAMENTE com a seguinte frase exata: 'natural skin textures, visible pores, soft expression lines, no excessive shine. Amateur mobile phone photo taken with iPhone 16 Pro Max, natural depth of field, soft HDR, 2K resolution, 9:16 aspect ratio.'"
}
Seja preciso nos nichos aplicáveis (inclua apenas os que realmente fazem sentido para o perfil do avatar).
Garanta que a resposta contenha apenas o JSON válido e nada mais.
"""

try:
    print("Sending request to Gemini...")
    response = client.models.generate_content(
        model='gemini-flash-lite-latest',
        contents=[
            types.Part.from_bytes(
                data=image_bytes,
                mime_type='image/png'
            ),
            prompt
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
        ),
    )
    print("Response:")
    print(response.text)
    data = json.loads(response.text)
    print("Parsed JSON:", data)
except Exception as e:
    print("Error:", e)
