import os
import sys
import json
import shutil
import time
import traceback
import re
from google import genai
from google.genai import types

# Configurações do Workspace
WORKSPACE = r"F:\app\SUPERUGC"
AVATARES_DIR = os.path.join(WORKSPACE, "Avatares")
STATE_FILE = os.path.join(WORKSPACE, "data", "state.json")
LOG_FILE = os.path.join(WORKSPACE, "logs", "organize.log")
DOWNLOADED_RAW_DIR = os.path.join(WORKSPACE, "downloaded_raw")

# Tenta carregar as variáveis do arquivo .env no workspace, priorizando seus valores
try:
    env_path = os.path.join(WORKSPACE, ".env")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.strip() and not line.startswith("#"):
                    key, val = line.strip().split("=", 1)
                    os.environ[key.strip()] = val.strip()
except Exception as e:
    print(f"Aviso ao carregar .env: {e}")

API_KEY = os.getenv("GEMINI_API_KEY")

def log(message):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    formatted = f"[{timestamp}] {message}"
    print(formatted)
    sys.stdout.flush()
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(formatted + "\n")
    except:
        pass

def load_state():
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                state = json.load(f)
                if "downloaded" not in state:
                    state["downloaded"] = {}
                if "organized" not in state:
                    state["organized"] = {}
                if "last_number" not in state:
                    state["last_number"] = 0
                return state
        except Exception as e:
            log(f"Aviso: Falha ao carregar state.json, iniciando um novo. Erro: {e}")
    return {"downloaded": {}, "organized": {}, "last_number": 0}

def save_state(state):
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2, ensure_ascii=False)
        # Sincroniza a biblioteca consolidada biblioteca_avatares.json
        update_library_file(state)
    except Exception as e:
        log(f"Erro ao salvar state.json: {e}")

def update_library_file(state):
    library = []
    for file_key, info in state["organized"].items():
        abs_path = info.get("local_organized_path")
        if not abs_path:
            continue
        # Calcular caminho relativo ao workspace para uso no frontend
        rel_path = os.path.relpath(abs_path, WORKSPACE)
        rel_path = rel_path.replace("\\", "/") # Normalizar barras para web
        
        # Obter data de criação/modificação do arquivo
        try:
            mtime = os.path.getmtime(abs_path)
            created_at = time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime(mtime))
        except:
            created_at = time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())
            
        library.append({
            "id": info.get("avatar_id", "Desconhecido"),
            "caminho_relativo": rel_path,
            "genero": info.get("gender"),
            "faixa_etaria": info.get("age_group"),
            "estilo": info.get("style"),
            "nichos": info.get("niches", []),
            "prompt_descritivo": info.get("prompt_description", ""),
            "nome_avatar": info.get("avatar_name", ""),
            "prompt_video": info.get("video_prompt", ""),
            "fala_video": info.get("dialogue_pt_br", ""),
            "created_at": created_at
        })
    
    # Ordenar por id (ex: avatar_001, avatar_002)
    try:
        library.sort(key=lambda x: int(x["id"].split("_")[1]) if "_" in x["id"] else 99999)
    except Exception as e:
        pass
        
    library_file = os.path.join(WORKSPACE, "data", "biblioteca_avatares.json")
    try:
        with open(library_file, "w", encoding="utf-8") as f:
            json.dump(library, f, indent=2, ensure_ascii=False)
    except Exception as e:
        log(f"Erro ao salvar biblioteca_avatares.json: {e}")

def get_mime_type(filename):
    ext = os.path.splitext(filename.lower())[1]
    if ext == '.png':
        return 'image/png'
    elif ext in ['.jpg', '.jpeg', '.jfif']:
        return 'image/jpeg'
    elif ext == '.webp':
        return 'image/webp'
    elif ext == '.gif':
        return 'image/gif'
    elif ext == '.mp4':
        return 'video/mp4'
    return None

def clean_json(text):
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()

def classify_avatar(client, file_path):
    filename = os.path.basename(file_path)
    mime_type = get_mime_type(filename)
    
    if not mime_type:
        log(f"Pulando chamada de API para {filename} (Extensão/tipo mime não suportado)")
        return {
            "gender": "Nao identificado", 
            "age_group": "Nao identificado", 
            "style": "Outros",
            "niches": [],
            "prompt_description": "No prompt available due to unsupported file format.",
            "avatar_name": "",
            "video_prompt": "",
            "dialogue_pt_br": ""
        }
        
    # Verificar tamanho do arquivo (limite de 15MB)
    size_mb = os.path.getsize(file_path) / (1024 * 1024)
    if size_mb > 15.0:
        log(f"Pulando chamada de API para {filename} (Arquivo muito grande: {size_mb:.2f}MB)")
        return {
            "gender": "Nao identificado", 
            "age_group": "Nao identificado", 
            "style": "Outros",
            "niches": [],
            "prompt_description": "No prompt available because the file size was too large.",
            "avatar_name": "",
            "video_prompt": "",
            "dialogue_pt_br": ""
        }

    # Ler os bytes
    with open(file_path, "rb") as f:
        data = f.read()
    
    # Prompt detalhado de acordo com a Skill e especificações do usuário (Imagem + Vídeo integrados)
    prompt = """
    Analise esta imagem ou vídeo de avatar para marketing.
    Você deve responder ESTRITAMENTE com um objeto JSON válido, sem markdown ou texto extra, contendo as seguintes     1. "gender": "Masculino", "Feminino", "Dupla" (se houver duas pessoas/casal na imagem/vídeo) ou "Nao identificado" (seja extremamente preciso com base nos traços do avatar).
    2. "age_group": "Jovem", "Meia idade" ou "Senior" (Jovem: 18-35 anos; Meia idade: 36-55 anos; Senior: 56+ anos).
    3. "style": "UGC", "Expert/VSL", "Caseiro", "Podcast", "Programa de TV" ou "Influencer" (Podcast: tem microfone profissional de podcast no cenário; Programa de TV: ambiente de estúdio com várias pessoas ou cenário de entrevista profissional; UGC/Caseiro/Influencer: gravado em casa, selfie, etc.).
    4. "niches": Uma lista com de 1 a 4 nichos que combinam perfeitamente com o avatar, escolhidos estritamente do seguinte grupo: "Beleza / skincare", "Emagrecimento", "IA / renda extra", "Relacionamento", "Saúde", "nutraceuticos", "Cabelo", "Maternidade", "Produtos de casa", "Espiritualidade", "Moda feminina".
    
    5. "prompt_description": Um prompt em INGLÊS super detalhado para recriar esta IMAGEM idêntica em IAs geradoras de imagem (ex: Flux/Midjourney). O prompt deve seguir a estrutura:
       [Pose, Angle & Framing] of a [Ethnicity, Age and Gender] with [Detailed Physical Features, Hair & Expression], wearing [Detailed Clothing & Accessories], in a [Detailed Background Scenario with furniture and objects], [Lighting Style].
       Termine o prompt de imagem OBRIGATORIAMENTE com a seguinte frase exata:
       "natural skin textures, visible pores, soft expression lines, no excessive shine. Amateur mobile phone photo taken with iPhone 16 Pro Max, natural depth of field, soft HDR, 2K resolution, 9:16 aspect ratio."
       
    6. "avatar_name": Um nome comum e amigável que combine perfeitamente com a etnia, gênero e idade aproximada do avatar. Se for "Dupla", deve ser composto no formato "Nome1 e Nome2" (ex: "Mateus e Tiago" ou "Mariana e Theo"). Pode ser um nome de qualquer etnia ou nacionalidade (latino, americano, europeu, asiático, etc.) dependendo da aparência visual do personagem na imagem, mas sem sobrenomes complexos, números, asteriscos ou caracteres especiais.
    
    7. "video_prompt": Um prompt em INGLÊS de 8 segundos para gerar um VÍDEO UGC selfie do avatar falando em uma IA geradora de vídeo (ex: Kling/Runway Gen-3). O prompt de vídeo deve conter os seguintes 12 blocos contíguos de parágrafos na ordem descrita abaixo, separados por quebras de linha:
       - Bloco 1 (Introdução): "Amateur ultra realistic UGC video of a confident [Age]-year-old [Ethnicity] [Gender] inside [Location/Scenario] recording natural and organic content like a real influencer selfie video."
       - Bloco 2 (Rosto/Pele): Descrever pele real com poros visíveis, marcas de expressão e imperfeições.
       - Bloco 3 (Cabelo): Cor, textura, comprimento e estilo natural.
       - Bloco 4 (Roupa): Detalhes específicos de peças, tecido e caimento.
       - Bloco 5 (Objeto): Descrever um pequeno objeto que o avatar segura de forma casual (ex: copo de café, fone de ouvido, aplicador de batom/skincare).
       - Bloco 6 (Ação e Direção do Olhar):
         * Se o avatar na imagem original estiver olhando para a câmera, descreva a ação assim: "At the beginning of the video, [he/she] [action] and starts speaking naturally, looking directly into the camera lens like talking to a close friend."
         * Se o avatar na imagem original estiver de perfil, de lado ou olhando para fora da tela (como em setups de podcast ou entrevistas), descreva a ação assim: "At the beginning of the video, [he/she] [action] and starts speaking naturally, maintaining [his/her] gaze slightly to the side, focused on the microphone or the interviewer outside the frame, without looking at the camera lens."
       - Bloco 7 (Fala): "Dialogue in Brazilian Portuguese: "[Texto exato da fala do avatar do item 8]""
       - Bloco 8 (Comportamento): "Natural [feminine/masculine/duo] behavior, subtle blinking, relaxed facial muscles, realistic breathing, authentic micro expressions, natural eye movement, and slight handheld movement."
       - Bloco 9 (Cenário): Descrição detalhada do cenário com mobílias e iluminação natural.
       - Bloco 10 (Câmera): "Recorded with an invisible iPhone 16 Pro Max front camera, handheld selfie framing, natural depth of field, soft HDR, realistic smartphone exposure, slight handheld shake, and believable homemade smartphone video aesthetic."
       - Bloco 11 (Áudio): "Authentic audio capture with soft ambient [location] sounds and realistic smartphone microphone compression."
       - Bloco 12 (Finalização): "No plastic AI skin, no excessive glow, no beauty filter, no CGI appearance. 2K resolution. Vertical format 9:16. Duration: 8 seconds."
       
    8. "dialogue_pt_br": Uma fala em português do Brasil de exatamente 8 segundos amigável e natural, adaptada aos nichos do avatar. Siga estritamente estes modelos de fala:
       - Se for individual: "Eu sou o/a [Nome do Avatar], um/a avatar do Super UGC. Posso te ajudar a vender produtos de [Nichos selecionados em formato amigável, ex: 'beleza e skincare' ou 'saúde e emagrecimento'], de forma natural e realista."
       - Se for "Dupla": "Nós somos [Nome do Avatar], avatares do Super UGC. Podemos te ajudar a vender produtos de [Nichos selecionados em formato amigável, ex: 'beleza e skincare' ou 'saúde e emagrecimento'], de forma natural e realista."
       Use o nome escolhido em "avatar_name". A frase deve ser exatamente como o modelo acima.
    """

    retries = 10
    for attempt in range(retries):
        try:
            response = client.models.generate_content(
                model='gemini-flash-lite-latest',
                contents=[
                    types.Part.from_bytes(data=data, mime_type=mime_type),
                    prompt
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                ),
            )
            
            resp_text = clean_json(response.text)
            parsed = json.loads(resp_text)
            
            # Normalizar e validar chaves
            gender = parsed.get("gender", "Nao identificado")
            age_group = parsed.get("age_group", "Nao identificado")
            style = parsed.get("style", "Nao identificado")
            niches = parsed.get("niches", [])
            prompt_description = parsed.get("prompt_description", "")
            avatar_name = parsed.get("avatar_name", "")
            video_prompt = parsed.get("video_prompt", "")
            dialogue_pt_br = parsed.get("dialogue_pt_br", "")
            
            if gender not in ["Masculino", "Feminino", "Dupla"]:
                gender = "Nao identificado"
            if age_group not in ["Jovem", "Meia idade", "Senior"]:
                age_group = "Nao identificado"
            if style not in ["UGC", "Expert/VSL", "Caseiro", "Podcast", "Programa de TV", "Influencer"]:
                style = "Nao identificado"
                
            allowed_niches = ["Beleza / skincare", "Emagrecimento", "IA / renda extra", "Relacionamento", "Saúde", "nutraceuticos", "Cabelo", "Maternidade", "Produtos de casa", "Espiritualidade", "Moda feminina"]
            clean_niches = [n for n in niches if n in allowed_niches]
                
            return {
                "gender": gender, 
                "age_group": age_group, 
                "style": style, 
                "niches": clean_niches, 
                "prompt_description": prompt_description,
                "avatar_name": avatar_name,
                "video_prompt": video_prompt,
                "dialogue_pt_br": dialogue_pt_br
            }
            
        except Exception as e:
            err_str = str(e)
            if "429" in err_str or "ResourceExhausted" in err_str:
                log(f"Limite de requisições atingido para {filename}. Aguardando 60 segundos antes da tentativa {attempt+1}/{retries}...")
                time.sleep(60)
            else:
                log(f"Erro ao classificar {filename}: {e}. Tentativa {attempt+1}/{retries}...")
                time.sleep(5)
                
    log(f"Falha ao classificar {filename} após {retries} tentativas.")
    return {
        "gender": "Nao identificado", 
        "age_group": "Nao identificado", 
        "style": "Nao identificado",
        "niches": [],
        "prompt_description": "Failed to generate prompt description.",
        "avatar_name": "",
        "video_prompt": "",
        "dialogue_pt_br": ""
    }

# Listas de nomes únicos brasileiros para avatares (ampliada com mais de 150 nomes cada)
MASCULINE_NAMES = [
    "Thiago", "Mateus", "Lucas", "Gabriel", "Felipe", "Bruno", "Rodrigo", "Rafael", 
    "Daniel", "Gustavo", "Leonardo", "Marcelo", "Renato", "Andre", "Eduardo", 
    "Fernando", "Alexandre", "Fabio", "Caio", "Vinicius", "Diego", "Guilherme", 
    "Arthur", "Bernardo", "Heitor", "Davi", "Lorenzo", "Enzo", "Samuel", "Pedro", 
    "João", "Francisco", "Antonio", "Carlos", "Paulo", "José", "Marcos", "Luis", 
    "Adriano", "Roberto", "Henrique", "Murilo", "Vitor", "Otavio", "Augusto", 
    "Igor", "Douglas", "Alex", "Alan", "Breno", "Diogo", "Danilo", "Erick", 
    "Hugo", "Yuri", "Leandro", "Mauricio", "Renan", "Kleber", "Rogerio", 
    "Ronaldo", "Robson", "Valter", "Wagner", "Walter", "Yago", "Zeca", "Ricardo",
    "Alvaro", "Alberto", "Aldo", "Alfredo", "Aluisio", "Amadeu", "Amaro", "Anisio",
    "Arnaldo", "Afonso", "Benedito", "Benjamin", "Bento", "Camilo", "Cassio",
    "Celso", "Cesar", "Cicero", "Claudio", "Clovis", "Cristiano", "Damiao",
    "Decio", "Deni", "Dionisio", "Domingos", "Donizete", "Edilson", "Edmilson",
    "Edson", "Eliel", "Eliseu", "Eloi", "Elton", "Emanuel", "Emerson", "Emilio",
    "Eneas", "Erasmo", "Ernesto", "Esmael", "Estevao", "Euzebio", "Evaldo",
    "Evandro", "Everaldo", "Everton", "Fabiano", "Fausto", "Felix", "Flavio",
    "Franklin", "Gaspar", "Gelson", "Geraldo", "Gerson", "Gilberto", "Gilmar",
    "Gilson", "Giordano", "Giovani", "Glauco", "Gomes", "Gonçalo", "Guto",
    "Hamilton", "Haroldo", "Helio", "Helder", "Hermes", "Humberto", "Ismael",
    "Israel", "Italo", "Ivan", "Jader", "Jaime", "Jamil", "Jandir", "Janes",
    "Jeferson", "Jeremias", "Joaquim", "Jonas", "Jorge", "Josue", "Juliano",
    "Julio", "Juracy", "Jurandir", "Juvenal", "Lauro", "Laerte", "Lazaro",
    "Lineu", "Luan", "Luciano", "Lucio", "Luigi", "Manuel", "Mario", "Mateo",
    "Matias", "Mauro", "Max", "Messias", "Miguel", "Milton", "Moacir", "Moises",
    "Natan", "Nelson", "Newton", "Ney", "Nivaldo", "Noel", "Norberto", "Olavo",
    "Olimpio", "Orlando", "Oscar", "Osmar", "Osvaldo", "Oswaldo", "Pascoal",
    "Patrício", "Plinio", "Radames", "Raimundo", "Ramon", "Raul", "Reginaldo",
    "Reinaldo", "Rivaldo", "Rodolfo", "Romeu", "Romulo", "Roque", "Rubens",
    "Rui", "Sabino", "Salomao", "Saulo", "Sebastiao", "Sergio", "Severino",
    "Sidnei", "Silas", "Silveira", "Silvio", "Tadeu", "Tales", "Tarcisio",
    "Tito", "Tomaz", "Ulysses", "Valdemar", "Valdir", "Vanderlei", "Vicente",
    "Vidal", "Vilmar", "Waldemar", "Washington", "Wellington", "William", "Wilson"
]

FEMININE_NAMES = [
    "Renata", "Luna", "Camila", "Amanda", "Beatriz", "Carolina", "Deborah", "Eliana", 
    "Fernanda", "Gabriela", "Helena", "Isabela", "Julia", "Larissa", "Mariana", 
    "Natalia", "Olivia", "Patricia", "Roberta", "Sandra", "Tatiana", "Vanessa", 
    "Yasmin", "Alice", "Sophia", "Laura", "Isabella", "Manuela", "Valentina", 
    "Giovanna", "Maria", "Ana", "Clara", "Luana", "Leticia", "Bianca", "Jessica", 
    "Bruna", "Aline", "Priscila", "Juliana", "Kelly", "Livia", "Lorena", "Luiza", 
    "Marcela", "Marina", "Melissa", "Nicole", "Rafaela", "Rebeca", "Sarah", 
    "Thais", "Vitoria", "Barbara", "Debora", "Elaine", "Fabiana", "Flavia", 
    "Gisele", "Glaucia", "Iara", "Lilian", "Milena", "Nair", "Paloma", "Regina", 
    "Rosana", "Sabrina", "Simone", "Talita", "Valeria", "Viviane",
    "Adriana", "Alessandra", "Andreia", "Carla", "Cintia", "Cristiana", "Daniela",
    "Denise", "Ester", "Eunice", "Fatima", "Heloisa", "Ines", "Ingrid", "Irene",
    "Isabel", "Ivone", "Janaina", "Jaqueline", "Joana", "Karina", "Katya",
    "Luzia", "Madalena", "Mara", "Marcia", "Margaret", "Marilene", "Marilia",
    "Marisa", "Marta", "Michele", "Monica", "Nadia", "Nara", "Neusa", "Paula",
    "Rachel", "Rita", "Rosangela", "Rosemary", "Ruth", "Sheila", "Silvia",
    "Silvana", "Sonia", "Suely", "Tania", "Tereza", "Vania", "Vera", "Veronica",
    "Vivian", "Zelia", "Adeline", "Agatha", "Alana", "Alicia", "Analu", "Anelise",
    "Antonella", "Ariane", "Ayla", "Betina", "Catarina", "Cecilia", "Clarice",
    "Cloe", "Daiane", "Dandara", "Dora", "Elisa", "Eloa", "Emanuella", "Emilly",
    "Evelyn", "Fabiola", "Filipa", "Flora", "Francine", "Greice", "Iolanda",
    "Iris", "Isadora", "Jade", "Kamila", "Kamilly", "Lara", "Lavinia", "Leandra",
    "Lis", "Liz", "Luma", "Mabel", "Maisa", "Maju", "Maysa", "Mel", "Micaela",
    "Mirian", "Monique", "Nathalia", "Nayara", "Noemi", "Pamela", "Paola",
    "Pietra", "Poliana", "Samara", "Sofia", "Stela", "Suelen", "Taina", "Thalita",
    "Yara", "Zoe"
]

def get_used_names(state):
    used = set()
    for file_key, info in state.get("organized", {}).items():
        name = info.get("avatar_name")
        if name:
            used.add(name.strip().lower())
    return used

def get_unique_name(gender, state):
    used_names = get_used_names(state)
    if gender == "Dupla":
        import random
        # Generates a combination name like "Mateus e Tiago", "Mariana e Theo", etc.
        type_choice = random.choice(["MF", "MM", "FF"])
        for _ in range(50):
            if type_choice == "MF":
                n1 = random.choice(MASCULINE_NAMES)
                n2 = random.choice(FEMININE_NAMES)
            elif type_choice == "MM":
                n1 = random.choice(MASCULINE_NAMES)
                n2 = random.choice([n for n in MASCULINE_NAMES if n != n1])
            else:
                n1 = random.choice(FEMININE_NAMES)
                n2 = random.choice([n for n in FEMININE_NAMES if n != n1])
            
            compound = f"{n1} e {n2}"
            if compound.lower() not in used_names:
                return compound
        # Fallback if somehow fails
        return "Mateus e Tiago"
        
    elif gender == "Feminino":
        pool = FEMININE_NAMES
        first_comp = ["Maria", "Ana", "Laura", "Julia", "Clara", "Livia", "Luiza", "Sarah", "Stella", "Sophia", "Camila", "Elena"]
        second_comp = ["Beatriz", "Eduarda", "Helena", "Alice", "Carolina", "Gabriela", "Cristina", "Luisa", "Fernanda", "Vitoria", "Leticia", "Regina", "Aparecida"]
    else:
        pool = MASCULINE_NAMES
        first_comp = ["João", "José", "Pedro", "Julio", "Carlos", "Marcos", "Luiz", "Paulo", "Victor", "Arthur", "Francisco", "Antonio"]
        second_comp = ["Eduardo", "Henrique", "Augusto", "Cesar", "Gabriel", "Lucas", "Felipe", "Daniel", "Mateus", "Otavio", "Fernando", "Alexandre"]
        
    # Tenta usar o pool de nomes simples primeiro
    for name in pool:
        if name.strip().lower() not in used_names:
            return name
            
    # Se esgotar, gera nomes compostos reais combinando primeiro e segundo nome
    for f in first_comp:
        for s in second_comp:
            compound_name = f"{f} {s}"
            if compound_name.strip().lower() not in used_names:
                return compound_name
                
    # Caso extremo de segurança (combinação de segurança aleatória)
    import random
    while True:
        compound_name = f"{random.choice(pool)} {random.choice(second_comp)}"
        if compound_name.strip().lower() not in used_names:
            return compound_name

def generate_dialogue(name, gender, niches):
    niche_map = {
        "Beleza / skincare": "beleza e skincare",
        "Emagrecimento": "emagrecimento",
        "IA / renda extra": "inteligência artificial e renda extra",
        "Relacionamento": "relacionamento",
        "Saúde": "saúde",
        "nutraceuticos": "nutracêuticos",
        "Cabelo": "cabelo",
        "Maternidade": "maternidade",
        "Produtos de casa": "produtos de casa",
        "Espiritualidade": "espiritualidade",
        "Moda feminina": "moda feminina"
    }
    friendly_niches = [niche_map.get(n, n.lower()) for n in niches]
    
    if len(friendly_niches) == 0:
        niches_str = "diversos produtos"
    elif len(friendly_niches) == 1:
        niches_str = friendly_niches[0]
    elif len(friendly_niches) == 2:
        niches_str = f"{friendly_niches[0]} e {friendly_niches[1]}"
    else:
        niches_str = ", ".join(friendly_niches[:-1]) + f" e {friendly_niches[-1]}"
        
    if gender == "Feminino":
        return f"Eu sou a {name}, uma avatar do Super UGC. Posso te ajudar a vender produtos de {niches_str}, de forma natural e realista."
    elif gender == "Dupla":
        return f"Nós somos {name}, avatares do Super UGC. Podemos te ajudar a vender produtos de {niches_str}, de forma natural e realista."
    else:
        return f"Eu sou o {name}, um avatar do Super UGC. Posso te ajudar a vender produtos de {niches_str}, de forma natural e realista."

def backup_metadata():
    backup_dir = os.path.join(WORKSPACE, "data", "backups")
    os.makedirs(backup_dir, exist_ok=True)
    timestamp = time.strftime("%Y%m%d_%H%M%S")
    
    for file_name in ["state.json", "biblioteca_avatares.json"]:
        src = os.path.join(WORKSPACE, "data", file_name)
        if os.path.exists(src):
            dst = os.path.join(backup_dir, f"{os.path.splitext(file_name)[0]}_{timestamp}.json")
            try:
                shutil.copy2(src, dst)
                # Manter apenas os 10 backups mais recentes para segurança e controle de espaço
                backups = sorted(
                    [f for f in os.listdir(backup_dir) if f.startswith(os.path.splitext(file_name)[0] + "_")],
                    key=lambda x: os.path.getmtime(os.path.join(backup_dir, x))
                )
                while len(backups) > 10:
                    os.remove(os.path.join(backup_dir, backups.pop(0)))
            except Exception as e:
                print(f"Erro ao criar backup de {file_name}: {e}")

def main():
    log("Iniciando processo local de classificação e organização de avatares...")
    backup_metadata()

    
    # Garantir pasta Avatares
    if os.path.exists(AVATARES_DIR):
        if os.path.isfile(AVATARES_DIR):
            log(f"Removendo arquivo existente em {AVATARES_DIR} para criar diretório.")
            os.remove(AVATARES_DIR)
            os.makedirs(AVATARES_DIR)
    else:
        os.makedirs(AVATARES_DIR)
        
    state = load_state()
    # Sincronizar estado inicial com biblioteca_avatares.json para aplicar correções retroativas
    save_state(state)
    client = genai.Client(api_key=API_KEY)
    
    # Escanear pasta downloaded_raw localmente de forma recursiva
    if not os.path.exists(DOWNLOADED_RAW_DIR):
        log(f"Erro crítico: A pasta local '{DOWNLOADED_RAW_DIR}' não existe. Crie a pasta e coloque as imagens lá.")
        sys.exit(1)
        
    log(f"Escaneando arquivos em: {DOWNLOADED_RAW_DIR}")
    local_files = []
    for root, dirs, files in os.walk(DOWNLOADED_RAW_DIR):
        for f in files:
            mime = get_mime_type(f)
            if mime:
                full_path = os.path.join(root, f)
                rel_path = os.path.relpath(full_path, DOWNLOADED_RAW_DIR)
                # Normalizar barras para o dicionário do state
                key_path = rel_path.replace("\\", "/")
                local_files.append((key_path, full_path))
                
    log(f"Total de imagens/vídeos encontrados localmente: {len(local_files)}")
    
    # Processar arquivos
    processed_count = 0
    total_to_process = len(local_files)
    
    for idx, (key_path, full_path) in enumerate(local_files):
        filename = os.path.basename(full_path)
        
        # Verificar se já está organizado
        if key_path in state["organized"]:
            org_path = state["organized"][key_path].get("local_organized_path", "")
            if org_path and os.path.exists(org_path):
                # Já processado e o arquivo de destino existe
                continue
        
        log(f"[{idx+1}/{total_to_process}] Classificando e movendo: {key_path}")
        
        # Classificar com Gemini com loop de validação e autocorreção (até 3 tentativas)
        max_attempts = 3
        meta = None
        for attempt in range(max_attempts):
            meta = classify_avatar(client, full_path)
            
            # Validação de integridade do retorno
            is_valid = True
            reasons = []
            
            if meta["gender"] == "Nao identificado" and meta["prompt_description"] == "Failed to generate prompt description.":
                is_valid = False
                reasons.append("Falha geral na classificação (Gemini indisponível ou erro de resposta)")
            else:
                if not meta.get("avatar_name"):
                    is_valid = False
                    reasons.append("Nome do avatar ausente")
                if not meta.get("video_prompt"):
                    is_valid = False
                    reasons.append("Prompt de vídeo ausente")
                if not meta.get("prompt_description"):
                    is_valid = False
                    reasons.append("Prompt de imagem ausente")
            
            if is_valid:
                break
            else:
                log(f"  AVISO DE VALIDAÇÃO: Dados inválidos ou ausentes na tentativa {attempt+1}/{max_attempts} para {filename}. Motivo(s): {', '.join(reasons)}")
                if attempt < max_attempts - 1:
                    log("  Aguardando 10 segundos antes de tentar classificar novamente...")
                    time.sleep(10)
                    
        gender = meta["gender"]
        age_group = meta["age_group"]
        style = meta["style"]
        niches = meta["niches"]
        prompt_description = meta["prompt_description"]
        original_gemini_name = meta["avatar_name"]
        
        # Se mesmo após 3 tentativas a classificação falhar totalmente, pulamos
        if gender == "Nao identificado" and prompt_description == "Failed to generate prompt description.":
            log(f"  Pulando gravação de {key_path} pois a classificação falhou consecutivamente após {max_attempts} tentativas.")
            continue
            
        # Determinar nome único baseado no gênero e na sugestão do Gemini
        avatar_name = ""
        if original_gemini_name:
            # Limpa o nome sugerido pelo Gemini (remove números, pontuações, asteriscos)
            proposed_name = re.sub(r'[^a-zA-ZáéíóúâêôãõçÁÉÍÓÚÂÊÔÃÕÇ\s-]', '', original_gemini_name).strip()
            # Valida tamanho e se já não foi usado (case-insensitive)
            used_names = get_used_names(state)
            if len(proposed_name) >= 2 and proposed_name.lower() not in used_names:
                avatar_name = proposed_name
                log(f"  Nome sugerido pelo Gemini aceito (único e etnia combinando): '{avatar_name}'")
                
        if not avatar_name:
            if gender in ["Masculino", "Feminino"]:
                avatar_name = get_unique_name(gender, state)
                log(f"  Nome gerado pelo Gemini: '{original_gemini_name}' -> Nome único atribuído (da lista padrão): '{avatar_name}'")
            else:
                avatar_name = original_gemini_name if original_gemini_name else "Avatar"
            
        # Gerar a fala estruturada com concordância de gênero correta e o nome correto
        dialogue_pt_br = generate_dialogue(avatar_name, gender, niches)
        
        # Ajustar o prompt de vídeo com a nova fala e o nome correto
        video_prompt = meta["video_prompt"]
        if video_prompt:
            # Substituir o bloco de diálogo em português no prompt de vídeo
            lines = video_prompt.split("\n")
            replaced_dialogue = False
            for i, line in enumerate(lines):
                if line.strip().startswith("Dialogue in Brazilian Portuguese:"):
                    lines[i] = f'Dialogue in Brazilian Portuguese: "{dialogue_pt_br}"'
                    replaced_dialogue = True
                    break
            if replaced_dialogue:
                video_prompt = "\n".join(lines)
                
            # Substituir quaisquer ocorrências do nome antigo pelo novo no prompt
            if original_gemini_name and original_gemini_name != avatar_name:
                video_prompt = video_prompt.replace(original_gemini_name, avatar_name)
        else:
            video_prompt = ""
            
        # Incrementar número do avatar
        state["last_number"] += 1
        avatar_number = state["last_number"]
        avatar_id = f"avatar_{avatar_number:03d}"
        
        # Pasta de destino
        target_dir = os.path.join(AVATARES_DIR, gender, age_group, style.replace("/", "-"))
        os.makedirs(target_dir, exist_ok=True)
        
        # Manter extensão original
        ext = os.path.splitext(filename)[1]
        new_filename = f"{avatar_id}{ext}"
        dest_path = os.path.join(target_dir, new_filename)
        
        # REGRA DE SEGURANÇA FÍSICA NO DISCO: Prevenir sobrescrita caso o arquivo já exista fisicamente
        while os.path.exists(dest_path):
            log(f"  AVISO DE SEGURANÇA: O arquivo {dest_path} já existe no disco físico. Incrementando ID para buscar vaga livre...")
            state["last_number"] += 1
            avatar_number = state["last_number"]
            avatar_id = f"avatar_{avatar_number:03d}"
            new_filename = f"{avatar_id}{ext}"
            dest_path = os.path.join(target_dir, new_filename)
            
        # Mover o arquivo da pasta temporária/raw para a definitiva
        try:
            shutil.move(full_path, dest_path)

            log(f"  Movido com sucesso: {key_path} -> {dest_path}")
            log(f"  Avatar ID: {avatar_id} | Nome: {avatar_name}")
            log(f"  Gênero: {gender} | Idade: {age_group} | Estilo: {style}")
            log(f"  Nichos identificados: {niches}")
            log(f"  Prompt gerado: {prompt_description[:70]}...")
            
            # Registrar no estado
            state["organized"][key_path] = {
                "avatar_id": avatar_id,
                "gender": gender,
                "age_group": age_group,
                "style": style,
                "niches": niches,
                "prompt_description": prompt_description,
                "avatar_name": avatar_name,
                "video_prompt": video_prompt,
                "dialogue_pt_br": dialogue_pt_br,
                "local_organized_path": dest_path
            }
            save_state(state)
            processed_count += 1
        except Exception as move_err:
            log(f"  Erro ao mover/salvar estado para {filename}: {move_err}")
            state["last_number"] -= 1 # Reverter se falhar
            
        # Cooldown da API maior para evitar limites (6.0 segundos para evitar rate limits sucessivos)
        log("Aguardando cooldown de 6.0 segundos para evitar rate limit...")
        time.sleep(6.0)
        
    log(f"Processamento concluído. {processed_count} novos avatares organizados nesta rodada.")
    log(f"Total acumulado na biblioteca: {len(state['organized'])} avatares.")

if __name__ == "__main__":
    main()
