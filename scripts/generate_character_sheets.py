import os
import sys
import json
import random

WORKSPACE = r"F:\app\SUPERUGC"
STATE_FILE = os.path.join(WORKSPACE, "data", "state.json")
BIBLIOTECA_FILE = os.path.join(WORKSPACE, "data", "biblioteca_avatares.json")
WEB_AVATARS_FILE = os.path.join(WORKSPACE, "web", "src", "avatarsData.json")

def estimate_physical_stats(avatar):
    gender = avatar.get("genero", "Feminino")
    age_group = avatar.get("faixa_etaria", "Jovem")
    
    if age_group == "Jovem":
        age = random.randint(22, 32)
    elif age_group == "Meia idade":
        age = random.randint(38, 52)
    else: # Senior
        age = random.randint(58, 68)

    if gender == "Masculino":
        height_m = round(random.uniform(1.74, 1.87), 2)
        weight_kg = int(height_m * height_m * random.uniform(22.5, 26.0))
        gender_word = "man"
    elif gender == "Dupla":
        height_m = 1.68
        weight_kg = 60
        gender_word = "character"
    else: # Feminino
        height_m = round(random.uniform(1.58, 1.72), 2)
        weight_kg = int(height_m * height_m * random.uniform(20.0, 23.5))
        gender_word = "woman"

    return {
        "age": age,
        "height": f"{height_m:.2f}m",
        "weight": f"{weight_kg}kg",
        "gender_word": gender_word
    }

def build_character_sheet_prompt(avatar, stats):
    name = avatar.get("nome_avatar", "CHARACTER").upper()
    gender_word = stats.get("gender_word", "woman")
    age = stats.get("age", 27)
    height = stats.get("height", "1.65m")
    weight = stats.get("weight", "59kg")
    image_ref = avatar.get("caminho_relativo", "")

    prompt = (
        f"[IMAGE_REFERENCE: {image_ref}] A highly detailed character turnaround model sheet of the exact same {gender_word} "
        f"in the reference image, maintaining 100% facial consistency, exact same face, same bone structure, same eyes, and natural features. "
        f"Vertical 3:4 layout with clean multi-panel composition on a solid seamless bright white studio background.\n\n"
        f"Top section: clean minimalist text centered above displaying: \"{name}\" with subtitle \"Age: {age} years old | Height: {height} | Weight: {weight}\".\n\n"
        f"The model sheet contains:\n"
        f"1. Top row: 4 distinct close-up portraits showing the entire head, crown, and complete hair fully visible with generous headroom margin above the hair, showing authentic micro-expressions with crisp dental detail and clear eyes (neutral, friendly smile, talking, soft candid expression), no cropping of forehead, hair or chin.\n"
        f"2. Bottom row: 4 distinct full-length head-to-toe full body views in exact 360 turnaround sequence: "
        f"Panel 1 is Front view facing camera. Panel 2 is Left profile view with body and head strictly turned 90 degrees facing towards the left side of the frame. "
        f"Panel 3 is Right profile view with body and head strictly turned 90 degrees facing towards the opposite right side of the frame. Panel 4 is Back view facing completely away from camera. "
        f"Both arms resting naturally at sides with empty open hands. Strictly NO microphones, NO smartphones, NO held props or objects in hands in any panel. "
        f"Entire body fully visible from head all the way down to the feet and shoes touching the ground, footwear clearly visible with solid floor contact, nothing cropped or cut off at the bottom, maintaining identical body proportions, posture, and same outfit throughout.\n\n"
        f"Ultra-realistic photographic quality, 2K ultra-high resolution, extreme sharp focus, natural skin texture, visible pores, soft expression lines, no excessive shine, no CGI, no 3D render look, authentic natural studio lighting, 3:4 aspect ratio."
    )
    return prompt

def generate_all_sheet_prompts():
    with open(STATE_FILE, "r", encoding="utf-8") as f:
        state = json.load(f)

    updated_count = 0
    for k, v in state.get("organized", {}).items():
        if isinstance(v, dict):
            stats = v.get("physical_stats") or estimate_physical_stats(v)
            v["physical_stats"] = stats
            v["character_sheet_prompt"] = build_character_sheet_prompt(v, stats)
            updated_count += 1

    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)

    # Sync biblioteca and web
    with open(BIBLIOTECA_FILE, "r", encoding="utf-8") as f:
        bib = json.load(f)

    for item in bib:
        av_id = item["id"]
        for k, v in state.get("organized", {}).items():
            if isinstance(v, dict) and v.get("avatar_id") == av_id:
                item["character_sheet_prompt"] = v.get("character_sheet_prompt", "")
                item["physical_stats"] = v.get("physical_stats", {})
                break
        if "character_sheet_prompt" not in item or not item["character_sheet_prompt"]:
            stats = item.get("physical_stats") or estimate_physical_stats(item)
            item["physical_stats"] = stats
            item["character_sheet_prompt"] = build_character_sheet_prompt(item, stats)

    with open(BIBLIOTECA_FILE, "w", encoding="utf-8") as f:
        json.dump(bib, f, indent=2, ensure_ascii=False)

    with open(WEB_AVATARS_FILE, "w", encoding="utf-8") as f:
        json.dump(bib, f, indent=2, ensure_ascii=False)

    print(f"Atualizados prompts de ficha de personagem para {len(bib)} avatares com as novas regras!")

if __name__ == "__main__":
    generate_all_sheet_prompts()
