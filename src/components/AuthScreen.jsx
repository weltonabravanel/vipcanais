import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Tv, Mail, Lock, User, Eye, EyeOff, Loader2, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { auth, db } from '../firebase';

const getErrorMessage = (code) => {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente fazer login.';
    case 'auth/invalid-email':
      return 'O e-mail informado não é válido.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes.';
    case 'auth/operation-not-allowed':
      return 'Login por E-mail/Senha não está ativado no Firebase Console.';
    case 'auth/unauthorized-domain':
      return 'Este domínio não está autorizado no Firebase Auth (Domínios autorizados).';
    case 'auth/network-request-failed':
      return 'Falha de conexão com a internet. Verifique sua rede e tente novamente.';
    case 'auth/invalid-api-key':
      return 'Chave de API do Firebase inválida. Verifique src/firebase.js.';
    default:
      return 'Ocorreu um erro ao autenticar. Tente novamente.';
  }
};

export default function AuthScreen() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handlePasswordReset = async () => {
    setError('');
    setInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Digite seu e-mail acima para receber o link de redefinição de senha.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfo('E-mail de redefinição de senha enviado! Verifique sua caixa de entrada e spam.');
    } catch (err) {
      setError(getErrorMessage(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) {
          setError('Informe seu nome completo.');
          setLoading(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;

        await updateProfile(user, { displayName: name.trim() });

        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            customChannels: [],
            favorites: [],
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp()
          });
        } catch (dbErr) {
          console.warn('Usuário criado, mas houve erro ao salvar perfil no Firestore:', dbErr);
        }
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        try {
          await setDoc(
            doc(db, 'users', userCredential.user.uid),
            { lastLogin: serverTimestamp() },
            { merge: true }
          );
        } catch (dbErr) {
          console.warn('Login efetuado, mas houve erro ao atualizar lastLogin no Firestore:', dbErr);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex items-center justify-center p-4 font-sans selection:bg-brand-green selection:text-black">
      <div className="w-full max-w-md rounded-2xl bg-[#0D131F] border border-white/10 shadow-2xl shadow-black/60 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20 mb-3">
            <Tv className="w-6 h-6 text-black stroke-[2.5]" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Brasil<span className="text-brand-green">Play</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isRegister
              ? 'Crie sua conta para acessar seus canais de qualquer lugar'
              : 'Faça login para acessar o portal ao vivo'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#070A10] border border-white/10 mb-5">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError('');
              setInfo('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              !isRegister
                ? 'bg-brand-green text-black shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError('');
              setInfo('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              isRegister
                ? 'bg-brand-green text-black shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Criar Conta
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Nome completo
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#121826] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              E-mail
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#121826] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Senha
              </label>
              {!isRegister && (
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="text-[11px] font-semibold text-brand-green hover:underline"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#121826] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-sm hover:brightness-110 transition shadow-md shadow-brand-green/20 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isRegister ? 'Cadastrando...' : 'Entrando...'}
              </>
            ) : isRegister ? (
              'Criar minha conta'
            ) : (
              'Entrar no BrasilPlay'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-brand-green" />
          <span>Dados salvos na nuvem — acesse de qualquer dispositivo</span>
        </div>
      </div>
    </div>
  );
}
