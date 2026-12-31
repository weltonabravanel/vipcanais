# BrasilPlay IPTV — Plataforma Oficial em React

Site profissional e moderno de **canais ao vivo (IPTV)** construído em **React + Vite + Tailwind CSS + HLS.js**, com suporte universal a qualquer fonte de vídeo e gerenciamento completo de canais pelo usuário.

## ✨ Funcionalidades
- **Player Universal Inteligente**: reproduz automaticamente:
  - Streams **HLS (`.m3u8`)** com recuperação de erro via `hls.js`
  - Vídeos diretos **MP4 / WebM / OGG**
  - **YouTube**, **Vimeo**, **Twitch** e links **Embed/Iframe**
- **Canais Abertos Pré-configurados**
- **Adicionar Canais pelo Usuário**:
  - Adicione 1 canal por vez (com nome, URL, categoria, qualidade e logo)
  - Ou **importe listas completas `.m3u` / `.m3u8`** (upload de arquivo ou colar texto)
- **Persistência Local (`localStorage`)**: seus canais personalizados e favoritos ficam salvos automaticamente no navegador.
- **Design Dark Mode Glassmorphism** responsivo para celular, tablet e desktop.

## 🚀 Como rodar no seu computador
1. Extraia o arquivo `.zip`.
2. Abra a pasta do projeto no terminal.
3. Instale as dependências:
   ```bash
   npm install
   ```
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
5. Para gerar a versão final para hospedagem:
   ```bash
   npm run build
   ```
