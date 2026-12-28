import React, { useState } from 'react';
import {
  Tv,
  Users,
  Heart,
  KeyRound,
  LogOut,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  Download,
  Play,
  ShieldCheck,
  LayoutDashboard,
  FileJson,
  Info
} from 'lucide-react';

export default function AdminDashboard({
  currentUser,
  users,
  allChannels,
  customChannels,
  favoritesCount,
  onEnterPortal,
  onOpenAddChannel,
  onAddUser,
  onDeleteUser,
  onExportUsersJson,
  onLogout
}) {
  const [activeTab, setActiveTab] = useState('overview'); // overview | users | channels
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  // Novo usuário
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [formMsg, setFormMsg] = useState('');
  const [formError, setFormError] = useState('');

  const togglePassword = (id) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (text, id) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCreateUser = (e) => {
    e.preventDefault();
    setFormError('');
    setFormMsg('');

    const cleanName = newName.trim();
    const cleanUser = newUsername.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setFormError('Informe um nome válido.');
      return;
    }
    if (!cleanUser || cleanUser.length < 3) {
      setFormError('O usuário deve ter pelo menos 3 caracteres.');
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      setFormError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }
    if (users.some((u) => u.username === cleanUser)) {
      setFormError('Este usuário já existe.');
      return;
    }

    onAddUser({
      id: `user-${Date.now()}`,
      name: cleanName,
      username: cleanUser,
      password: newPassword,
      role: 'user',
      createdAt: new Date().toISOString()
    });

    setNewName('');
    setNewUsername('');
    setNewPassword('');
    setFormMsg('Usuário salvo! Baixe o users.json atualizado para levar ao projeto e acessar de outro computador.');
  };

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col">
      {/* Topbar Admin */}
      <header className="sticky top-0 z-40 h-16 bg-[#0B0F17]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20">
              <LayoutDashboard className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-base font-black text-white leading-none">
                Brasil<span className="text-brand-green">Play</span> Admin
              </h1>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Painel Administrativo • Logado como <span className="text-white font-semibold">@{currentUser.username}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEnterPortal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-xs hover:brightness-110 transition shadow-md shadow-brand-green/20"
            >
              <Play className="w-4 h-4 fill-black" />
              Abrir Portal de TV
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-xs font-bold text-slate-300 hover:text-red-400 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Aviso importante sobre sincronização entre computadores */}
        <div className="p-4 rounded-xl bg-brand-yellow/10 border border-brand-yellow/30 flex items-start gap-3">
          <Info className="w-5 h-5 text-brand-yellow shrink-0 mt-0.5" />
          <div className="text-xs text-slate-200 leading-relaxed">
            <p className="font-bold text-brand-yellow mb-0.5">
              Como acessar seus cadastros em outro computador com a mesma senha:
            </p>
            <p>
              Os usuários iniciais ficam salvos no arquivo <code className="px-1.5 py-0.5 rounded bg-black/50 text-brand-green font-mono">src/data/users.json</code> dentro do projeto.
              Sempre que cadastrar alguém novo, clique em <strong>&ldquo;Baixar users.json&rdquo;</strong> e substitua o arquivo na pasta <code className="px-1.5 py-0.5 rounded bg-black/50 text-slate-300 font-mono">src/data/</code> antes de subir para o GitHub Pages ou levar o projeto para outro PC.
            </p>
          </div>
        </div>

        {/* Cards de Métricas */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#0D131F] border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Canais Totais</span>
              <Tv className="w-4 h-4 text-brand-green" />
            </div>
            <p className="text-2xl font-black text-white">{allChannels.length}</p>
            <p className="text-[11px] text-slate-500 mt-1">{customChannels.length} personalizados</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0D131F] border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Contas Salvas</span>
              <Users className="w-4 h-4 text-brand-yellow" />
            </div>
            <p className="text-2xl font-black text-white">{users.length}</p>
            <p className="text-[11px] text-slate-500 mt-1">Sincronizáveis via JSON</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0D131F] border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Favoritos</span>
              <Heart className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-2xl font-black text-white">{favoritesCount}</p>
            <p className="text-[11px] text-slate-500 mt-1">Marcados neste navegador</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0D131F] border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400">Status do Sistema</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-lg font-black text-emerald-400 mt-1">Online</p>
            <p className="text-[11px] text-slate-500 mt-1">Painel pronto para uso</p>
          </div>
        </div>

        {/* Navegação de Abas */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            Visão Geral
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold transition whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            Gerenciar Usuários & Senhas ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('channels')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold transition whitespace-nowrap ${
              activeTab === 'channels'
                ? 'bg-brand-green text-black'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            Canais ({allChannels.length})
          </button>
        </div>

        {/* Conteúdo da Aba Visão Geral */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#0D131F] border border-white/10 space-y-3">
              <h2 className="text-sm font-extrabold text-white">Ações Rápidas</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onEnterPortal}
                  className="p-3 rounded-xl bg-brand-green/15 hover:bg-brand-green/25 border border-brand-green/30 text-left transition"
                >
                  <Play className="w-5 h-5 text-brand-green mb-1.5" />
                  <p className="text-xs font-bold text-white">Assistir Canais</p>
                  <p className="text-[11px] text-slate-400">Ir para o player ao vivo</p>
                </button>
                <button
                  type="button"
                  onClick={onOpenAddChannel}
                  className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition"
                >
                  <Plus className="w-5 h-5 text-brand-yellow mb-1.5" />
                  <p className="text-xs font-bold text-white">Adicionar Canal</p>
                  <p className="text-[11px] text-slate-400">Novo link .m3u8 ou YouTube</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition"
                >
                  <Users className="w-5 h-5 text-sky-400 mb-1.5" />
                  <p className="text-xs font-bold text-white">Cadastrar Usuário</p>
                  <p className="text-[11px] text-slate-400">Gerar nova senha de acesso</p>
                </button>
                <button
                  type="button"
                  onClick={onExportUsersJson}
                  className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition"
                >
                  <FileJson className="w-5 h-5 text-emerald-400 mb-1.5" />
                  <p className="text-xs font-bold text-white">Baixar users.json</p>
                  <p className="text-[11px] text-slate-400">Salvar contas no projeto</p>
                </button>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#0D131F] border border-white/10 space-y-3">
              <h2 className="text-sm font-extrabold text-white">Acesso Padrão Salvo no Projeto</h2>
              <div className="p-3.5 rounded-xl bg-[#090D14] border border-white/10 text-xs space-y-1.5">
                <p><span className="text-slate-400">Usuário:</span> <strong className="text-brand-green font-mono">admin</strong></p>
                <p><span className="text-slate-400">Senha:</span> <strong className="text-brand-yellow font-mono">1234</strong></p>
                <p className="text-[11px] text-slate-500 pt-1">
                  Esse usuário está gravado em <code className="text-slate-300">src/data/users.json</code> e funcionará em qualquer computador.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Conteúdo da Aba Usuários */}
        {activeTab === 'users' && (
          <div className="space-y-5">
            <form onSubmit={handleCreateUser} className="p-5 rounded-2xl bg-[#0D131F] border border-white/10 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-white">Cadastrar Nova Conta</h2>
                <button
                  type="button"
                  onClick={onExportUsersJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-yellow/15 hover:bg-brand-yellow/25 border border-brand-yellow/40 text-brand-yellow text-xs font-bold transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Baixar users.json para o projeto
                </button>
              </div>

              {formError && <p className="text-xs text-red-400 font-semibold">{formError}</p>}
              {formMsg && <p className="text-xs text-emerald-400 font-semibold">{formMsg}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder="Nome completo"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white focus:outline-none focus:border-brand-green"
                />
                <input
                  type="text"
                  placeholder="Usuário"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white focus:outline-none focus:border-brand-green"
                />
                <input
                  type="text"
                  placeholder="Senha"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white focus:outline-none focus:border-brand-green"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-green text-black text-xs font-extrabold hover:brightness-110 transition"
                >
                  + Salvar Usuário
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {users.map((u) => {
                const isVisible = Boolean(visiblePasswords[u.id]);
                return (
                  <div
                    key={u.id}
                    className="p-4 rounded-xl bg-[#0D131F] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{u.name}</p>
                      <p className="text-xs text-slate-400">
                        Usuário: <span className="text-brand-green font-semibold">@{u.username}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-lg bg-black border border-white/10 font-mono text-xs text-brand-yellow min-w-[100px] text-center">
                        {isVisible ? u.password : '••••••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() => togglePassword(u.id)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
                        title="Mostrar/ocultar senha"
                      >
                        {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(u.password, u.id)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
                        title="Copiar senha"
                      >
                        {copiedId === u.id ? <Check className="w-3.5 h-3.5 text-brand-green" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteUser(u.id)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-slate-300 hover:text-red-400"
                        title="Excluir usuário"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Conteúdo da Aba Canais */}
        {activeTab === 'channels' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenAddChannel}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-green text-black text-xs font-extrabold hover:brightness-110"
              >
                <Plus className="w-4 h-4" />
                Adicionar Canal
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allChannels.map((ch) => (
                <div key={ch.id} className="p-3.5 rounded-xl bg-[#0D131F] border border-white/10 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{ch.name}</p>
                    <p className="text-xs text-slate-400 truncate">{ch.category} • {ch.quality || 'HD'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onEnterPortal}
                    className="p-2 rounded-lg bg-brand-green/15 text-brand-green hover:bg-brand-green hover:text-black transition"
                    title="Abrir no portal"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
