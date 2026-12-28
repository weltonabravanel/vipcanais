import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useDeferredValue
} from 'react';
import {
  Tv,
  Search,
  Plus,
  Heart,
  Trash2,
  ShieldCheck,
  Globe,
  Play,
  Layers,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Share2,
  Check,
  Flame,
  Film,
  Newspaper,
  Trophy,
  Music,
  Baby,
  BookOpen,
  Star,
  FolderHeart,
  Menu,
  X,
  CornerDownLeft,
  User,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  LogIn,
  UserPlus,
  Loader2,
  AlertCircle
} from 'lucide-react';
import UniversalPlayer from './components/UniversalPlayer';
import AddChannelModal from './components/AddChannelModal';
import { DEFAULT_CHANNELS, CATEGORIES } from './data/defaultChannels';

const STORAGE_KEY_CUSTOM = 'brasilplay_custom_channels_v1';
const STORAGE_KEY_FAVS = 'brasilplay_favorite_ids_v1';
const STORAGE_KEY_USERS = 'brasilplay_users_v1';
const STORAGE_KEY_SESSION = 'brasilplay_session_v1';

// Normaliza texto: remove acentos, converte para minúsculas e limpa espaços extras
const normalizeText = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/.:"-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Extrai o caminho (pathname) e segmentos de uma URL/caminho para busca correspondente
const extractPathInfo = (rawUrl = '') => {
  const value = String(rawUrl || '').trim();
  if (!value) return { pathText: '', segments: [] };

  let pathPart = value;
  try {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value)) {
      const parsed = new URL(value);
      pathPart = `${parsed.hostname}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    pathPart = value;
  }

  const normalizedPath = pathPart
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const segments = normalizedPath
    .split(/[/?#=&._-]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return { pathText: normalizedPath, segments };
};

// Extrai frases exatas entre aspas e palavras/caminhos individuais da busca
const parseSearchQuery = (rawQuery) => {
  const raw = String(rawQuery || '').trim();
  if (!raw) {
    return { exactPhrases: [], terms: [], pathTerms: [], rawNormalized: '', cleanFullQuery: '' };
  }

  const exactPhrases = [];
  const withoutQuotes = raw.replace(/"([^"]+)"/g, (_, phrase) => {
    const clean = normalizeText(phrase);
    if (clean) exactPhrases.push(clean);
    return ' ';
  });

  const normalizedRemaining = normalizeText(withoutQuotes);
  const terms = normalizedRemaining
    ? normalizedRemaining
        .split(' ')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const pathTerms = terms.filter((t) => t.includes('/') || t.includes('.'));
  const rawNormalized = normalizeText(raw);
  const cleanFullQuery = [...exactPhrases, ...terms].join(' ').trim();

  return { exactPhrases, terms, pathTerms, rawNormalized, cleanFullQuery };
};

const readStorageArray = (key) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStorageArray = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Erro ao salvar ${key}:`, e);
  }
};

const readStorageObject = (key) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

// Mapeia ícones para as categorias no estilo portal
const getCategoryIcon = (category) => {
  const name = normalizeText(category);
  if (name.includes('todos')) return Tv;
  if (name.includes('meus')) return FolderHeart;
  if (name.includes('noticia') || name.includes('jornal')) return Newspaper;
  if (name.includes('esporte')) return Trophy;
  if (name.includes('filme') || name.includes('serie') || name.includes('cinema')) return Film;
  if (name.includes('musica') || name.includes('radio')) return Music;
  if (name.includes('infantil') || name.includes('desenho') || name.includes('kids')) return Baby;
  if (name.includes('educa') || name.includes('document')) return BookOpen;
  if (name.includes('variedade') || name.includes('entreten')) return Star;
  return Flame;
};

// Tela de Loading antes de liberar os canais
function LoadingScreen({ message = 'Carregando canais ao vivo...', subMessage = 'Preparando player universal' }) {
  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-green/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-yellow/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-xl shadow-brand-green/25 mb-5 animate-pulse">
          <Tv className="w-9 h-9 text-black stroke-[2.5]" />
        </div>

        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl font-black tracking-tight text-white">
            Brasil<span className="text-brand-green">Play</span>
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded bg-red-600 text-white">
            TV AO VIVO
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200 mt-3">
          <Loader2 className="w-4 h-4 text-brand-green animate-spin" />
          <span>{message}</span>
        </div>
        <p className="text-xs text-slate-400 mt-1">{subMessage}</p>

        <div className="w-56 h-1.5 bg-white/10 rounded-full overflow-hidden mt-6">
          <div className="h-full w-2/3 bg-gradient-to-r from-brand-green to-brand-yellow rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// Painel de Login e Cadastro antes de entrar no site
function AuthPanel({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanUsername = username.trim().toLowerCase();
    const cleanName = name.trim();
    const users = readStorageArray(STORAGE_KEY_USERS);

    if (!cleanUsername || cleanUsername.length < 3) {
      setError('O nome de usuário deve ter pelo menos 3 caracteres.');
      return;
    }

    if (!password || password.length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (!cleanName || cleanName.length < 2) {
        setError('Informe seu nome completo ou apelido.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem.');
        return;
      }

      const exists = users.some((u) => u.username === cleanUsername);
      if (exists) {
        setError('Este nome de usuário já está cadastrado. Escolha outro ou faça login.');
        return;
      }

      const newUser = {
        id: `user-${Date.now()}`,
        name: cleanName,
        username: cleanUsername,
        password,
        createdAt: new Date().toISOString()
      };

      writeStorageArray(STORAGE_KEY_USERS, [...users, newUser]);
      setSuccess('Cadastro realizado com sucesso! Entrando...');

      const sessionUser = {
        id: newUser.id,
        name: newUser.name,
        username: newUser.username
      };

      setTimeout(() => {
        onAuthenticated(sessionUser);
      }, 600);
      return;
    }

    // Modo Login
    const foundUser = users.find(
      (u) => u.username === cleanUsername && u.password === password
    );

    if (!foundUser) {
      setError('Usuário ou senha inválidos. Se ainda não tem conta, clique em Cadastro.');
      return;
    }

    const sessionUser = {
      id: foundUser.id,
      name: foundUser.name,
      username: foundUser.username
    };
    onAuthenticated(sessionUser);
  };

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Efeitos de fundo */}
      <div className="absolute -top-40 -left-40 w-[28rem] h-[28rem] bg-brand-green/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[28rem] h-[28rem] bg-brand-yellow/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-[#0D131F]/95 border border-white/10 shadow-2xl shadow-black/70 overflow-hidden backdrop-blur-md">
        {/* Cabeçalho do Painel */}
        <div className="p-6 pb-5 text-center border-b border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent">
          <div className="w-14 h-14 mx-auto rounded-xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/25 mb-3">
            <Tv className="w-8 h-8 text-black stroke-[2.5]" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-white">
              Brasil<span className="text-brand-green">Play</span>
            </h1>
            <span className="text-[9px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded bg-red-600 text-white">
              TV AO VIVO
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            {mode === 'login'
              ? 'Faça login para acessar os canais ao vivo'
              : 'Crie sua conta gratuita para assistir aos canais'}
          </p>
        </div>

        {/* Abas Login / Cadastro */}
        <div className="grid grid-cols-2 p-2 gap-2 bg-[#090D14] border-b border-white/10">
          <button
            type="button"
            onClick={() => handleSwitchMode('login')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-extrabold transition ${
              mode === 'login'
                ? 'bg-brand-green text-black shadow-md shadow-brand-green/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <LogIn className="w-4 h-4" />
            Entrar
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('register')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-extrabold transition ${
              mode === 'register'
                ? 'bg-brand-green text-black shadow-md shadow-brand-green/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Cadastro
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-medium">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">Nome completo</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Digite seu nome"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#090D14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 block">Nome de usuário</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: welton123"
                autoComplete="username"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#090D14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 block">Senha</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#090D14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">Confirmar senha</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita sua senha"
                  autoComplete="new-password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#090D14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-sm hover:brightness-110 transition shadow-lg shadow-brand-green/20 flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4 stroke-[2.5]" />
                Acessar Canais
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 stroke-[2.5]" />
                Cadastrar e Entrar
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-slate-500 pt-1">
            {mode === 'login' ? (
              <>
                Não tem conta?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('register')}
                  className="text-brand-green font-bold hover:underline"
                >
                  Cadastre-se agora
                </button>
              </>
            ) : (
              <>
                Já possui uma conta?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('login')}
                  className="text-brand-green font-bold hover:underline"
                >
                  Fazer login
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}

// Componente de Logo da Emissora com fallback automático
const ChannelLogo = React.memo(function ChannelLogo({
  src,
  alt,
  className = 'w-full h-full object-contain',
  iconClassName = 'w-5 h-5 text-brand-green'
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return <Tv className={iconClassName} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => setHasError(true)}
    />
  );
});

// Card memoizado para a grade principal abaixo do player
const ChannelCard = React.memo(function ChannelCard({
  ch,
  isActive,
  isFav,
  onSelect,
  onToggleFavorite,
  onDeleteCustom
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(ch, true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(ch, true);
        }
      }}
      className={`group rounded-xl overflow-hidden bg-[#0D131F] border cursor-pointer transition-all duration-200 flex flex-col hover:-translate-y-0.5 hover:border-brand-green/50 focus:outline-none focus:ring-2 focus:ring-brand-green/60 ${
        isActive
          ? 'border-brand-green ring-1 ring-brand-green/60 shadow-lg shadow-brand-green/10'
          : 'border-white/10'
      }`}
    >
      <div className="aspect-video bg-gradient-to-br from-[#06090E] to-[#111827] relative flex items-center justify-center p-4 overflow-hidden">
        <ChannelLogo
          src={ch.logo}
          alt={ch.name}
          className="max-h-14 max-w-[75%] object-contain group-hover:scale-105 transition duration-300"
          iconClassName="w-8 h-8 text-brand-green/80"
        />

        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600/95 text-white text-[9px] font-extrabold uppercase tracking-wider shadow">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          AO VIVO
        </span>

        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-brand-yellow text-[9px] font-bold uppercase border border-white/10">
          {ch.quality || 'HD'}
        </span>

        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-brand-green text-black flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 fill-black ml-0.5" />
          </div>
        </div>

        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 z-10">
          <button
            type="button"
            onClick={(e) => onToggleFavorite(ch.id, e)}
            className="p-1.5 rounded-md bg-black/60 hover:bg-black text-white transition"
            title={isFav ? 'Remover dos favoritos' : 'Favoritar'}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
          {ch.isCustom && (
            <button
              type="button"
              onClick={(e) => onDeleteCustom(ch.id, e)}
              className="p-1.5 rounded-md bg-black/60 hover:bg-red-600 text-white transition"
              title="Remover canal personalizado"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h3
            className={`text-sm font-bold truncate ${
              isActive ? 'text-brand-green' : 'text-white group-hover:text-brand-green transition'
            }`}
          >
            {ch.name}
          </h3>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">{ch.category}</p>
        </div>
      </div>
    </div>
  );
});

export default function App() {
  // Controle de Autenticação e Loading antes de entrar no site
  const [currentUser, setCurrentUser] = useState(() => readStorageObject(STORAGE_KEY_SESSION));
  const [isLoadingSite, setIsLoadingSite] = useState(true);

  const [customChannels, setCustomChannels] = useState(() => readStorageArray(STORAGE_KEY_CUSTOM));
  const [favorites, setFavorites] = useState(() => readStorageArray(STORAGE_KEY_FAVS));

  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const sidebarResultsRef = useRef(null);
  const shareTimeoutRef = useRef(null);

  // Loading inicial ao abrir a página
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoadingSite(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleAuthenticated = useCallback((user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
    } catch (e) {
      console.error('Erro ao salvar sessão:', e);
    }
    setIsLoadingSite(true);
    setTimeout(() => {
      setIsLoadingSite(false);
    }, 1400);
  }, []);

  const handleLogout = useCallback(() => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY_SESSION);
    } catch (e) {
      console.error('Erro ao remover sessão:', e);
    }
  }, []);

  const allChannels = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const ch of [...customChannels, ...DEFAULT_CHANNELS]) {
      if (!ch || !ch.id || seen.has(ch.id)) continue;
      seen.add(ch.id);
      merged.push(ch);
    }
    return merged;
  }, [customChannels]);

  // Pré-indexação rápida para busca instantânea por nome, categoria, descrição e caminho
  const indexedChannels = useMemo(() => {
    return allChannels.map((ch) => {
      const normName = normalizeText(ch.name);
      const normCategory = normalizeText(ch.category);
      const normDesc = normalizeText(ch.description);
      const normQuality = normalizeText(ch.quality);
      const { pathText, segments } = extractPathInfo(ch.url);

      return {
        channel: ch,
        normName,
        normCategory,
        normDesc,
        pathText,
        segmentsSet: new Set(segments),
        searchableText: [normName, normCategory, normDesc, normQuality, pathText]
          .filter(Boolean)
          .join(' ')
      };
    });
  }, [allChannels]);

  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);

  const categoryCounts = useMemo(() => {
    const counts = {
      Todos: allChannels.length,
      'Meus Canais': customChannels.length
    };
    for (let i = 0; i < allChannels.length; i++) {
      const cat = allChannels[i].category;
      if (cat) counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [allChannels, customChannels.length]);

  const [activeChannelId, setActiveChannelId] = useState(() => allChannels[0]?.id ?? null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const activeChannel = useMemo(() => {
    if (!allChannels.length) return null;
    return allChannels.find((c) => c.id === activeChannelId) || allChannels[0];
  }, [allChannels, activeChannelId]);

  useEffect(() => {
    writeStorageArray(STORAGE_KEY_CUSTOM, customChannels);
  }, [customChannels]);

  useEffect(() => {
    writeStorageArray(STORAGE_KEY_FAVS, favorites);
  }, [favorites]);

  useEffect(() => {
    return () => {
      if (shareTimeoutRef.current) clearTimeout(shareTimeoutRef.current);
    };
  }, []);

  const handleSearchChange = useCallback((value) => {
    setSearchQuery(value);
    if (value.trim().length > 0) {
      setIsTheaterMode(false);
    }
  }, []);

  // Volta a rolagem da busca lateral para o topo ao alterar filtros/busca
  useEffect(() => {
    if (sidebarResultsRef.current) {
      sidebarResultsRef.current.scrollTop = 0;
    }
  }, [deferredSearchQuery, selectedCategory, showFavoritesOnly]);

  const toggleFavorite = useCallback((id, e) => {
    e?.stopPropagation();
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleAddChannel = useCallback((channel) => {
    if (!channel) return;
    const normalizedChannel = { ...channel, isCustom: true };
    setCustomChannels((prev) => [normalizedChannel, ...prev.filter((c) => c.id !== normalizedChannel.id)]);
    setActiveChannelId(normalizedChannel.id);
    setSelectedCategory('Todos');
    setShowFavoritesOnly(false);
  }, []);

  const handleImportChannels = useCallback((imported) => {
    if (!Array.isArray(imported) || imported.length === 0) return;
    const normalizedImported = imported.map((ch, idx) => ({
      ...ch,
      id: ch.id || `m3u-${Date.now()}-${idx}`,
      isCustom: true
    }));
    const importedIds = new Set(normalizedImported.map((c) => c.id));
    setCustomChannels((prev) => [
      ...normalizedImported,
      ...prev.filter((c) => !importedIds.has(c.id))
    ]);
    setActiveChannelId(normalizedImported[0].id);
    setSelectedCategory('Todos');
    setShowFavoritesOnly(false);
  }, []);

  const handleDeleteCustom = useCallback((id, e) => {
    e?.stopPropagation();
    setCustomChannels((prev) => prev.filter((c) => c.id !== id));
    setFavorites((prev) => prev.filter((favId) => favId !== id));
    setActiveChannelId((currentId) => (currentId === id ? null : currentId));
  }, []);

  // Busca unificada (alimenta tanto a busca lateral quanto a grade inferior)
  const filteredChannels = useMemo(() => {
    const { exactPhrases, terms, rawNormalized, cleanFullQuery } =
      parseSearchQuery(deferredSearchQuery);
    const isSearching = rawNormalized.length > 0;
    const normSelectedCategory = normalizeText(selectedCategory);

    const results = [];

    for (let i = 0; i < indexedChannels.length; i++) {
      const item = indexedChannels[i];
      const { channel, searchableText, normName, normCategory, normDesc, pathText, segmentsSet } =
        item;

      if (showFavoritesOnly && !favoritesSet.has(channel.id)) {
        continue;
      }

      if (!isSearching) {
        const matchesCategory =
          selectedCategory === 'Todos' ||
          (selectedCategory === 'Meus Canais'
            ? Boolean(channel.isCustom)
            : normCategory === normSelectedCategory);

        if (!matchesCategory) continue;
        results.push({ channel, score: 0, originalIndex: i });
        continue;
      }

      let matchesAll = true;
      for (let p = 0; p < exactPhrases.length; p++) {
        const phrase = exactPhrases[p];
        if (!searchableText.includes(phrase) && !pathText.includes(phrase)) {
          matchesAll = false;
          break;
        }
      }
      if (!matchesAll) continue;

      for (let t = 0; t < terms.length; t++) {
        const term = terms[t];
        const inText = searchableText.includes(term);
        const inPath = pathText.includes(term) || segmentsSet.has(term);
        if (!inText && !inPath) {
          matchesAll = false;
          break;
        }
      }
      if (!matchesAll) continue;

      let score = 0;
      if (cleanFullQuery) {
        if (normName === cleanFullQuery) score += 140;
        else if (normName.startsWith(cleanFullQuery)) score += 95;
        else if (normName.includes(cleanFullQuery)) score += 65;

        if (segmentsSet.has(cleanFullQuery)) score += 55;
        else if (pathText.includes(cleanFullQuery)) score += 35;

        if (normCategory.includes(cleanFullQuery)) score += 25;
        if (normDesc.includes(cleanFullQuery)) score += 12;
      }

      if (
        selectedCategory !== 'Todos' &&
        (selectedCategory === 'Meus Canais'
          ? Boolean(channel.isCustom)
          : normCategory === normSelectedCategory)
      ) {
        score += 15;
      }

      results.push({ channel, score, originalIndex: i });
    }

    if (isSearching) {
      results.sort((a, b) => b.score - a.score || a.originalIndex - b.originalIndex);
    }

    return results.map((r) => r.channel);
  }, [indexedChannels, deferredSearchQuery, selectedCategory, showFavoritesOnly, favoritesSet]);

  const resultsHeading = useMemo(() => {
    const trimmedQuery = deferredSearchQuery.trim();
    const normCategory = normalizeText(selectedCategory);

    if (trimmedQuery && showFavoritesOnly) {
      return `Favoritos para "${trimmedQuery}"`;
    }
    if (trimmedQuery) {
      return `Resultados para "${trimmedQuery}"`;
    }
    if (showFavoritesOnly) {
      return 'Resultados para favoritos';
    }
    if (selectedCategory === 'Todos') {
      return 'Todos os Canais ao Vivo';
    }
    if (normCategory === 'direitos') {
      return 'Resultados para direitos';
    }
    return `Resultados para ${selectedCategory}`;
  }, [deferredSearchQuery, selectedCategory, showFavoritesOnly]);

  const handleSelectChannel = useCallback((ch, scrollToTop = false) => {
    if (!ch) return;
    setActiveChannelId(ch.id);
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handlePrevNext = useCallback(
    (direction) => {
      const list = filteredChannels.length ? filteredChannels : allChannels;
      if (!list.length) return;

      if (!activeChannel) {
        setActiveChannelId(list[0].id);
        return;
      }

      const currentIndex = list.findIndex((c) => c.id === activeChannel.id);
      if (currentIndex === -1) {
        setActiveChannelId(list[0].id);
        return;
      }

      const nextIndex = (currentIndex + direction + list.length) % list.length;
      setActiveChannelId(list[nextIndex].id);
    },
    [filteredChannels, allChannels, activeChannel]
  );

  // Atalhos globais de teclado: "/" ou Ctrl+K busca | ← / → zapping rápido
  useEffect(() => {
    if (!currentUser || isLoadingSite) return;

    const onKeyDown = (e) => {
      const target = e.target;
      const tag = target?.tagName;
      const isTyping =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        (window.innerWidth >= 768 ? desktopSearchRef.current : mobileSearchRef.current)?.focus();
        return;
      }

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        (window.innerWidth >= 768 ? desktopSearchRef.current : mobileSearchRef.current)?.focus();
        return;
      }

      if (!isTyping && !isModalOpen) {
        if (e.key === 'ArrowRight') handlePrevNext(1);
        else if (e.key === 'ArrowLeft') handlePrevNext(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrevNext, isModalOpen, currentUser, isLoadingSite]);

  const handleShare = useCallback(() => {
    if (!activeChannel) return;
    const shareText = `Assista ${activeChannel.name} ao vivo no BrasilPlay IPTV: ${window.location.href}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setCopiedLink(true);
    if (shareTimeoutRef.current) clearTimeout(shareTimeoutRef.current);
    shareTimeoutRef.current = setTimeout(() => setCopiedLink(false), 2000);
  }, [activeChannel]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && filteredChannels.length > 0) {
      handleSelectChannel(filteredChannels[0], true);
      e.target.blur();
    } else if (e.key === 'Escape') {
      handleSearchChange('');
      e.target.blur();
    }
  };

  // 1. Se ainda não estiver logado, exibe o painel de Login / Cadastro
  if (!currentUser) {
    return <AuthPanel onAuthenticated={handleAuthenticated} />;
  }

  // 2. Depois do login (ou na carga inicial), exibe a tela de Loading antes dos canais
  if (isLoadingSite) {
    return (
      <LoadingScreen
        message={`Bem-vindo, ${currentUser.name || currentUser.username}!`}
        subMessage="Carregando lista de canais ao vivo..."
      />
    );
  }

  // 3. Site principal com todos os canais
  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col font-sans selection:bg-brand-green selection:text-black">
      {/* Topbar Oficial */}
      <header className="sticky top-0 z-40 h-16 bg-[#0B0F17]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1600px] mx-auto px-4 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
              aria-label="Abrir categorias"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedCategory('Todos');
                setShowFavoritesOnly(false);
                handleSearchChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCategory('Todos');
                  setShowFavoritesOnly(false);
                  handleSearchChange('');
                }
              }}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20 group-hover:scale-105 transition">
                <Tv className="w-5 h-5 text-black stroke-[2.5]" />
              </div>
              <div className="leading-none">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black tracking-tight text-white">
                    Brasil<span className="text-brand-green">Play</span>
                  </span>
                  <span className="text-[9px] font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded bg-red-600 text-white">
                    TV AO VIVO
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5 hidden sm:block">
                  Portal de Canais Abertos & IPTV
                </p>
              </div>
            </div>
          </div>

          {/* Busca Global */}
          <div className="flex-1 max-w-xl relative hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={desktopSearchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder='Pesquisar canal, caminho (/live) ou "frase exata"...'
              className="w-full pl-10 pr-24 py-2 rounded-lg bg-[#121826] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green/40 transition"
            />
            {searchQuery ? (
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {filteredChannels.length > 0 && (
                  <span
                    className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-brand-green/15 text-brand-green text-[10px] font-bold"
                    title="Pressione Enter para abrir o primeiro resultado"
                  >
                    <CornerDownLeft className="w-3 h-3" /> Abrir
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="text-[11px] font-semibold text-slate-400 hover:text-white"
                >
                  Limpar
                </button>
              </div>
            ) : (
              <kbd className="hidden lg:inline-flex absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 bg-white/5 border border-white/10 rounded">
                /
              </kbd>
            )}
          </div>

          {/* Ações */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-white">{allChannels.length}</span>
              <span>canais online</span>
            </div>

            <button
              type="button"
              onClick={() => setShowFavoritesOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition ${
                showFavoritesOnly
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
              title="Meus Favoritos"
            >
              <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-rose-400' : ''}`} />
              <span className="hidden sm:inline">Favoritos</span>
              {favorites.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px]">
                  {favorites.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-xs hover:brightness-110 transition shadow-md shadow-brand-green/20"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              <span className="hidden sm:inline">Adicionar Canal / M3U</span>
              <span className="sm:hidden">Adicionar</span>
            </button>

            {/* Usuário logado + Botão Sair */}
            <div className="flex items-center gap-1.5 pl-1 border-l border-white/10">
              <div
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 text-xs text-slate-300 max-w-[140px]"
                title={`Logado como ${currentUser.name} (@${currentUser.username})`}
              >
                <User className="w-3.5 h-3.5 text-brand-green shrink-0" />
                <span className="truncate font-semibold text-white">
                  {currentUser.name || currentUser.username}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-xs font-bold text-slate-300 hover:text-red-400 transition"
                title="Sair da conta"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Corpo Principal */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto flex">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-white/10 bg-[#090D14] sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto p-3">
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Categorias de TV
          </p>
          <nav className="space-y-1 flex-1">
            {CATEGORIES.map((cat) => {
              const Icon = getCategoryIcon(cat);
              const isSelected = selectedCategory === cat && !showFavoritesOnly;
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setShowFavoritesOnly(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-brand-green/15 text-brand-green border border-brand-green/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-brand-green' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{cat}</span>
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      isSelected ? 'bg-brand-green text-black' : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 p-3 rounded-xl bg-gradient-to-br from-[#111827] to-[#0B0F17] border border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-white mb-1">
              <ShieldCheck className="w-4 h-4 text-brand-green" />
              <span>Player Universal</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Use <strong className="text-slate-200">/</strong> para buscar ou{' '}
              <strong className="text-slate-200">← →</strong> para trocar de canal.
            </p>
          </div>
        </aside>

        {/* Drawer Mobile */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-[#0B0F17] border-r border-white/10 h-full p-4 flex flex-col">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <span className="font-extrabold text-white">Categorias de TV</span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg bg-white/5 text-slate-300"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1 overflow-y-auto flex-1">
                {CATEGORIES.map((cat) => {
                  const Icon = getCategoryIcon(cat);
                  const isSelected = selectedCategory === cat && !showFavoritesOnly;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setShowFavoritesOnly(false);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold ${
                        isSelected
                          ? 'bg-brand-green/15 text-brand-green border border-brand-green/30'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {cat}
                      </span>
                      <span className="text-xs text-slate-500">{categoryCounts[cat] || 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Área Principal */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-6">
          {/* Busca Mobile */}
          <div className="md:hidden relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={mobileSearchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder='Pesquisar canal, caminho, "frase exata"...'
              className="w-full pl-10 pr-20 py-2.5 rounded-lg bg-[#121826] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Limpar
              </button>
            )}
          </div>

          {/* Player + Busca Lateral */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className={`${isTheaterMode ? 'xl:col-span-12' : 'xl:col-span-8'} space-y-3 transition-all`}>
              <div className="rounded-xl overflow-hidden bg-black border border-white/10 shadow-2xl shadow-black/60">
                <UniversalPlayer key={activeChannel?.id || 'empty'} channel={activeChannel} />
              </div>

              {activeChannel && (
                <div className="rounded-xl bg-[#0D131F] border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-14 h-14 rounded-lg bg-[#070A10] border border-white/10 flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                      <ChannelLogo
                        src={activeChannel.logo}
                        alt={activeChannel.name}
                        className="w-full h-full object-contain"
                        iconClassName="w-6 h-6 text-brand-green"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          Ao Vivo
                        </span>
                        <span className="px-2 py-0.5 rounded bg-brand-green/15 text-brand-green text-[11px] font-bold">
                          {activeChannel.category}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/10 text-brand-yellow text-[10px] font-bold uppercase">
                          {activeChannel.quality || 'HD'}
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-extrabold text-white truncate mt-1">
                        {activeChannel.name}
                      </h1>
                      <p className="text-xs text-slate-400 line-clamp-1">
                        {activeChannel.description || 'Transmissão ao vivo disponível no BrasilPlay IPTV.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePrevNext(-1)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition"
                      title="Canal anterior (←)"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrevNext(1)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition"
                      title="Próximo canal (→)"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => toggleFavorite(activeChannel.id, e)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition ${
                        favoritesSet.has(activeChannel.id)
                          ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                          : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          favoritesSet.has(activeChannel.id) ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                      <span className="hidden sm:inline">
                        {favoritesSet.has(activeChannel.id) ? 'Favorito' : 'Favoritar'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShare}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition"
                      title="Compartilhar canal"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-4 h-4 text-brand-green" />
                          <span className="hidden sm:inline text-brand-green">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" />
                          <span className="hidden sm:inline">Compartilhar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsTheaterMode((v) => !v)}
                      className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition"
                      title={isTheaterMode ? 'Sair do modo teatro' : 'Modo teatro'}
                    >
                      {isTheaterMode ? (
                        <>
                          <Minimize2 className="w-4 h-4" />
                          <span>Compactar</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-4 h-4" />
                          <span>Teatro</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Busca Lateral */}
            {!isTheaterMode && (
              <aside className="xl:col-span-4 rounded-xl bg-[#0D131F] border border-white/10 flex flex-col max-h-[540px] overflow-hidden">
                <div className="px-4 py-3 border-b border-white/10 bg-[#0A0F18] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="w-4 h-4 text-brand-green shrink-0" />
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-white truncate">
                      {searchQuery.trim()
                        ? `Resultados da Busca: "${searchQuery.trim()}"`
                        : 'Resultados da Busca'}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {filteredChannels.length} {filteredChannels.length === 1 ? 'canal' : 'canais'}
                    </span>
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => handleSearchChange('')}
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-300 transition"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                </div>

                <div ref={sidebarResultsRef} className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {filteredChannels.map((ch) => {
                    const isActive = activeChannel?.id === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-xl border p-2.5 transition flex flex-col gap-2 ${
                          isActive
                            ? 'bg-brand-green/10 border-brand-green/50 shadow-sm shadow-brand-green/10'
                            : 'bg-[#090D14] border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            {isActive ? (
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand-green/20 text-brand-green shrink-0">
                                <Play className="w-2.5 h-2.5 fill-brand-green ml-0.5" />
                              </span>
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 ml-1.5 mr-1" />
                            )}
                            <p
                              className={`text-xs font-extrabold truncate ${
                                isActive ? 'text-brand-green' : 'text-white'
                              }`}
                            >
                              {ch.name}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] text-slate-400 truncate max-w-[90px]">
                              {ch.category}
                            </span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-brand-yellow">
                              {ch.quality || 'HD'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectChannel(ch, window.innerWidth < 1280)}
                          aria-label={`Transmitir ${ch.name}`}
                          title={`Clique para transmitir ${ch.name}`}
                          className={`group relative w-full h-16 rounded-lg border flex items-center justify-center px-4 overflow-hidden transition cursor-pointer ${
                            isActive
                              ? 'bg-black border-brand-green ring-1 ring-brand-green/40'
                              : 'bg-black/90 border-white/10 hover:border-brand-green/70 hover:bg-black'
                          }`}
                        >
                          <ChannelLogo
                            src={ch.logo}
                            alt={ch.name}
                            className="max-h-11 max-w-[72%] object-contain transition-transform duration-200 group-hover:scale-105"
                            iconClassName="w-6 h-6 text-brand-green"
                          />

                          <span
                            className={`absolute right-2.5 bottom-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide transition ${
                              isActive
                                ? 'bg-brand-green text-black'
                                : 'bg-white/10 text-slate-200 group-hover:bg-brand-green group-hover:text-black'
                            }`}
                          >
                            <Play className="w-2.5 h-2.5 fill-current" />
                            {isActive ? 'No ar' : 'Transmitir'}
                          </span>
                        </button>
                      </div>
                    );
                  })}

                  {filteredChannels.length === 0 && (
                    <div className="py-12 text-center text-slate-500 text-xs">
                      Nenhum canal encontrado para &ldquo;{searchQuery}&rdquo;.
                    </div>
                  )}
                </div>
              </aside>
            )}
          </section>

          {/* Barra Rápida de Categorias (Mobile/Tablet) */}
          <section className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setShowFavoritesOnly(false);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                  selectedCategory === cat && !showFavoritesOnly
                    ? 'bg-brand-green text-black border-brand-green'
                    : 'bg-[#0D131F] text-slate-300 border-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </section>

          {/* Grade Completa Abaixo do Player (Sincronizada com a Busca Lateral) */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-1 h-5 rounded-full bg-brand-green" />
                <h2 className="text-base sm:text-lg font-extrabold text-white">{resultsHeading}</h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                  {filteredChannels.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="text-xs font-bold text-brand-green hover:underline text-left sm:text-right"
              >
                + Adicionar canal ou importar lista M3U
              </button>
            </div>

            {filteredChannels.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5">
                {filteredChannels.map((ch) => (
                  <ChannelCard
                    key={ch.id}
                    ch={ch}
                    isActive={activeChannel?.id === ch.id}
                    isFav={favoritesSet.has(ch.id)}
                    onSelect={handleSelectChannel}
                    onToggleFavorite={toggleFavorite}
                    onDeleteCustom={handleDeleteCustom}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-[#0D131F] border border-white/10 py-14 text-center px-4">
                <Tv className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-bold text-white">Nenhum canal encontrado</p>
                <p className="text-xs text-slate-400 mt-1">
                  Tente limpar a busca ou escolher outra categoria na barra lateral.
                </p>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Footer Oficial */}
      <footer className="border-t border-white/10 bg-[#05080D] py-5">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-green" />
            <span>
              <strong className="text-white">BrasilPlay IPTV</strong> — Portal de Canais Abertos ao Vivo
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-brand-yellow" />
              HLS (.m3u8) • MP4 • YouTube • Vimeo • Twitch • M3U
            </span>
          </div>
        </div>
      </footer>

      {/* Modal de Adição de Canais / M3U */}
      <AddChannelModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddChannel={handleAddChannel}
        onImportChannels={handleImportChannels}
      />
    </div>
  );
}