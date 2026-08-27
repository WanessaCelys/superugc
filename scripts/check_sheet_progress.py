import os
import json

BIBLIOTECA_FILE = r"f:\app\SUPERUGC\data\biblioteca_avatares.json"

with open(BIBLIOTECA_FILE, "r", encoding="utf-8") as f:
    bib = json.load(f)

# Unique new avatars (avatar_291 to avatar_326)
novos_unicos = [
    a for a in bib 
    if a.get("id", "") >= "avatar_271" 
    and a.get("genero") != "Dupla" 
    and a.get("estilo") not in ["Dual Quest", "Entrevista"]
]

done = [a for a in novos_unicos if a.get("caminho_ficha")]
pending = [a for a in novos_unicos if not a.get("caminho_ficha")]

print(f"Total Novos Únicos: {len(novos_unicos)}")
print(f"Concluídos: {len(done)}")
for a in done:
    print(f"  [OK] {a['id']}: {a['nome_avatar']} -> {a['caminho_ficha']}")

print(f"\nPendentes: {len(pending)}")
for a in pending:
    print(f"  [PENDENTE] {a['id']}: {a['nome_avatar']} ({a['caminho_relativo']})")
