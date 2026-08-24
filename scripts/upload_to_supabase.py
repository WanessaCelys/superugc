import os
import json
import time
import mimetypes
from dotenv import load_dotenv
from supabase import create_client

BASE_DIR = r"F:\app\SUPERUGC"
LIBRARY_FILE = os.path.join(BASE_DIR, "data", "biblioteca_avatares.json")
LOG_FILE = os.path.join(BASE_DIR, "logs", "upload_supabase.log")

def log(message):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    formatted = f"[{timestamp}] {message}"
    print(formatted)
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(formatted + "\n")
    except:
        pass

def get_mime_type(file_path):
    mime, _ = mimetypes.guess_type(file_path)
    if mime:
        return mime
    ext = os.path.splitext(file_path.lower())[1]
    if ext == '.png':
        return 'image/png'
    elif ext in ['.jpg', '.jpeg', '.jfif']:
        return 'image/jpeg'
    elif ext == '.mp4':
        return 'video/mp4'
    return 'application/octet-stream'

def main():
    log("Iniciando processo de upload para o Supabase...")
    load_dotenv(os.path.join(BASE_DIR, ".env"))
    
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_KEY")
    if not url or not key:
        log("Erro: SUPABASE_URL ou SUPABASE_SERVICE_KEY não configurados no arquivo .env!")
        return
        
    supabase = create_client(url, key)
    bucket = supabase.storage.from_("avatars-media")
    
    if not os.path.exists(LIBRARY_FILE):
        log(f"Erro: Arquivo {LIBRARY_FILE} não encontrado!")
        return
        
    with open(LIBRARY_FILE, "r", encoding="utf-8") as f:
        library = json.load(f)
        
    log(f"Total de {len(library)} avatares encontrados na biblioteca local.")
    
    success_count = 0
    failed_count = 0
    
    for idx, item in enumerate(library):
        avatar_id = item.get("id")
        nome = item.get("nome_avatar")
        caminho_relativo = item.get("caminho_relativo")
        
        log(f"[{idx+1}/{len(library)}] Processando {avatar_id} ({nome})...")
        
        # 1. Verificar imagem local
        local_img_path = os.path.join(BASE_DIR, caminho_relativo.replace("/", "\\"))
        if not os.path.exists(local_img_path):
            log(f"  [ERRO] Imagem local não encontrada: {local_img_path}")
            failed_count += 1
            continue
            
        ext_img = os.path.splitext(local_img_path.lower())[1]
        storage_img_path = f"images/{avatar_id}{ext_img}"
        
        # 2. Upload da imagem se não existir
        try:
            if not bucket.exists(storage_img_path):
                log(f"  Fazendo upload da imagem para {storage_img_path}...")
                bucket.upload(path=storage_img_path, file=local_img_path)
                log("  Imagem enviada com sucesso.")
            else:
                log(f"  Imagem já existe no Storage: {storage_img_path}. Pulando upload.")
        except Exception as e:
            log(f"  [ERRO] Falha no upload da imagem: {e}")
            failed_count += 1
            continue
            
        # 3. Verificar vídeo local (mesmo diretório da imagem, mesma base de nome, extensão .mp4)
        local_dir = os.path.dirname(local_img_path)
        local_vid_path = os.path.join(local_dir, f"{avatar_id}.mp4")
        
        storage_vid_path = None
        if os.path.exists(local_vid_path):
            storage_vid_path = f"videos/{avatar_id}.mp4"
            try:
                if not bucket.exists(storage_vid_path):
                    log(f"  Fazendo upload do vídeo de demonstração para {storage_vid_path}...")
                    bucket.upload(path=storage_vid_path, file=local_vid_path)
                    log("  Vídeo enviado com sucesso.")
                else:
                    log(f"  Vídeo já existe no Storage: {storage_vid_path}. Pulando upload.")
            except Exception as e:
                log(f"  [ERRO] Falha no upload do vídeo: {e}")
                # Vídeo falhar não impede a criação do avatar, mas registramos o erro
                storage_vid_path = None
        else:
            log("  Nenhum vídeo de demonstração local encontrado para este avatar.")
            
        # 4. Inserir/Atualizar no Banco de Dados (Upsert)
        db_data = {
            "avatar_id": avatar_id,
            "avatar_name": nome,
            "gender": item.get("genero"),
            "age_group": item.get("faixa_etaria"),
            "style": item.get("estilo"),
            "niches": item.get("nichos", []),
            "prompt_description": item.get("prompt_descritivo"),
            "video_prompt": item.get("prompt_video"),
            "dialogue_pt_br": item.get("fala_video"),
            "media_path": storage_img_path,
            "video_demo_path": storage_vid_path,
            "is_free": False, # Todos como pago por padrão
            "has_detailed_sheet": False
        }
        
        try:
            supabase.table("avatars").upsert(db_data, on_conflict="avatar_id").execute()
            log("  Registro inserido/atualizado no Supabase Database com sucesso.")
            success_count += 1
        except Exception as e:
            log(f"  [ERRO] Falha ao persistir no banco de dados: {e}")
            failed_count += 1
            
        # Pequena folga entre requisições
        time.sleep(0.2)
        
    log(f"Processo de upload concluído! Sucessos: {success_count} | Falhas: {failed_count}")

if __name__ == "__main__":
    main()
