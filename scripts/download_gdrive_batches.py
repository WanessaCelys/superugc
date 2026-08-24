import os
import json
import time
import sys
import hashlib
import shutil
import gdown

# Configurações do Workspace
WORKSPACE = r"F:\app\SUPERUGC"
STATE_FILE = os.path.join(WORKSPACE, "state.json")
MANIFEST_FILE = os.path.join(WORKSPACE, "drive_files_manifest.json")
DOWNLOADED_RAW_DIR = os.path.join(WORKSPACE, "downloaded_raw")

DRIVE_URL = "https://drive.google.com/drive/folders/1uh7ZUCG-iq3N80oPOsEuws0QpFbBUdf_?usp=sharing"

def log(message):
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{timestamp}] {message}")
    sys.stdout.flush()

def load_state():
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                state = json.load(f)
                if "organized" not in state:
                    state["organized"] = {}
                if "last_number" not in state:
                    state["last_number"] = 0
                return state
        except Exception as e:
            log(f"Erro ao ler state.json: {e}")
    return {"organized": {}, "last_number": 0}

def save_state(state):
    try:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2, ensure_ascii=False)
        # Sincroniza biblioteca_avatares.json
        update_library_file(state)
    except Exception as e:
        log(f"Erro ao salvar state.json: {e}")

def update_library_file(state):
    library = []
    for file_key, info in state["organized"].items():
        # Ignorar duplicatas físicas de aparecer na biblioteca final, pois são as mesmas imagens
        if info.get("status") == "duplicata":
            continue
            
        abs_path = info.get("local_organized_path")
        if not abs_path:
            continue
        rel_path = os.path.relpath(abs_path, WORKSPACE).replace("\\", "/")
        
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
            "fala_video": info.get("dialogue_pt_br", "")
        })
    
    try:
        library.sort(key=lambda x: int(x["id"].split("_")[1]) if "_" in x["id"] else 99999)
    except:
        pass
        
    library_file = os.path.join(WORKSPACE, "biblioteca_avatares.json")
    try:
        with open(library_file, "w", encoding="utf-8") as f:
            json.dump(library, f, indent=2, ensure_ascii=False)
    except Exception as e:
        log(f"Erro ao salvar biblioteca_avatares.json: {e}")

def calculate_md5(file_path):
    hash_md5 = hashlib.md5()
    try:
        with open(file_path, "rb") as f:
            for chunk in iter(lambda: f.read(4096), b""):
                hash_md5.update(chunk)
        return hash_md5.hexdigest()
    except Exception as e:
        return None

def build_existing_md5_map(state):
    md5_map = {} # md5 -> avatar_id
    organized = state.get("organized", {})
    updated = False
    
    log("Verificando/Calculando MD5 dos avatares existentes na biblioteca...")
    for key, item in organized.items():
        if item.get("status") == "duplicata":
            # Guardar MD5s de duplicatas conhecidas também para não rebaixar
            cached_md5 = item.get("md5_hash")
            if cached_md5:
                md5_map[cached_md5] = item.get("avatar_id")
            continue
            
        cached_md5 = item.get("md5_hash")
        local_path = item.get("local_organized_path")
        
        if cached_md5:
            md5_map[cached_md5] = item.get("avatar_id")
            continue
            
        if local_path and os.path.exists(local_path):
            file_md5 = calculate_md5(local_path)
            if file_md5:
                item["md5_hash"] = file_md5
                md5_map[file_md5] = item.get("avatar_id")
                updated = True
                
    if updated:
        save_state(state)
        log("Hashes MD5 cacheados com sucesso no state.json.")
    else:
        log("Todos os hashes MD5 já estavam carregados.")
        
    return md5_map

def get_drive_manifest(force_update=False):
    if os.path.exists(MANIFEST_FILE) and not force_update:
        try:
            with open(MANIFEST_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            log(f"Erro ao ler manifesto local: {e}. Reobtendo do Drive...")
            
    log("Obtendo manifesto completo de arquivos do Google Drive (isso pode levar um minuto)...")
    temp_dir = os.path.join(WORKSPACE, "temp_manifest_dir")
    
    if os.path.exists(temp_dir):
        try:
            shutil.rmtree(temp_dir)
        except:
            pass
            
    os.makedirs(temp_dir, exist_ok=True)
    
    try:
        files = gdown.download_folder(DRIVE_URL, output=temp_dir, skip_download=True, quiet=True)
        manifest = []
        
        temp_dir_abs = os.path.abspath(temp_dir).lower().replace("\\", "/")
        
        for f in files:
            f_path_abs = os.path.abspath(f.path).lower().replace("\\", "/")
            
            # Normalizar caminhos sem gerar ".."
            if f_path_abs.startswith(temp_dir_abs):
                rel_path = f.path[len(temp_dir):].replace("\\", "/").strip().lstrip("/")
            else:
                # Fallback se a string startswith falhar no Windows por alguma discrepância de PATH
                parts = f.path.replace("\\", "/").split("/")
                found = False
                for marker in ["avatar homens", "avatar mulheres"]:
                    if marker in parts:
                        idx = parts.index(marker)
                        rel_path = "/".join(parts[idx:])
                        found = True
                        break
                if not found:
                    rel_path = parts[-1]
            
            manifest.append({
                "id": f.id,
                "path": rel_path
            })
            
        try:
            shutil.rmtree(temp_dir)
        except:
            pass
            
        with open(MANIFEST_FILE, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2, ensure_ascii=False)
            
        log(f"Manifesto de {len(manifest)} arquivos do Drive salvo com sucesso em: {MANIFEST_FILE}")
        return manifest
    except Exception as e:
        log(f"Erro ao obter manifesto do Google Drive: {e}")
        # Limpar em caso de erro
        try:
            shutil.rmtree(temp_dir)
        except:
            pass
        return []

def get_target_key_path(drive_rel_path):
    drive_rel_path = drive_rel_path.replace("\\", "/").strip().lstrip("/")
    parts = drive_rel_path.split("/")
    if len(parts) > 1:
        return drive_rel_path
    else:
        # Salva na pasta raiz_drive localmente se for arquivo solto no Drive
        return f"raiz_drive/{drive_rel_path}"

def main():
    # 1. Carregar estado e manifesto
    state = load_state()
    manifest = get_drive_manifest()
    
    if not manifest:
        log("Não foi possível obter a lista do Google Drive. Abortando.")
        sys.exit(1)
        
    # 2. Carregar mapa de MD5 das imagens existentes para detecção de duplicadas
    existing_md5_map = build_existing_md5_map(state)
    
    # 3. Filtrar arquivos pendentes
    pending_files = []
    organized_keys = state.get("organized", {})
    
    for f in manifest:
        drive_path = f["path"]
        key_path = get_target_key_path(drive_path)
        
        if key_path not in organized_keys:
            pending_files.append({
                "id": f["id"],
                "drive_path": drive_path,
                "key_path": key_path
            })
            
    log(f"Resumo do Sincronismo do Drive:")
    log(f" - Total de arquivos no GDrive: {len(manifest)}")
    log(f" - Já processados / no banco local: {len(organized_keys)}")
    log(f" - Pendentes para download / processamento: {len(pending_files)}")
    
    # Contabilizar pendentes
    cat_pending = {"avatar mulheres": 0, "avatar homens": 0, "raiz_drive (soltos)": 0}
    for f in pending_files:
        kp = f["key_path"]
        if kp.startswith("avatar mulheres/"):
            cat_pending["avatar mulheres"] += 1
        elif kp.startswith("avatar homens/"):
            cat_pending["avatar homens"] += 1
        else:
            cat_pending["raiz_drive (soltos)"] += 1
            
    log("Categorias pendentes:")
    log(f" - Pasta 'avatar mulheres': {cat_pending['avatar mulheres']} arquivos")
    log(f" - Imagens soltas na 'raiz_drive' (maioria mulheres): {cat_pending['raiz_drive (soltos)']} arquivos")
    log(f" - Pasta 'avatar homens' (já processados): {cat_pending['avatar homens']} arquivos")
    
    if not pending_files:
        log("Todos os avatares já foram baixados, verificados e organizados localmente!")
        sys.exit(0)
        
    # 4. Selecionar o próximo lote prioritário (priorizar mulheres da pasta e depois mulheres soltas na raiz)
    target_category = "avatar mulheres"
    selected_files = [f for f in pending_files if f["key_path"].startswith("avatar mulheres/")]
    
    if not selected_files:
        log("Nenhum arquivo pendente na pasta 'avatar mulheres'. Selecionando da Raiz (soltos)...")
        selected_files = [f for f in pending_files if f["key_path"].startswith("raiz_drive/")]
        target_category = "raiz_drive (soltos - maioria mulheres)"
        
    if not selected_files:
        log("Restaram apenas arquivos pendentes da pasta 'avatar homens'...")
        selected_files = pending_files
        target_category = "avatar homens"
        
    # Limitar o lote de download a 20 arquivos por vez
    lote_size = 20
    lote_to_download = selected_files[:lote_size]
    
    log(f"\nIniciando download do Lote de {len(lote_to_download)} arquivos (Categoria: {target_category})...")
    
    downloaded_count = 0
    duplicates_found = 0
    
    for idx, f in enumerate(lote_to_download):
        file_id = f["id"]
        key_path = f["key_path"]
        
        # Caminho absoluto físico local onde salvaremos
        local_dest_path = os.path.join(DOWNLOADED_RAW_DIR, key_path.replace("/", os.sep))
        os.makedirs(os.path.dirname(local_dest_path), exist_ok=True)
        
        log(f"[{idx+1}/{len(lote_to_download)}] Puxando {key_path}...")
        
        try:
            # Baixar
            gdown.download(id=file_id, output=local_dest_path, quiet=True)
            
            if os.path.exists(local_dest_path) and os.path.getsize(local_dest_path) > 0:
                # Calcular MD5 físico
                downloaded_md5 = calculate_md5(local_dest_path)
                
                # Checar se é uma duplicata física
                if downloaded_md5 in existing_md5_map:
                    original_avatar = existing_md5_map[downloaded_md5]
                    log(f"  [DUPLICADA DETECTADA] Arquivo {key_path} é visualmente idêntico ao avatar '{original_avatar}'.")
                    log("  Apagando arquivo físico local e registrando duplicidade no estado...")
                    
                    try:
                        os.remove(local_dest_path)
                    except Exception as rm_err:
                        log(f"  Erro ao apagar arquivo duplicado: {rm_err}")
                        
                    # Registrar no estado como duplicata para nunca mais baixar nem processar
                    state["organized"][key_path] = {
                        "avatar_id": original_avatar,
                        "status": "duplicata",
                        "original_avatar_id": original_avatar,
                        "md5_hash": downloaded_md5,
                        "local_organized_path": ""
                    }
                    save_state(state)
                    duplicates_found += 1
                else:
                    # Imagem nova, aceita no lote!
                    log(f"  Sucesso! Imagem nova salva (MD5: {downloaded_md5})")
                    existing_md5_map[downloaded_md5] = f"novo_lote_{key_path}" # evitar duplicados dentro do próprio lote
                    downloaded_count += 1
            else:
                log(f"  Falha: O download gerou um arquivo vazio.")
        except Exception as dl_err:
            log(f"  Erro no download de {key_path}: {dl_err}")
            
        time.sleep(1.5) # Cooldown de segurança
        
    log(f"\nResumo da Operação:")
    log(f" - Novas imagens salvas localmente: {downloaded_count}")
    log(f" - Imagens duplicadas detectadas e descartadas: {duplicates_found}")
    log(f"Imagens prontas para processamento em 'downloaded_raw'. Já pode rodar 'organize_avatars.py'!")

if __name__ == "__main__":
    main()
