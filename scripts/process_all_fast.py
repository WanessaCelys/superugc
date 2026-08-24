import os
import sys
import json
import base64
import shutil
import time
import re
import urllib.request
import urllib.error

# Ensure UTF-8 output on Windows console
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

WORKSPACE = r"F:\app\SUPERUGC"
AVATARES_DIR = os.path.join(WORKSPACE, "Avatares")
STATE_FILE = os.path.join(WORKSPACE, "data", "state.json")
BIBLIOTECA_FILE = os.path.join(WORKSPACE, "data", "biblioteca_avatares.json")
WEB_AVATARS_FILE = os.path.join(WORKSPACE, "web", "src", "avatarsData.json")
NEW_BATCH_DIR = os.path.join(AVATARES_DIR, "novos avatares", "novos para analise")

# Load environment
env_path = os.path.join(WORKSPACE, ".env")
if os.path.exists(env_path):
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            if line.strip() and not line.startswith("#") and "=" in line:
                key, val = line.strip().split("=", 1)
                os.environ[key.strip()] = val.strip()

API_KEY = os.getenv("GEMINI_API_KEY")

def load_state():
    with open(STATE_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def save_state(state):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)

def clean_json(text):
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()

def get_mime_type(filename):
    ext = filename.lower().split('.')[-1]
    if ext in ['jpg', 'jpeg']:
        return 'image/jpeg'
    elif ext == 'png':
        return 'image/png'
    elif ext == 'webp':
        return 'image/webp'
    return 'image/jpeg'

def get_existing_names(state):
    names = set()
    for v in state.get("organized", {}).values():
        if isinstance(v, dict) and "avatar_name" in v:
            names.add(v["avatar_name"].strip())
    return names

MASCULINE_NAMES = [
    "Lucas", "Mateus", "Gabriel", "Rodrigo", "Felipe", "Thiago", "Bruno", "Diego",
    "Rafael", "Gustavo", "Eduardo", "Leonardo", "Marcelo", "Alexandre", "Caio",
    "Vinicius", "Henrique", "Danilo", "Renato", "Leandro", "Fabio", "Fernando",
    "Vitor", "Arthur", "Bernardo", "Heitor", "Davi", "Samuel", "Murilo", "Enzo",
    "Pedro", "Joao", "Guilherme", "Andre", "Carlos", "Marcos", "Ricardo", "Paulo",
    "Daniel", "Otavio", "Igor", "Augusto", "Breno", "Cesar", "Erick", "Fabiano",
    "Gilberto", "Hugo", "Italo", "Julio", "Kleber", "Luciano", "Mauricio", "Nelson",
    "Orlando", "Patrick", "Rogerio", "Sergio", "Tales", "Valter", "Wagner", "Yuri"
]

FEMININE_NAMES = [
    "Juliana", "Mariana", "Fernanda", "Beatriz", "Camila", "Larissa", "Amanda",
    "Leticia", "Bruna", "Jessica", "Carolina", "Gabriela", "Vanessa", "Patricia",
    "Aline", "Renata", "Debora", "Daniela", "Priscila", "Thais", "Bianca", "Rafaela",
    "Natalia", "Flavia", "Tatiane", "Sabrina", "Viviane", "Carla", "Monique", "Luciana",
    "Helena", "Alice", "Laura", "Manuela", "Sophia", "Isabella", "Luiza", "Valentina",
    "Giovanna", "Maria Eduarda", "Livia", "Lorena", "Cecilia", "Eloa", "Mirella",
    "Brenda", "Yasmin", "Marina", "Julia", "Clara", "Ana Paula", "Sandra", "Cristina",
    "Andrea", "Silvia", "Adriana", "Claudia", "Eliane", "Marcia", "Regina", "Sonia",
    "Marta", "Rosana", "Fatima", "Tania", "Denise", "Rita", "Vera", "Celia",
    "Simone", "Janaina", "Karina", "Kelly", "Lilian", "Mirian", "Nayara", "Pamela",
    "Raquel", "Samara", "Talita", "Victoria", "Wanessa", "Zulmira", "Betina", "Clarice",
    "Daniele", "Emanuelle", "Fabiana", "Gisele", "Ingrid", "Jaqueline", "Katia", "Luana"
]

def generate_unique_name(gender, existing_names, current_name=None):
    if current_name and current_name not in existing_names:
        return current_name
    
    if gender == "Dupla":
        for f1 in FEMININE_NAMES:
            for f2 in FEMININE_NAMES:
                if f1 != f2:
                    duo = f"{f1} e {f2}"
                    if duo not in existing_names:
                        return duo
    elif gender == "Masculino":
        for n in MASCULINE_NAMES:
            if n not in existing_names:
                return n
    else:
        for n in FEMININE_NAMES:
            if n not in existing_names:
                return n
    
    return f"Avatar {time.time_ns() % 1000}"

def classify_via_rest(file_path, folder_type, existing_names):
    filename = os.path.basename(file_path)
    mime_type = get_mime_type(filename)
    
    with open(file_path, "rb") as f:
        b64_data = base64.b64encode(f.read()).decode("utf-8")

    folder_context = ""
    enforced_style = ""
    enforced_gender = ""
    
    if folder_type == "dual quest":
        folder_context = "Esta imagem é do formato Dual Quest / Podcast com duas pessoas conversando em estúdio acolhedor de gravação."
        enforced_style = "Dual Quest"
        enforced_gender = "Dupla"
    elif folder_type == "entrevista":
        folder_context = "Esta imagem é do formato Entrevista, com repórter/apresentador(a) em ambiente externo, shopping, evento ou calçada segurando ou usando microfone."
        enforced_style = "Entrevista"
    elif folder_type == "influencer restaurante":
        folder_context = "Esta imagem é do formato Influencer gravando em Restaurante, Café, Bistrô ao ar livre ou ambiente gastronômico elegante com flores e pérgolas."
        enforced_style = "Influencer"
    elif folder_type == "inlfuencer rua":
        folder_context = "Esta imagem é do formato Influencer gravando na Rua, calçada urbana, parque ou praça arborizada."
        enforced_style = "Influencer"
    elif folder_type == "progrma de tv":
        folder_context = "Esta imagem é do formato Programa de TV / Noticiário em estúdio televisivo profissional."
        enforced_style = "Programa de TV"

    prompt = f"""
    Analise esta imagem de avatar para marketing digital e UGC.
    Contexto da imagem: {folder_context}

    Você deve responder ESTRITAMENTE com um objeto JSON válido, sem markdown ou texto extra, contendo as seguintes chaves:
    1. "gender": {"'Dupla'" if enforced_gender == "Dupla" else "'Feminino', 'Masculino' ou 'Dupla'"}.
    2. "age_group": "Jovem" (18-35), "Meia idade" (36-55) ou "Senior" (56+).
    3. "style": "{enforced_style if enforced_style else 'UGC, Influencer, Entrevista, Podcast, Dual Quest, Programa de TV ou Expert/VSL'}".
    4. "niches": Lista com 1 a 4 nichos compatíveis estritamente escolhidos de: ["Beleza / skincare", "Emagrecimento", "IA / renda extra", "Relacionamento", "Saúde", "nutraceuticos", "Cabelo", "Maternidade", "Produtos de casa", "Espiritualidade", "Moda feminina"].
    5. "avatar_name": Nome comum e amigável em português (se for Dupla, no formato "Nome1 e Nome2", ex: "Camila e Bruna" ou "Larissa e Bianca").
    6. "prompt_description": Prompt em INGLÊS ultra detalhado para recriar a IMAGEM no Midjourney/Flux. Termine OBRIGATORIAMENTE com:
       "natural skin textures, visible pores, soft expression lines, no excessive shine. Amateur mobile phone photo taken with iPhone 16 Pro Max, natural depth of field, soft HDR, 2K resolution, 9:16 aspect ratio."
    7. "video_prompt": Prompt em INGLÊS de 8 segundos para VÍDEO selfie/motion no Kling/Veo/Sedance, contendo os 12 blocos contíguos:
       - Bloco 1 (Introdução): "Amateur ultra realistic UGC video of a confident [Age]-year-old [Ethnicity] [Gender] inside [Location/Scenario] recording natural and organic content..."
       - Bloco 2 (Rosto/Pele)
       - Bloco 3 (Cabelo)
       - Bloco 4 (Roupa)
       - Bloco 5 (Objeto segurado ou microfone)
       - Bloco 6 (Ação e Direção do Olhar)
       - Bloco 7 (Fala): "Dialogue in Brazilian Portuguese: "[Texto exato da fala do item 8]""
       - Bloco 8 (Comportamento natural, piscadas, respiração sutil)
       - Bloco 9 (Cenário detalhado)
       - Bloco 10 (Câmera iPhone 16 Pro Max, 9:16 vertical)
       - Bloco 11 (Áudio ambiente realista)
       - Bloco 12 (Finalização): "No plastic AI skin, no excessive glow, no beauty filter, no CGI appearance. 2K resolution. Vertical format 9:16. Duration: 8 seconds."
    8. "dialogue_pt_br": Fala em português do Brasil de 8 segundos amigável e natural adaptada aos nichos:
       - Se individual: "Eu sou a/o [Nome], avatar do Super UGC. Posso te ajudar a vender produtos de [nichos], de forma natural e realista."
       - Se Dupla: "Nós somos [Nome1 e Nome2], avatares do Super UGC. Podemos te ajudar a vender produtos de [nichos], de forma natural e realista."
    """

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key={API_KEY}"
    payload = {
        "contents": [{
            "parts": [
                {"inline_data": {"mime_type": mime_type, "data": b64_data}},
                {"text": prompt}
            ]
        }],
        "generationConfig": {
            "response_mime_type": "application/json"
        }
    }

    for attempt in range(8):
        try:
            req = urllib.request.Request(
                url, 
                data=json.dumps(payload).encode("utf-8"), 
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=25) as response:
                res_json = json.loads(response.read().decode("utf-8"))
                raw_text = res_json["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(clean_json(raw_text))
                if isinstance(parsed, list):
                    parsed = parsed[0]
                
                gender = enforced_gender if enforced_gender else parsed.get("gender", "Feminino")
                if gender not in ["Masculino", "Feminino", "Dupla"]:
                    gender = "Feminino"
                    
                age_group = parsed.get("age_group", "Jovem")
                if age_group not in ["Jovem", "Meia idade", "Senior"]:
                    age_group = "Jovem"
                    
                style = enforced_style if enforced_style else parsed.get("style", "Influencer")
                
                allowed_niches = ["Beleza / skincare", "Emagrecimento", "IA / renda extra", "Relacionamento", "Saúde", "nutraceuticos", "Cabelo", "Maternidade", "Produtos de casa", "Espiritualidade", "Moda feminina"]
                clean_niches = [n for n in parsed.get("niches", []) if n in allowed_niches]
                if not clean_niches:
                    clean_niches = ["Beleza / skincare", "Moda feminina"]
                    
                raw_name = parsed.get("avatar_name", "")
                unique_name = generate_unique_name(gender, existing_names, raw_name)
                existing_names.add(unique_name)
                
                dial = parsed.get("dialogue_pt_br", "")
                if gender == "Dupla":
                    if not dial or "somos" not in dial:
                        dial = f"Nós somos {unique_name}, avatares do Super UGC. Podemos te ajudar a vender produtos de {clean_niches[0].lower()}, de forma natural e realista."
                else:
                    art = "o" if gender == "Masculino" else "a"
                    if not dial or "sou" not in dial:
                        dial = f"Eu sou {art} {unique_name}, avatar do Super UGC. Posso te ajudar a vender produtos de {clean_niches[0].lower()}, de forma natural e realista."

                dial = re.sub(r'Eu sou [oa]\s+[^,]+,', f'Eu sou { "o" if gender == "Masculino" else "a" } {unique_name},', dial)
                dial = re.sub(r'Nós somos\s+[^,]+,', f'Nós somos {unique_name},', dial)

                vid_prompt = parsed.get("video_prompt", "")
                if 'Dialogue in Brazilian Portuguese:' in vid_prompt:
                    vid_prompt = re.sub(r'Dialogue in Brazilian Portuguese:\s*"[^"]*"', f'Dialogue in Brazilian Portuguese: "{dial}"', vid_prompt)

                return {
                    "gender": gender,
                    "age_group": age_group,
                    "style": style,
                    "niches": clean_niches,
                    "avatar_name": unique_name,
                    "prompt_description": parsed.get("prompt_description", ""),
                    "video_prompt": vid_prompt,
                    "dialogue_pt_br": dial
                }
        except Exception as e:
            print(f"Tentativa {attempt+1} para {filename} falhou: {e}", flush=True)
            time.sleep(2)

    raise Exception(f"Falha total ao processar {filename}")

def main():
    state = load_state()
    existing_names = get_existing_names(state)
    last_number = state.get("last_number", 270)
    print(f"Estado atual: {len(state.get('organized', {}))} organizados, last_number = {last_number}", flush=True)

    folders = [f for f in os.listdir(NEW_BATCH_DIR) if os.path.isdir(os.path.join(NEW_BATCH_DIR, f))]
    all_files_to_process = []
    
    for folder in sorted(folders):
        folder_p = os.path.join(NEW_BATCH_DIR, folder)
        files = [f for f in os.listdir(folder_p) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
        for f in sorted(files):
            key = f"novos_analise/{folder}/{f}"
            all_files_to_process.append((folder, f, os.path.join(folder_p, f), key))

    print(f"Total de arquivos no lote: {len(all_files_to_process)}", flush=True)

    processed_count = 0
    for idx, (folder_type, filename, full_path, state_key) in enumerate(all_files_to_process, 1):
        if state_key in state.get("organized", {}):
            print(f"[{idx}/{len(all_files_to_process)}] Já processado anteriormente: {filename} -> {state['organized'][state_key]['avatar_id']}", flush=True)
            continue

        last_number += 1
        avatar_id = f"avatar_{last_number:03d}"
        ext = os.path.splitext(filename)[1].lower()
        new_filename = f"{avatar_id}{ext}"
        
        print(f"\n[{idx}/{len(all_files_to_process)}] Processando: {folder_type} / {filename} -> {avatar_id}...", flush=True)
        
        metadata = classify_via_rest(full_path, folder_type, existing_names)
        print(f"  -> {metadata['avatar_name']} | {metadata['gender']} | {metadata['age_group']} | {metadata['style']} | {metadata['niches'][:2]}", flush=True)
        
        target_dir = os.path.join(AVATARES_DIR, metadata["gender"], metadata["age_group"], metadata["style"])
        os.makedirs(target_dir, exist_ok=True)
        target_path = os.path.join(target_dir, new_filename)
        shutil.copy2(full_path, target_path)
        
        rel_path = os.path.relpath(target_path, WORKSPACE).replace("\\", "/")
        
        state["organized"][state_key] = {
            "avatar_id": avatar_id,
            "avatar_name": metadata["avatar_name"],
            "gender": metadata["gender"],
            "age_group": metadata["age_group"],
            "style": metadata["style"],
            "niches": metadata["niches"],
            "prompt_description": metadata["prompt_description"],
            "video_prompt": metadata["video_prompt"],
            "dialogue_pt_br": metadata["dialogue_pt_br"],
            "local_organized_path": target_path,
            "caminho_relativo": rel_path,
            "is_free": False,
            "created_at": time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())
        }
        state["last_number"] = last_number
        save_state(state)
        processed_count += 1
        time.sleep(0.3)

    print(f"\n========================================================", flush=True)
    print(f"Processamento concluído com sucesso! Novos avatares adicionados: {processed_count}", flush=True)
    print(f"Total organizado: {len(state['organized'])}, último ID: avatar_{last_number:03d}", flush=True)
    print(f"========================================================", flush=True)

    # Atualizar biblioteca consolidada e fallback do frontend
    library = []
    for k, info in state["organized"].items():
        if isinstance(info, dict) and "avatar_id" in info:
            abs_p = info.get("local_organized_path", "")
            rel_p = info.get("caminho_relativo", "")
            if not rel_p and abs_p:
                rel_p = os.path.relpath(abs_p, WORKSPACE).replace("\\", "/")
                
            library.append({
                "id": info.get("avatar_id"),
                "nome_avatar": info.get("avatar_name", ""),
                "genero": info.get("gender", ""),
                "faixa_etaria": info.get("age_group", ""),
                "estilo": info.get("style", ""),
                "nichos": info.get("niches", []),
                "caminho_relativo": rel_p,
                "prompt_descritivo": info.get("prompt_description", ""),
                "prompt_video": info.get("video_prompt", ""),
                "fala_video": info.get("dialogue_pt_br", ""),
                "is_free": info.get("is_free", False),
                "created_at": info.get("created_at", time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime()))
            })

    def get_num(x):
        try:
            return int(x["id"].replace("avatar_", ""))
        except:
            return 9999
    library.sort(key=get_num)

    with open(BIBLIOTECA_FILE, "w", encoding="utf-8") as f:
        json.dump(library, f, indent=2, ensure_ascii=False)
    print(f"Atualizado {BIBLIOTECA_FILE} com {len(library)} avatares.", flush=True)

    with open(WEB_AVATARS_FILE, "w", encoding="utf-8") as f:
        json.dump(library, f, indent=2, ensure_ascii=False)
    print(f"Atualizado {WEB_AVATARS_FILE} com {len(library)} avatares.", flush=True)

if __name__ == "__main__":
    main()
