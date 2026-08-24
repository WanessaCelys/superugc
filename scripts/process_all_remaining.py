import os
import subprocess
import sys
import time
import shutil

RAW_DIR = "downloaded_raw"
FAILED_DIR = "downloaded_failed"

def run_step(cmd):
    print(f"\n[Coordenador] Executando script: {cmd}")
    # Roda o script python filho mostrando o log em tempo real no terminal do usuário
    res = subprocess.run([sys.executable] + cmd.split(), capture_output=False)
    return res.returncode

def main():
    print("=================================================================")
    print("  INICIANDO COORDENADOR AUTOMÁTICO DE AVATARES EM SEGUNDO PLANO  ")
    print("=================================================================")
    os.makedirs(FAILED_DIR, exist_ok=True)
    
    lote_num = 1
    while True:
        print(f"\n>>> INICIANDO LOTE AUTOMÁTICO #{lote_num} <<<")
        
        # 1. Rodar o download do lote com até 3 tentativas (para contornar instabilidade de cota temporária do Drive)
        max_dl_attempts = 3
        files_before = []
        for dl_attempt in range(max_dl_attempts):
            ret_dl = run_step("download_gdrive_batches.py")
            
            # Verificar recursivamente se novos arquivos foram baixados e estão na pasta raw
            files_before = []
            if os.path.exists(RAW_DIR):
                for root, dirs, files in os.walk(RAW_DIR):
                    for f in files:
                        files_before.append(os.path.join(root, f))
            
            if len(files_before) > 0:
                break
                
            print(f"[Coordenador] Nenhum arquivo baixado na tentativa {dl_attempt+1}/{max_dl_attempts}. Pode ser limite temporário de cota do Drive. Aguardando 60 segundos...")
            time.sleep(60)
        
        if len(files_before) == 0:
            print("\n[Coordenador] Nenhuma imagem pendente no Drive ou downloads concluídos após retentativas. Finalizando loop!")
            break
            
        print(f"[Coordenador] {len(files_before)} arquivos prontos para classificação.")
        
        # 2. Rodar a classificação e organização
        ret_org = run_step("organize_avatars.py")
        
        # Verificar recursivamente se algum arquivo travou na pasta raw (classificação falhou consecutivamente)
        files_after = []
        if os.path.exists(RAW_DIR):
            for root, dirs, files in os.walk(RAW_DIR):
                for f in files:
                    files_after.append(os.path.join(root, f))
        
        # Se os mesmos arquivos continuarem lá, movemos para a pasta de falhas para não travar o loop do robô
        if len(files_after) > 0:
            print(f"\n[Coordenador] AVISO: {len(files_after)} arquivos falharam na classificação. Movendo para '{FAILED_DIR}'...")
            for full_src in files_after:
                rel_path = os.path.relpath(full_src, RAW_DIR)
                dest_failed = os.path.join(FAILED_DIR, rel_path)
                os.makedirs(os.path.dirname(dest_failed), exist_ok=True)
                try:
                    shutil.move(full_src, dest_failed)
                    print(f"  Movido falho: {rel_path}")
                except Exception as e:
                    print(f"  Erro ao mover arquivo falho {rel_path}: {e}")
                    
        print(f"\n[Coordenador] Lote #{lote_num} processado. Aguardando 15 segundos para descanso de conexão...")
        time.sleep(15)
        lote_num += 1

    print("\n=================================================================")
    print("  PROCESSO CONCLUÍDO! TODOS OS AVATARES DO DRIVE FORAM ORGANIZADOS ")
    print("=================================================================")

if __name__ == "__main__":
    main()
