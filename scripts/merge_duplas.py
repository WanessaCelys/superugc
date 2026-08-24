import json
import os

WORKSPACE = r"F:\app\SUPERUGC"
STATE_FILE = os.path.join(WORKSPACE, "data", "state.json")
BACKUP_LIB_FILE = os.path.join(WORKSPACE, "data", "backups", "biblioteca_avatares_20260521_074004.json")

def merge():
    if not os.path.exists(STATE_FILE):
        print(f"Erro: Arquivo {STATE_FILE} não existe.")
        return
    if not os.path.exists(BACKUP_LIB_FILE):
        print(f"Erro: Backup {BACKUP_LIB_FILE} não existe.")
        return

    with open(STATE_FILE, "r", encoding="utf-8") as f:
        state = json.load(f)

    with open(BACKUP_LIB_FILE, "r", encoding="utf-8") as f:
        backup_lib = json.load(f)

    # Coleta atualizações de duplas e entrevistas do backup
    dupla_updates = {}
    for item in backup_lib:
        if item.get("genero") == "Dupla" or item.get("estilo") == "Entrevista":
            dupla_updates[item["id"]] = item

    print(f"Encontrados {len(dupla_updates)} avatares com 'Dupla' ou 'Entrevista' no backup.")

    organized = state.get("organized", {})
    updated_count = 0
    
    for key, info in organized.items():
        avatar_id = info.get("avatar_id")
        if avatar_id in dupla_updates:
            up = dupla_updates[avatar_id]
            info["avatar_name"] = up["nome_avatar"]
            info["gender"] = up["genero"]
            info["style"] = up["estilo"]
            info["niches"] = up["nichos"]
            info["prompt_description"] = up["prompt_descritivo"]
            info["video_prompt"] = up["prompt_video"]
            info["dialogue_pt_br"] = up["fala_video"]
            print(f"Atualizado state.json para {avatar_id} -> {up['nome_avatar']} ({up['genero']} | {up['estilo']})")
            updated_count += 1

    if updated_count > 0:
        state["organized"] = organized
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2, ensure_ascii=False)
        print(f"Concluído! {updated_count} avatares sincronizados.")
    else:
        print("Nenhuma correspondência encontrada para atualizar.")

if __name__ == "__main__":
    merge()
