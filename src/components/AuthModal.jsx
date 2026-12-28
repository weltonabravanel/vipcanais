import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  User,
  Mail,
  UserPlus,
  LogIn,
  Database,
  ShieldCheck,
  Eye,
  EyeOff,
  Trash2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { loginUser, registerUser, listUsers, deleteUser } from '../utils/authDb';

export default function AuthModal({ isOpen, onClose, currentUser, onAuthSuccess }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'users'
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [usersList, setUsersList] = useState([]);
  const [dbMode, setDbMode] = useState('local');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSuccess('');
    loadUsers();
  }, [isOpen, tab]);

  const loadUsers = async () => {
    const { users, mode } = await listUsers();
    setUsersList(users);
    setDbMode(mode);
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (tab === 'login') {
        const { user, mode } = await loginUser({ username, password });
        setDbMode(mode);
        setSuccess(`Bem-vindo, ${user.name}!`);
        onAuthSuccess?.(user);
        setTimeout(() => {
          onClose();
        }, 500);
      } else if (tab === 'register') {
        const { user, mode } = await registerUser({ username, name, email, password });
        setDbMode(mode);
        setSuccess(
          mode === 'server'
            ? 'Usuário salvo em database/users.db.json!'
            : 'Usuário salvo no banco local do projeto!'
        );
        onAuthSuccess?.(user);
        setUsername('');
        setName('');
        setEmail('');
        setPassword('');
        await loadUsers();
      }
    } catch (err) {
      setError(err.message || 'Ocorreu um erro.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveUser = async (id) => {
    await deleteUser(id);
    await loadUsers();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-[#0D131F] border border-white/10 shadow-2xl overflow-hidden">
        {/* Topo */}
        <div className="px-5 py-4 bg-[#090D14] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-green/15 border border-brand-green/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-brand-green" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">Acesso & Banco de Usuários</h2>
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Database className="w-3 h-3 text-brand-yellow" />
                {dbMode === 'server'
                  ? 'Conectado a database/users.db.json'
                  : 'Banco local (users.db.json + SHA-256)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="grid grid-cols-3 border-b border-white/10 bg-[#0A0F18] text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              tab === 'login'
                ? 'border-brand-green text-brand-green bg-brand-green/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> Entrar
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              tab === 'register'
                ? 'border-brand-green text-brand-green bg-brand-green/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> Cadastrar
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              tab === 'users'
                ? 'border-brand-green text-brand-green bg-brand-green/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Database className="w-3.5 h-3.5" /> Banco ({usersList.length})
          </button>
        </div>

        {/* Conteúdo */}
        <div className="p-5">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 rounded-lg bg-brand-green/15 border border-brand-green/40 text-brand-green text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {tab !== 'users' ? (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Usuário
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ex: admin"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green"
                  />
                </div>
              </div>

              {tab === 'register' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      E-mail (opcional)
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="voce@exemplo.com"
                        className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={tab === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'Mínimo 6 caracteres' : 'Digite sua senha'}
                    className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-sm hover:brightness-110 transition disabled:opacity-60"
              >
                {loading
                  ? 'Processando...'
                  : tab === 'login'
                  ? 'Entrar no BrasilPlay'
                  : 'Cadastrar no Banco de Dados'}
              </button>

              {tab === 'login' && (
                <p className="text-[11px] text-center text-slate-500 pt-1">
                  Conta padrão no banco: <strong className="text-slate-300">admin</strong> /{' '}
                  <strong className="text-slate-300">admin123</strong>
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {usersList.map((u) => (
                <div
                  key={u.id}
                  className="p-3 rounded-xl bg-[#070A10] border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-extrabold text-white truncate">{u.name || u.username}</p>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-brand-green/15 text-brand-green font-bold uppercase">
                        {u.role || 'user'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      @{u.username} {u.email ? `• ${u.email}` : ''}
                    </p>
                  </div>
                  {u.username !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleRemoveUser(u.id)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-red-600/80 text-slate-400 hover:text-white transition"
                      title="Remover usuário"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {usersList.length === 0 && (
                <p className="text-center text-xs text-slate-500 py-6">Nenhum usuário cadastrado.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
