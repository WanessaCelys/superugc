import os
import json
import re
from organize_avatars import load_state, save_state, get_unique_name, generate_dialogue

def sanitize():
    state = load_state()
    organized = state.get("organized", {})
    
    modified_count = 0
    
    # Faz uma cópia das chaves para poder alterar o dicionário com segurança
    for key in list(organized.keys()):
        info = organized[key]
        name = info.get("avatar_name", "")
        # Verifica se o nome contém dígitos numéricos
        if re.search(r'\d', name):
            old_name = name
            gender = info.get("gender")
            
            # Limpa temporariamente no estado para que a nova busca não considere este nome como 'usado'
            info["avatar_name"] = ""
            
            # Gera novo nome único e natural sem números
            new_name = get_unique_name(gender, state)
            info["avatar_name"] = new_name
            
            # Regenera o diálogo oficial
            niches = info.get("niches", [])
            new_dialogue = generate_dialogue(new_name, gender, niches)
            old_dialogue = info.get("dialogue_pt_br", "")
            info["dialogue_pt_br"] = new_dialogue
            
            # Corrige o diálogo dentro do prompt do vídeo
            video_prompt = info.get("video_prompt", "")
            if old_dialogue and old_dialogue in video_prompt:
                video_prompt = video_prompt.replace(old_dialogue, new_dialogue)
            else:
                # Fallback caso haja divergência menor de espaçamento
                lines = video_prompt.split('\n')
                for i, line in enumerate(lines):
                    if "Dialogue in Brazilian Portuguese:" in line:
                        lines[i] = f'       - Bloco 7 (Fala): "Dialogue in Brazilian Portuguese: "{new_dialogue}""'
                video_prompt = '\n'.join(lines)
                
            info["video_prompt"] = video_prompt
            print(f"Corrigido: ID {info.get('avatar_id')} | {old_name} -> {new_name}")
            modified_count += 1
            
    if modified_count > 0:
        save_state(state)
        print(f"Sucesso! {modified_count} avatares higienizados e biblioteca re-sincronizada.")
    else:
        print("Nenhum avatar com sufixo numérico no nome foi encontrado.")

if __name__ == "__main__":
    sanitize()
