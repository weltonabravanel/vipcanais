# BrasilPlay IPTV — Plataforma Oficial em React (v3 Permanente)

Site profissional e moderno de **canais ao vivo (IPTV)** construído em **React + Vite + Tailwind CSS + HLS.js**. Nesta versão **v3**, todos os canais enviados ou importados são **adaptados e fixados permanentemente** dentro da grade do site — sem opção de exclusão ou reset.

## ✨ O que foi corrigido na Versão 3
- **Canais permanentes**: botões de remover/excluir e restaurar padrão foram removidos. Todo canal enviado fica fixo no site.
- **Mesclagem sem duplicatas (`mergePermanentChannels`)**: ao importar listas `.m3u`, `.m3u8` ou `.json`, os novos canais são sempre somados aos existentes.
- **Adaptação de canais**: o botão **Adaptar** permite atualizar nome, URL, logo, categoria, qualidade e descrição mantendo o canal salvo para sempre.
- **Exportação**: baixe a grade completa em **JSON** ou **M3U** a qualquer momento.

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
