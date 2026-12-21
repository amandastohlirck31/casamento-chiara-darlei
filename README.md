# Memórias para sempre — Chiara & Darlei

Projeto estático em HTML, CSS e JavaScript, com câmera do celular, filtro gráfico em tempo real, upload de fotos e galeria compartilhada via Supabase.

## 1. Abrir no Visual Studio Code

1. Extraia o ZIP.
2. Abra a pasta `chiara-darlei-site` no VS Code.
3. Instale a extensão **Live Server** (Ritwick Dey).
4. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.

A câmera funciona em `localhost` ou em um site HTTPS. Abrir o arquivo com duplo clique (`file://`) pode bloquear a câmera.

## 2. Criar e conectar o Supabase

1. Acesse https://supabase.com e crie um projeto.
2. Abra **SQL Editor** no painel do projeto.
3. Abra `supabase-schema.sql`, copie todo o conteúdo e execute no SQL Editor.
4. Entre em **Project Settings > API** (ou API Keys).
5. Copie o **Project URL** e a chave **anon / publishable**.
6. Abra `app.js` e substitua:
   - `COLE_AQUI_A_URL_DO_SEU_PROJETO`
   - `COLE_AQUI_SUA_CHAVE_ANON_PUBLICA`
7. Salve e atualize o site.

Não coloque a chave `service_role` no JavaScript. A chave anon/public é destinada ao navegador; as políticas RLS do SQL limitam as operações permitidas.

## 3. O que já funciona

- Abrir a câmera frontal do dispositivo.
- Pré-visualização da câmera com escolha entre foto original e arte personalizada do casamento.
- Filtro gráfico de casamento com moldura aberta, folhas delicadas, data no topo e nomes dos noivos na parte inferior; aparece em tempo real.
- Capturar uma foto e compor o filtro na imagem.
- Escolher uma imagem da galeria do dispositivo e optar pela foto original ou pela arte do casamento.
- Baixar a foto final.
- Compartilhar usando o menu nativo do dispositivo, quando suportado.
- Enviar foto e legenda opcional para o Supabase Storage e banco de dados.
- Carregar a galeria compartilhada.

## 4. Personalizar a data

O modelo está preenchido com `09 • 01 • 2027` como data inicial de demonstração. Para alterar, procure `09 • 01 • 2027` em `index.html` e `app.js`.

## 5. Publicar no GitHub Pages

1. Crie um repositório no GitHub.
2. Envie os arquivos desta pasta para a raiz do repositório.
3. Vá em **Settings > Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**.
5. Selecione `main` e `/ (root)` e salve.
6. Aguarde o endereço HTTPS ser publicado.

O GitHub Pages hospeda os arquivos; as fotos ficam no Supabase.

## 6. Importante antes de divulgar o QR Code

- Faça um teste com dois celulares diferentes.
- Confirme que upload e galeria estão funcionando.
- Como o envio é público/anônimo, qualquer pessoa com o link poderá enviar imagens. A política SQL não permite que visitantes apaguem fotos.
- Para moderação, exclusão e administração segura, é recomendável criar uma área privada para os noivos ou usar autenticação.
- Revise o aviso de privacidade e informe aos convidados que as fotos enviadas ficam visíveis a quem acessar o álbum.
- O filtro é uma sobreposição gráfica criada no site; não é um efeito publicado dentro do Instagram. A foto final pode ser salva e compartilhada nos Stories.

## Estrutura

- `index.html` — conteúdo e estrutura
- `style.css` — visual responsivo
- `app.js` — câmera, filtros, exportação e Supabase
- `supabase-schema.sql` — bucket, tabela e políticas de acesso

## Ajustes visuais (dezembro de 2026)
- A prévia e a exportação das fotos usam formato vertical 9:16, adequado para Stories/Reels.
- O selo “FILTRO DO CASAMENTO” foi removido; a arte mantém data, nomes e ornamentos dourados.
- O álbum compartilhado ainda exige configurar a URL e a chave anon/public do Supabase e executar `supabase-schema.sql` no SQL Editor do projeto.
