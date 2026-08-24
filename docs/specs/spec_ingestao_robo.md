# Feature Spec: Pipeline Administrativo de Ingestão e Upload do Robô

Esta especificação detalha o comportamento do script Python administrativo local (`organize_avatars.py`) para processar novas imagens locais, realizar a classificação inteligente e fazer o upload automático dos arquivos originais e metadados diretamente para o Supabase.

---

## 1. Bibliotecas e Dependências (Python)
* **`supabase==2.4.*`:** SDK oficial do Supabase para comunicação com banco e storage.
* **`python-dotenv==1.0.*`:** Carregador de segredos do arquivo `.env` local para evitar credenciais estáticas no código.

---

## 2. Processamento Local Simples e Upload de Mídias
Como o desfoque é aplicado dinamicamente pelo navegador através da URL de redimensionamento do Supabase, o robô administrativo local não necessita realizar nenhuma operação pesada de processamento de imagem (Pillow) ou vídeo (FFMPEG). Seu trabalho é puramente de catalogação e transferência:

1. **Imagem do Avatar:** A imagem original em alta resolução identificada localmente é enviada diretamente ao bucket privado `avatars-media` utilizando o SDK do Supabase.
2. **Vídeo de Demonstração (MP4):** Para os avatares selecionados (limite inicial de 50), o arquivo de vídeo original MP4 correspondente é carregado diretamente no mesmo bucket privado `avatars-media` (ex: `Feminino/Jovem/avatar_001_demo.mp4`).

---

## 3. Segurança de Acesso Local (.env)
O robô executa operações de escrita administrativa na nuvem e, por isso, necessita da chave de privilégios máximos (`service_role`). Esta chave **nunca** existirá no código exposto ao cliente. Ela será guardada em um arquivo local `.env` no computador do administrador:
```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=sua_chave_service_role_privada_aqui
```

---

## 4. O Fluxo de Publicação e Persistência

Ao rodar o script no terminal local:
1. **Varredura:** O script detecta arquivos novos na pasta local de downloads.
2. **Classificação (Gemini):** O robô consulta a API do Gemini para categorizar o avatar (Gênero, Idade, Estilo, Nichos) e gerar os prompts traduzidos em português e as instruções físicas em inglês.
3. **Upload Storage:**
   * Envia a imagem limpa para `avatars-media`.
   * Envia o vídeo MP4 limpo (se houver) para `avatars-media`.
4. **Inserção no Banco (PostgreSQL):**
   * Salva as informações na tabela `public.avatars` com os caminhos relativos de storage correspondentes e a flag `is_free = false` por padrão.

---

## 5. Ingestão de Poses Adicionais (Ficha Completa)
Para avatares marcados com poses adicionais, as imagens extras seguindo a nomenclatura `avatar_001_poseX.jpg` são carregadas diretamente no storage e catalogadas na tabela `avatar_poses` vinculadas ao `avatar_id` correspondente, seguindo a mesma estrutura de acesso seguro.
