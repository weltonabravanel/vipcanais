import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../database/users.db.json');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      _meta: {
        description: 'Banco de dados local de usuários e senhas do BrasilPlay IPTV.',
        hashAlgorithm: 'SHA-256',
        updatedAt: new Date().toISOString()
      },
      users: []
    };
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDb(data) {
  data._meta = {
    ...(data._meta || {}),
    hashAlgorithm: 'SHA-256',
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

// Listar usuários (sem expor o hash da senha)
app.get('/api/users', (req, res) => {
  const db = readDb();
  res.json({ users: db.users.map(sanitizeUser) });
});

// Cadastrar novo usuário
app.post('/api/auth/register', (req, res) => {
  const { username, name, email, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
  }

  const db = readDb();
  const normalizedUsername = String(username).trim().toLowerCase();
  const exists = db.users.some((u) => u.username.toLowerCase() === normalizedUsername);

  if (exists) {
    return res.status(409).json({ error: 'Este nome de usuário já está cadastrado.' });
  }

  const newUser = {
    id: `usr_${Date.now()}`,
    username: normalizedUsername,
    name: String(name || username).trim(),
    email: String(email || '').trim().toLowerCase(),
    passwordHash: hashPassword(password),
    role: 'user',
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  writeDb(db);

  res.status(201).json({
    message: 'Usuário cadastrado com sucesso no banco local!',
    user: sanitizeUser(newUser)
  });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Informe usuário e senha.' });
  }

  const db = readDb();
  const normalizedUsername = String(username).trim().toLowerCase();
  const user = db.users.find((u) => u.username.toLowerCase() === normalizedUsername);

  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
  }

  res.json({
    message: 'Login realizado com sucesso!',
    user: sanitizeUser(user)
  });
});

// Excluir usuário
app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const index = db.users.findIndex((u) => u.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Usuário não encontrado.' });
  }
  if (db.users[index].username === 'admin') {
    return res.status(403).json({ error: 'O usuário admin padrão não pode ser removido.' });
  }
  db.users.splice(index, 1);
  writeDb(db);
  res.json({ message: 'Usuário removido do banco de dados.' });
});

app.listen(PORT, () => {
  console.log(`✅ Servidor BrasilPlay DB rodando em http://localhost:${PORT}`);
  console.log(`📁 Banco de dados: ${DB_PATH}`);
});
