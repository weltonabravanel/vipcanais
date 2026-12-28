# BrasilPlay IPTV — Login Global & Banco de Dados (Firebase)

Este pacote contém os arquivos prontos para adicionar login, cadastro e sincronização em nuvem ao seu site BrasilPlay IPTV.

## Conteúdo do pacote
- `src/firebase.js` — Conexão com Firebase Authentication e Cloud Firestore.
- `src/components/AuthScreen.jsx` — Tela de Login e Cadastro no visual do site.
- `src/App.jsx` — Seu `App.jsx` já integrado com autenticação, sincronização automática e botão de Sair.
- `firestore.rules` — Regras de segurança para proteger os dados de cada usuário.

## Como instalar no seu projeto
1. Copie a pasta `src/` deste pacote para dentro da raiz do seu projeto (substituindo `src/App.jsx`).
2. No terminal do seu projeto, instale o Firebase:
   ```bash
   npm install firebase
   ```
3. Acesse [console.firebase.google.com](https://console.firebase.google.com/) e crie um projeto gratuito.
4. Ative:
   - **Authentication** → Método de login: **E-mail/senha**.
   - **Cloud Firestore** → Criar banco de dados.
5. Em **Firestore Database → Regras**, cole o conteúdo de `firestore.rules` e publique.
6. Em **Configurações do projeto → Seus apps (Web)**, copie suas credenciais e cole em `src/firebase.js`.
7. Execute o projeto normalmente (`npm run dev` ou `npm run build`).
