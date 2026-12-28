import seedDb from '../../database/users.db.json';

const STORAGE_KEY_USERS = 'brasilplay_users_db_v1';
const STORAGE_KEY_SESSION = 'brasilplay_active_session_v1';

async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(String(message));
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readLocalDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) {
      const initial = Array.isArray(seedDb?.users) ? seedDb.users : [];
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return Array.isArray(seedDb?.users) ? seedDb.users : [];
  }
}

function writeLocalDb(users) {
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(user) {
  if (!user) {
    localStorage.removeItem(STORAGE_KEY_SESSION);
    return;
  }
  localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY_SESSION);
}

export async function listUsers() {
  try {
    const res = await fetch('/api/users');
    if (res.ok) {
      const data = await res.json();
      return { users: data.users || [], mode: 'server' };
    }
  } catch {
    // Fallback para banco local no navegador
  }
  const users = readLocalDb().map(sanitizeUser);
  return { users, mode: 'local' };
}

export async function registerUser({ username, name, email, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser || !password) {
    throw new Error('Usuário e senha são obrigatórios.');
  }
  if (String(password).length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }

  // Tenta salvar primeiro no banco de dados JSON do projeto via servidor Node
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUser, name, email, password })
    });
    if (res.ok) {
      const data = await res.json();
      saveSession(data.user);
      return { user: data.user, mode: 'server' };
    }
    const errData = await res.json().catch(() => ({}));
    if (res.status === 400 || res.status === 409) {
      throw new Error(errData.error || 'Erro ao cadastrar usuário.');
    }
  } catch (err) {
    if (err?.message && (err.message.includes('cadastrado') || err.message.includes('obrigatórios'))) {
      throw err;
    }
  }

  // Fallback local (se o usuário rodar apenas o front-end com Vite)
  const users = readLocalDb();
  if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
    throw new Error('Este nome de usuário já está cadastrado.');
  }

  const passwordHash = await sha256(password);
  const newUser = {
    id: `usr_${Date.now()}`,
    username: cleanUser,
    name: String(name || cleanUser).trim(),
    email: String(email || '').trim().toLowerCase(),
    passwordHash,
    role: 'user',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeLocalDb(users);

  const safeUser = sanitizeUser(newUser);
  saveSession(safeUser);
  return { user: safeUser, mode: 'local' };
}

export async function loginUser({ username, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser || !password) {
    throw new Error('Informe usuário e senha.');
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUser, password })
    });
    if (res.ok) {
      const data = await res.json();
      saveSession(data.user);
      return { user: data.user, mode: 'server' };
    }
    const errData = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 400) {
      throw new Error(errData.error || 'Usuário ou senha incorretos.');
    }
  } catch (err) {
    if (err?.message && err.message.includes('incorretos')) {
      throw err;
    }
  }

  const users = readLocalDb();
  const user = users.find((u) => u.username.toLowerCase() === cleanUser);
  const passwordHash = await sha256(password);

  if (!user || user.passwordHash !== passwordHash) {
    throw new Error('Usuário ou senha incorretos.');
  }

  const safeUser = sanitizeUser(user);
  saveSession(safeUser);
  return { user: safeUser, mode: 'local' };
}

export async function deleteUser(id) {
  try {
    const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
    if (res.ok) return true;
  } catch {
    // Fallback local
  }
  const users = readLocalDb().filter((u) => u.id !== id || u.username === 'admin');
  writeLocalDb(users);
  return true;
}
