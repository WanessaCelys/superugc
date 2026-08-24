import os
import json
import shutil

WORKSPACE = r"F:\app\SUPERUGC"
STATE_FILE = os.path.join(WORKSPACE, "data", "state.json")
BACKUP_FILE = os.path.join(WORKSPACE, "data", "state.json.bak")

def sanitize():
    if not os.path.exists(STATE_FILE):
        print(f"Erro: Arquivo {STATE_FILE} não existe.")
        return

    # Fazer backup do arquivo original
    print(f"Criando backup em: {BACKUP_FILE}")
    shutil.copy2(STATE_FILE, BACKUP_FILE)

    with open(STATE_FILE, "r", encoding="utf-8") as f:
        state = json.load(f)

    original_organized = state.get("organized", {})
    sanitized_organized = {}

    print(f"Total de itens originais no estado 'organized': {len(original_organized)}")

    for key, info in original_organized.items():
        # Limpar o caminho removendo '../' e '..\\' no início
        clean_key = key
        if clean_key.startswith("../"):
            clean_key = clean_key[3:]
        elif clean_key.startswith("..\\"):
            clean_key = clean_key[3:]
        
        # Normalizar barras para usar sempre barra comum '/'
        clean_key = clean_key.replace("\\", "/")

        if clean_key not in sanitized_organized:
            sanitized_organized[clean_key] = info
        else:
            # Conflito de chaves: merge ou substituição por registro completo
            existing_info = sanitized_organized[clean_key]
            
            # Decidir qual registro manter (o que for mais completo)
            existing_score = sum(1 for k, v in existing_info.items() if v and v != "")
            current_score = sum(1 for k, v in info.items() if v and v != "")
            
            # Se o registro atual for mais completo que o existente, substituímos
            if current_score > existing_score:
                sanitized_organized[clean_key] = info
                print(f"Substituindo duplicata de '{clean_key}' pela versão mais completa.")
            else:
                print(f"Mantendo versão existente de '{clean_key}' por ser mais completa.")

    state["organized"] = sanitized_organized
    print(f"Total de itens após sanitização: {len(sanitized_organized)}")

    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)

    print("Sanitização concluída com sucesso! Atualizando biblioteca_avatares.json...")
    
    # Sincroniza a biblioteca consolidada biblioteca_avatares.json
    try:
        from organize_avatars import update_library_file
        update_library_file(state)
        print("biblioteca_avatares.json atualizada com sucesso.")
    except Exception as e:
        print(f"Aviso: Não foi possível importar/rodar update_library_file diretamente: {e}")
        # Implementação alternativa local da sincronização de biblioteca_avatares.json
        library = []
        for file_key, info in state["organized"].items():
            abs_path = info.get("local_organized_path")
            if not abs_path:
                continue
            # Calcular caminho relativo ao workspace para uso no frontend
            rel_path = os.path.relpath(abs_path, WORKSPACE)
            rel_path = rel_path.replace("\\", "/") # Normalizar barras para web
            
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
            
        library_file = os.path.join(WORKSPACE, "data", "biblioteca_avatares.json")
        with open(library_file, "w", encoding="utf-8") as f:
            json.dump(library, f, indent=2, ensure_ascii=False)
        print("biblioteca_avatares.json atualizada localmente.")

if __name__ == "__main__":
    sanitize()
