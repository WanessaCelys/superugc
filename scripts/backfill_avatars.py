import os
import json
import time
from google import genai

# Configurações de caminhos
BASE_DIR = r"F:\app\SUPERUGC"
STATE_FILE = os.path.join(BASE_DIR, "state.json")
LIBRARY_FILE = os.path.join(BASE_DIR, "biblioteca_avatares.json")
LOG_FILE = os.path.join(BASE_DIR, "organize.log")

API_KEY = "AIzaSyDWzKJ3nZROKgpwQ2FTmdiUWYdWWmVPvwI"

# Pools de Nomes (garantindo que não haja repetição)
FEMININE_NAMES = [
    "Sofia", "Julia", "Isabella", "Manuela", "Laura", "Luiza", "Valentina", 
    "Giovanna", "Helena", "Beatriz", "Livia", "Mariana", "Gabriela", "Rafaela", 
    "Ana", "Alícia", "Lorena", "Clara", "Lara", "Cecília", "Yasmin", "Bruna", 
    "Camila", "Amanda", "Letícia", "Larissa", "Brenda", "Bianca", "Alice", "Carolina"
]

MASCULINE_NAMES = [
    "Miguel", "Arthur", "Gael", "Heitor", "Helena", "Alice", "Theo", "Laura", 
    "Davi", "Gabriel", "Liam", "Noah", "Lucas", "Mateus", "Thiago", "Diego", 
    "Rodrigo", "Bruno", "Felipe", "Rafael", "Daniel", "Gustavo", "Enzo", "Nicolas", 
    "Eduardo", "Samuel", "Leonardo", "Victor", "Bernardo", "Pedro"
]

def log(message):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{timestamp}] {message}")
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(f"[{timestamp}] {message}\n")

def load_state():
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            log(f"Erro ao ler state.json: {e}")
    return {"organized": {}, "last_number": 0}

def save_state(state):
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2, ensure_ascii=False)
        update_library_file(state)
    except Exception as e:
        log(f"Erro ao salvar state.json: {e}")

def update_library_file(state):
    try:
        library = []
        # Ordenar chaves pelo ID do avatar (avatar_002, avatar_003, etc.)
        sorted_keys = sorted(state["organized"].keys(), key=lambda k: state["organized"][k].get("id", ""))
        for k in sorted_keys:
            item = state["organized"][k]
            library.append({
                "id": item.get("id", ""),
                "caminho_relativo": item.get("local_organized_path", "").replace(BASE_DIR + "\\", "").replace("\\", "/"),
                "genero": item.get("gender", ""),
                "faixa_etaria": item.get("age_group", ""),
                "estilo": item.get("style", ""),
                "nichos": item.get("niches", []),
                "prompt_descritivo": item.get("prompt_description", ""),
                "nome_avatar": item.get("avatar_name", ""),
                "prompt_video": item.get("video_prompt", ""),
                "fala_video": item.get("dialogue_pt_br", "")
            })
        with open(LIBRARY_FILE, "w", encoding="utf-8") as f:
            json.dump(library, f, indent=2, ensure_ascii=False)
        log(f"Biblioteca consolidada salva com sucesso em: {LIBRARY_FILE}")
    except Exception as e:
        log(f"Erro ao salvar biblioteca_avatares.json: {e}")

def get_unique_name(gender, state):
    used_names = set()
    for item in state.get("organized", {}).values():
        name = item.get("avatar_name", "")
        if name:
            used_names.add(name.strip().lower())
            
    names_pool = FEMININE_NAMES if gender == "Feminino" else MASCULINE_NAMES
    for name in names_pool:
        if name.strip().lower() not in used_names:
            return name
            
    idx = len(used_names) + 1
    base = "Sofia" if gender == "Feminino" else "Gabriel"
    return f"{base}_{idx}"

def generate_dialogue(name, gender, niches):
    cleaned_niches = []
    for n in niches:
        n_clean = n.replace("IA / renda extra", "inteligência artificial e renda extra")
        cleaned_niches.append(n_clean)
        
    if len(cleaned_niches) > 1:
        niches_str = ", ".join(cleaned_niches[:-1]) + " e " + cleaned_niches[-1]
    elif len(cleaned_niches) == 1:
        niches_str = cleaned_niches[0]
    else:
        niches_str = "diversos nichos"
        
    # Converter para minúsculas se necessário, exceto IA
    niches_str = niches_str.lower().replace("inteligência artificial", "inteligência artificial")
    
    if gender == "Feminino":
        art = "uma"
        adj = "perfeita"
    else:
        art = "um"
        adj = "perfeito"
        
    return f"Oi, eu sou {name}, {art} avatar do Super UGC. Sou {adj} para te ajudar a vender produtos de {niches_str} de forma natural e realista."

def generate_video_prompt_from_description(client, name, gender, age_group, prompt_description, dialogue_pt_br):
    system_prompt = f"""
Sua função é gerar um prompt profissional em inglês para a criação de um vídeo UGC caseiro de 8 segundos com base em uma descrição de imagem e uma fala em português fornecidas.

Estrutura necessária do prompt final (deve ter exatamente 12 blocos separados por linha):

1. Estilo Geral: "Amateur ultra realistic UGC video of a [idade]s-year-old [gênero] [etnia] [local/cenário] recording natural and organic content like a real influencer selfie video." (Derive a etnia e o cenário da descrição).
2. Realismo da Pele: "Real skin with visible pores, [detalhes de rugas/linhas de expressão da descrição], natural skin tone, and slight texture."
3. Cabelo: "[Detalhes do cabelo da descrição] with a natural, slightly messy organic texture."
4. Vestuário: "[Detalhes da roupa em inglês da descrição], casual fit."
5. Ação/Pose: "[Gesto natural ou ação apropriada baseada na descrição (ex: segurando um copo, gesticulando com as mãos)]."
6. Transição: "At the beginning of the video, [ação de transição simples] and starts speaking naturally to the camera like he/she is talking to a close friend."
7. Fala: "Dialogue in Brazilian Portuguese: "{dialogue_pt_br}""
8. Linguagem Corporal: "Natural [masculine/feminine] behavior, subtle blinking, relaxed facial muscles, realistic breathing, authentic micro expressions, natural eye movement, and slight handheld movement."
9. Cenário/Iluminação: "[Detalhes do cenário em inglês e iluminação da descrição] with soft indoor lighting and natural highlights."
10. Câmera/Estética: "Recorded with an invisible iPhone 16 Pro Max front camera, handheld selfie framing, natural depth of field, soft HDR, realistic smartphone exposure, slight handheld shake, and believable homemade smartphone video aesthetic."
11. Áudio: "Authentic audio capture with soft ambient [cenário] sounds and realistic smartphone microphone compression."
12. Restrições e Formato: "No plastic AI skin, no excessive glow, no beauty filter, no CGI appearance. 2K resolution. Vertical format 9:16. Duration: 8 seconds."

Retorne APENAS o prompt final em texto, sem introduções ou marcações de markdown adicionais.
"""
    user_input = f"""
Nome do Avatar: {name}
Gênero: {gender}
Faixa Etária: {age_group}
Descrição da Imagem: {prompt_description}
Fala: {dialogue_pt_br}
"""
    
    retries = 5
    for attempt in range(retries):
        try:
            response = client.models.generate_content(
                model='gemini-flash-lite-latest',
                contents=[system_prompt, user_input]
            )
            if response.text:
                return response.text.strip()
        except Exception as e:
            log(f"Erro na API (tentativa {attempt+1}/{retries}): {e}")
            time.sleep(5)
    return ""

def main():
    log("Iniciando backfill dos avatares antigos...")
    client = genai.Client(api_key=API_KEY)
    
    state = load_state()
    organized = state.get("organized", {})
    
    updated_count = 0
    
    for key, item in organized.items():
        # Identificar avatares antigos que não possuem nome definido ou prompt de vídeo
        if not item.get("avatar_name") or not item.get("video_prompt"):
            avatar_id = item.get("id", "Unknown")
            gender = item.get("gender", "Nao identificado")
            age_group = item.get("age_group", "")
            niches = item.get("niches", [])
            prompt_description = item.get("prompt_description", "")
            
            if gender == "Nao identificado" or not prompt_description:
                log(f"Pulando {avatar_id} pois gênero ou descrição são inválidos.")
                continue
                
            log(f"Atualizando {avatar_id} ({gender})...")
            
            # 1. Atribuir nome único
            name = get_unique_name(gender, state)
            item["avatar_name"] = name
            
            # 2. Gerar diálogo em português
            dialogue = generate_dialogue(name, gender, niches)
            item["dialogue_pt_br"] = dialogue
            
            # 3. Gerar prompt de vídeo usando Gemini
            log(f"  Gerando prompt de vídeo para '{name}' com Gemini...")
            video_prompt = generate_video_prompt_from_description(
                client, name, gender, age_group, prompt_description, dialogue
            )
            
            if video_prompt:
                item["video_prompt"] = video_prompt
                log(f"  Sucesso ao atualizar {avatar_id}: Nome: {name} | Fala: {dialogue}")
                updated_count += 1
            else:
                log(f"  Falha ao gerar o prompt de vídeo para {avatar_id}. Revertendo nome.")
                item["avatar_name"] = ""
                item["dialogue_pt_br"] = ""
                
            # Salvar o estado a cada avatar atualizado por segurança
            save_state(state)
            
            # Cooldown pequeno de 2 segundos para evitar rate limit de requisições de texto
            time.sleep(2)
            
    log(f"Backfill concluído! {updated_count} avatares antigos foram atualizados.")
    
if __name__ == "__main__":
    main()
