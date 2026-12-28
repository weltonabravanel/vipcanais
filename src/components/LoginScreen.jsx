// src/components/LoginScreen.jsx
import React, { useState } from 'react';
import { Tv, Mail, Lock, User, Loader2, ShieldCheck, ArrowRight } from 'lucide-react';
import { loginUser, registerUser } from '../services/githubAuth';

export default function LoginScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const user = await registerUser({ name, email, password });
        setSuccessMsg('Cadastro salvo no GitHub! Entrando...');
        setTimeout(() => onAuthSuccess(user), 600);
      } else {
        const user = await loginUser({ email, password });
        onAuthSuccess(user);
      }
    } catch (err) {
      setError(err.message || 'Ocorreu um erro. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Brilho de fundo */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-green/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-yellow/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md rounded-2xl bg-[#0D131F]/90 backdrop-blur-xl border border-white/10 shadow-2xl p-6 sm:p-8 relative z-10">
        {/* Logo */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20 mb-3">
            <Tv className="w-8 h-8 text-black stroke-[2.5]" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-white">
              Brasil<span className="text-brand-green">Play</span>
            </h1>
            <span className="text-[10px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded bg-red-600 text-white">
              IPTV
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'login'
              ? 'Entre com sua conta para acessar os canais ao vivo'
              : 'Crie sua conta — sincronizada na nuvem via GitHub'}
          </p>
        </div>

        {/* Alternador Login / Cadastro */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[#070A10] border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-brand-green text-black shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'register'
                ? 'bg-brand-green text-black shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Criar Conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                Nome Completo
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
              E-mail
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
              Senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : 'Sua senha'}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#070A10] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-400">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-400">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-60 shadow-lg shadow-brand-green/20"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === 'login' ? 'Verificando...' : 'Salvando no GitHub...'}</span>
              </>
            ) : (
              <>
                <span>{mode === 'login' ? 'Entrar no BrasilPlay' : 'Cadastrar e Acessar'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-brand-green" />
          <span>Acesso sincronizado de qualquer computador</span>
        </div>
      </div>
    </div>
  );
}
