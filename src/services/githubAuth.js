// src/services/githubAuth.js
// Configure com os dados do seu repositório "banco de dados" no GitHub
const GITHUB_CONFIG = {
  owner: 'weltonabravanel', // seu usuário do GitHub
  repo: 'brasilplay-db',    // nome do repositório criado
  path: 'users.json',       // arquivo JSON no repositório
  branch: 'main',
  token: import.meta.env.VITE_GITHUB_DB_TOKEN || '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'
};

const API_URL = `https://api.github.com/repos/${GITHUB_CONFIG.owner}/${GITHUB_CONFIG.repo}/contents/${GITHUB_CONFIG.path}`;

// Gera hash SHA-256 da senha no navegador
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(String(password));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Decodifica/Codifica Base64 preservando acentos (UTF-8)
function decodeBase64(str) {
  return decodeURIComponent(escape(atob(str.replace(/\n/g, ''))));
}

function encodeBase64(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

async function fetchUsersFile() {
  const res = await fetch(`${API_URL}?ref=${GITHUB_CONFIG.branch}&t=${Date.now()}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_CONFIG.token}`,
      Accept: 'application/vnd.github+json'
    }
  });

  if (!res.ok) {
    throw new Error('Não foi possível conectar ao banco de dados no GitHub. Verifique o token e o repositório.');
  }

  const data = await res.json();
  const content = decodeBase64(data.content);
  const users = JSON.parse(content || '[]');
  return { users: Array.isArray(users) ? users : [], sha: data.sha };
}

async function saveUsersFile(users, sha, message) {
  const res = await fetch(API_URL, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${GITHUB_CONFIG.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message,
      content: encodeBase64(JSON.stringify(users, null, 2)),
      sha,
      branch: GITHUB_CONFIG.branch
    })
  });

  if (!res.ok) {
    throw new Error('Erro ao gravar cadastro no GitHub.');
  }
}

export async function registerUser({ name, email, password }) {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanName = String(name).trim();

  if (!cleanName || !cleanEmail || !password) {
    throw new Error('Preencha todos os campos.');
  }
  if (password.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }

  const { users, sha } = await fetchUsersFile();
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('Este e-mail já está cadastrado.');
  }

  const passwordHash = await hashPassword(password);
  const newUser = {
    id: `usr_${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  await saveUsersFile([...users, newUser], sha, `Novo cadastro: ${cleanEmail}`);

  return { id: newUser.id, name: newUser.name, email: newUser.email };
}

export async function loginUser({ email, password }) {
  const cleanEmail = String(email).trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Informe e-mail e senha.');
  }

  const { users } = await fetchUsersFile();
  const user = users.find((u) => u.email === cleanEmail);

  if (!user) {
    throw new Error('E-mail não encontrado.');
  }

  const passwordHash = await hashPassword(password);
  if (user.passwordHash !== passwordHash) {
    throw new Error('Senha incorreta.');
  }

  return { id: user.id, name: user.name, email: user.email };
}
