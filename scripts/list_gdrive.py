import gdown
import os
from collections import Counter

url = "https://drive.google.com/drive/folders/1uh7ZUCG-iq3N80oPOsEuws0QpFbBUdf_?usp=sharing"
output_dir = "downloaded_raw_temp"

try:
    print("Obtendo informações das pastas no Google Drive (isso pode levar um minutinho)...")
    # skip_download=True faz com que apenas a estrutura seja mapeada, sem baixar nada
    files = gdown.download_folder(url, output=output_dir, skip_download=True, quiet=True)
    print(f"Total de arquivos encontrados no Drive: {len(files)}\n")
    
    # Contar ocorrências por pasta
    folders = []
    for f in files:
        # Extrair a pasta pai do caminho do arquivo
        parts = f.path.split(os.sep)
        if len(parts) > 1:
            folders.append(parts[0])
        else:
            folders.append("Raiz (sem pasta)")
            
    counts = Counter(folders)
    print("Estrutura de pastas encontrada no Google Drive:")
    for folder, count in counts.items():
        print(f" - Pasta: '{folder}' -> {count} arquivos")
        
    print("\nAmostra de arquivos por pasta:")
    # Separar arquivos de exemplo por pasta
    samples = {}
    for f in files:
        parts = f.path.split(os.sep)
        folder = parts[0] if len(parts) > 1 else "Raiz (sem pasta)"
        filename = parts[-1]
        if folder not in samples:
            samples[folder] = []
        if len(samples[folder]) < 5:
            samples[folder].append((f.id, filename))
            
    for folder, file_list in samples.items():
        print(f"\nExemplos de '{folder}':")
        for fid, fname in file_list:
            print(f"  ID: {fid} | Nome: {fname}")
            
except Exception as e:
    print("Erro ao analisar estrutura do Drive:", e)


