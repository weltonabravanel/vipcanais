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
  Maximize2,
  Minimize2,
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
  LogOut,
  Loader2,
  QrCode,
  Sparkles,
  Users,
  Crown,
  CheckCircle2,
  ArrowRight,
  ThumbsUp,
  ThumbsDown,
  Instagram,
  Facebook,
  Linkedin,
  Eye,
  Share2,
  Copy
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import AuthScreen from './components/AuthScreen';
import UniversalPlayer from './components/UniversalPlayer';
import AddChannelModal from './components/AddChannelModal';
import { DEFAULT_CHANNELS, CATEGORIES } from './data/defaultChannels';

const STORAGE_KEY_CUSTOM = 'brasilplay_custom_channels_v1';
const STORAGE_KEY_FAVS = 'brasilplay_favorite_ids_v1';
const STORAGE_KEY_PLAN = 'brasilplay_selected_plan_v1';
const STORAGE_KEY_VOTES = 'brasilplay_channel_votes_v1';
const STORAGE_KEY_USER_CACHE = 'brasilplay_user_profile_cache_v1';
const STORAGE_KEY_SEARCH_CACHE = 'brasilplay_search_cache_v1';
const STORAGE_KEY_LAST_CHANNEL = 'brasilplay_last_channel_v1';

const USER_CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutos de cache para dados do Firestore
const SEARCH_CACHE_MAX_ENTRIES = 60; // Limite de buscas cacheadas em memória/localStorage
const QR_CODE_URL = 'https://radiojobs.com.br/qr2.png';
const SHARE_SITE_URL = 'https://www.brasiltube.com.br';
const SHARE_SITE_DISPLAY = 'www.brasiltube.com.br';

// --- Sistema de Cache em Memória + localStorage (Stale-While-Revalidate) ---
const memoryCache = {
  userProfiles: new Map(),
  searchResults: new Map(),
  preloadedLogos: new Set()
};

const readJsonStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJsonStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Cache localStorage indisponível para ${key}:`, e);
  }
};

const getCachedUserProfile = (uid) => {
  if (!uid) return null;

  // 1) Tenta cache em memória (mais rápido)
  const memEntry = memoryCache.userProfiles.get(uid);
  if (memEntry && Date.now() - memEntry.timestamp < USER_CACHE_TTL_MS) {
    return memEntry.data;
  }

  // 2) Tenta cache persistente no localStorage
  const allProfiles = readJsonStorage(STORAGE_KEY_USER_CACHE, {});
  const storedEntry = allProfiles?.[uid];
  if (storedEntry && storedEntry.data) {
    const isFresh = Date.now() - storedEntry.timestamp < USER_CACHE_TTL_MS;
    if (isFresh) {
      memoryCache.userProfiles.set(uid, storedEntry);
    }
    // Retorna mesmo se stale para renderização imediata (SWR)
    return { ...storedEntry.data, __isStale: !isFresh };
  }

  return null;
};

const setCachedUserProfile = (uid, data) => {
  if (!uid || !data) return;
  const entry = { timestamp: Date.now(), data };
  memoryCache.userProfiles.set(uid, entry);

  const allProfiles = readJsonStorage(STORAGE_KEY_USER_CACHE, {});
  allProfiles[uid] = entry;
  writeJsonStorage(STORAGE_KEY_USER_CACHE, allProfiles);
};

const clearCachedUserProfile = (uid) => {
  if (uid) {
    memoryCache.userProfiles.delete(uid);
    const allProfiles = readJsonStorage(STORAGE_KEY_USER_CACHE, {});
    if (allProfiles[uid]) {
      delete allProfiles[uid];
      writeJsonStorage(STORAGE_KEY_USER_CACHE, allProfiles);
    }
  }
};

const preloadChannelLogos = (channels = [], limit = 24) => {
  if (typeof window === 'undefined' || !Array.isArray(channels)) return;
  const slice = channels.slice(0, limit);
  slice.forEach((ch) => {
    if (!ch?.logo || memoryCache.preloadedLogos.has(ch.logo)) return;
    memoryCache.preloadedLogos.add(ch.logo);
    const img = new Image();
    img.decoding = 'async';
    img.src = ch.logo;
  });
};

const PLANS = [
  {
    id: 'basico',
    name: 'Plano Básico',
    price: '9,90',
    period: '/mês',
    badge: 'Essencial',
    qrUrl: QR_CODE_URL,
    paymentUrl: QR_CODE_URL,
    icon: Tv,
    features: [
      '50 canais ao vivo',
      'Acesso aos canais ao vivo',
      'Qualidade HD',
      '1 tela simultânea'
    ]
  },
  {
    id: 'familia',
    name: 'Plano Família',
    price: '29,90',
    period: '/mês',
    badge: 'Mais popular',
    qrUrl: QR_CODE_URL,
    paymentUrl: QR_CODE_URL,
    icon: Users,
    highlight: true,
    features: [
      '100 canais ao vivo',
      'Tudo do Plano Básico',
      'Listas M3U e canais favoritos',
      'Até 3 telas simultâneas'
    ]
  },
  {
    id: 'total',
    name: 'Plano Total',
    price: '59,90',
    period: '/mês',
    badge: 'Completo',
    qrUrl: QR_CODE_URL,
    paymentUrl: QR_CODE_URL,
    icon: Crown,
    features: [
      'Canais ilimitados',
      'Tudo do Plano Família',
      'Qualidade máxima Full HD / 4K',
      'Telas ilimitadas e prioridade'
    ]
  }
];

// Ícone oficial do X (Twitter) em SVG compacto
const XIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

// Ícone oficial do WhatsApp em SVG compacto
const WhatsAppIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.94 1.38-.49.07-1.12.1-1.81-.11-.42-.13-.95-.31-1.63-.6-2.87-1.24-4.74-4.13-4.88-4.32-.14-.19-1.16-1.55-1.16-2.95 0-1.4.73-2.09.99-2.37.26-.28.57-.35.76-.35.19 0 .38 0 .54.01.17.01.41-.07.64.49.24.57.81 1.97.88 2.12.07.14.12.31.02.5-.1.19-.14.31-.28.48-.14.17-.3.37-.43.5-.14.14-.29.29-.12.57.17.28.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.29 1.42.28.14.45.12.62-.07.17-.19.71-.83.9-1.12.19-.28.38-.24.64-.14.26.1 1.66.78 1.94.92.28.14.47.21.54.33.07.12.07.68-.17 1.36z" />
  </svg>
);

// Gera curtidas e descurtidas aleatórias, mas fixas para cada ID de canal
const getInitialVotes = (id) => {
  const str = String(id || 'channel');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 100000;
  }
  const likes = 120 + (hash % 4880);
  const dislikes = 5 + ((hash >> 3) % 195);
  return { likes, dislikes };
};

// Gera audiência base por canal (usada nos cards da grade e no rodapé do player)
const getInitialViewers = (id) => {
  const str = String(id || 'channel');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 17 + str.charCodeAt(i)) % 100000;
  }
  return 180 + (hash % 3820);
};

const readStorageVotes = () => readJsonStorage(STORAGE_KEY_VOTES, {});
const writeStorageVotes = (value) => writeJsonStorage(STORAGE_KEY_VOTES, value);

const normalizeText = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/.:"-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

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
  const parsed = readJsonStorage(key, []);
  return Array.isArray(parsed) ? parsed : [];
};

const writeStorageArray = (key, value) => writeJsonStorage(key, value);

const readSavedPlan = () => {
  const parsed = readJsonStorage(STORAGE_KEY_PLAN, null);
  return parsed && parsed.planId ? parsed : null;
};

const writeSavedPlan = (value) => {
  try {
    if (value) {
      localStorage.setItem(STORAGE_KEY_PLAN, JSON.stringify(value));
    } else {
      localStorage.removeItem(STORAGE_KEY_PLAN);
    }
  } catch (e) {
    console.error('Erro ao salvar plano:', e);
  }
};

const isPlanAcquired = (plan) => {
  if (!plan || !plan.planId) return false;
  return Boolean(
    plan.acquired === true ||
      plan.status === 'active' ||
      plan.status === 'acquired' ||
      plan.paid === true
  );
};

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

const buildShareMessage = (channelName, viewersCount) =>
  `📺 Estou assistindo ${channelName} AO VIVO no BrasilPlay IPTV! 🔥 Junte-se a mais de ${viewersCount.toLocaleString('pt-BR')} pessoas assistindo agora com qualidade HD/4K. ✨ Acesse grátis em: ${SHARE_SITE_DISPLAY}`;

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

const ChannelCard = React.memo(function ChannelCard({
  ch,
  isActive,
  isFav,
  voteState,
  onSelect,
  onToggleFavorite,
  onDeleteCustom,
  onVote
}) {
  const [igCopied, setIgCopied] = useState(false);

  const baseVotes = useMemo(() => getInitialVotes(ch.id), [ch.id]);
  const [viewers, setViewers] = useState(() => getInitialViewers(ch.id));

  useEffect(() => {
    setViewers(getInitialViewers(ch.id));
    const interval = setInterval(() => {
      setViewers((prev) => {
        const delta = Math.floor(Math.random() * 15) - 6;
        return Math.max(45, prev + delta);
      });
    }, 8000);
    return () => clearInterval(interval);
  }, [ch.id]);

  const userVote = voteState || null;
  const likesCount = baseVotes.likes + (userVote === 'like' ? 1 : 0);
  const dislikesCount = baseVotes.dislikes + (userVote === 'dislike' ? 1 : 0);

  const shareMessage = buildShareMessage(ch.name, viewers);

  const handleShareInstagram = (e) => {
    e.stopPropagation();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareMessage).catch(() => {});
    }
    setIgCopied(true);
    setTimeout(() => setIgCopied(false), 1800);
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const handleShareX = (e) => {
    e.stopPropagation();
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(SHARE_SITE_URL)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareFacebook = (e) => {
    e.stopPropagation();
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_SITE_URL)}&quote=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareLinkedIn = (e) => {
    e.stopPropagation();
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SHARE_SITE_URL)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsApp = (e) => {
    e.stopPropagation();
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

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

        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/80 text-emerald-400 text-[9px] font-bold border border-white/10">
          <Eye className="w-2.5 h-2.5" />
          {viewers.toLocaleString('pt-BR')}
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

      <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <h3
            className={`text-sm font-bold truncate ${
              isActive ? 'text-brand-green' : 'text-white group-hover:text-brand-green transition'
            }`}
          >
            {ch.name}
          </h3>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <p className="text-[11px] text-slate-400 truncate">{ch.category}</p>
            <span className="text-[10px] font-semibold text-emerald-400/90 shrink-0">
              {viewers.toLocaleString('pt-BR')} assistindo
            </span>
          </div>
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="pt-2 border-t border-white/10 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => onVote(ch.id, 'like', e)}
                title="Curtir canal"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition ${
                  userVote === 'like'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-transparent'
                }`}
              >
                <ThumbsUp className={`w-3 h-3 ${userVote === 'like' ? 'fill-emerald-400' : ''}`} />
                <span>{likesCount.toLocaleString('pt-BR')}</span>
              </button>

              <button
                type="button"
                onClick={(e) => onVote(ch.id, 'dislike', e)}
                title="Descurtir canal"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition ${
                  userVote === 'dislike'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-transparent'
                }`}
              >
                <ThumbsDown className={`w-3 h-3 ${userVote === 'dislike' ? 'fill-rose-400' : ''}`} />
                <span>{dislikesCount.toLocaleString('pt-BR')}</span>
              </button>
            </div>

            <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider">
              Compartilhar
            </span>
          </div>

          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={handleShareInstagram}
              title={igCopied ? 'Link copiado para o Instagram!' : 'Compartilhar no Instagram'}
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-white/5 hover:bg-gradient-to-tr hover:from-yellow-500 hover:via-pink-500 hover:to-purple-600 text-slate-300 hover:text-white transition"
            >
              {igCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Instagram className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleShareX}
              title="Compartilhar no X"
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-white/5 hover:bg-black text-slate-300 hover:text-white border border-transparent hover:border-white/20 transition"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleShareFacebook}
              title="Compartilhar no Facebook"
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-white/5 hover:bg-[#1877F2] text-slate-300 hover:text-white transition"
            >
              <Facebook className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleShareLinkedIn}
              title="Compartilhar no LinkedIn"
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-white/5 hover:bg-[#0A66C2] text-slate-300 hover:text-white transition"
            >
              <Linkedin className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              title="Compartilhar no WhatsApp"
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-white/5 hover:bg-[#25D366] text-slate-300 hover:text-white transition"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

// Rodapé do Player com Curtir/Descurtir aleatórios por canal + Compartilhar + Modo Teatro
const PlayerFooterBar = React.memo(function PlayerFooterBar({
  channel,
  voteState,
  onVote,
  isTheaterMode,
  onToggleTheater
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewers, setViewers] = useState(() => (channel ? getInitialViewers(channel.id) : 0));
  const shareMenuRef = useRef(null);

  useEffect(() => {
    if (!channel) return;
    setViewers(getInitialViewers(channel.id));
    setShareOpen(false);
    setCopied(false);

    const interval = setInterval(() => {
      setViewers((prev) => {
        const delta = Math.floor(Math.random() * 15) - 6;
        return Math.max(45, prev + delta);
      });
    }, 8000);

    return () => clearInterval(interval);
  }, [channel?.id]);

  useEffect(() => {
    if (!shareOpen) return;
    const handleClickOutside = (e) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target)) {
        setShareOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [shareOpen]);

  const baseVotes = useMemo(
    () => (channel ? getInitialVotes(channel.id) : { likes: 0, dislikes: 0 }),
    [channel?.id]
  );

  if (!channel) return null;

  const userVote = voteState || null;
  const likesCount = baseVotes.likes + (userVote === 'like' ? 1 : 0);
  const dislikesCount = baseVotes.dislikes + (userVote === 'dislike' ? 1 : 0);
  const shareMessage = buildShareMessage(channel.name, viewers);

  const handleCopyLink = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareMessage).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareToggle = () => {
    setShareOpen((prev) => !prev);
  };

  const handleShareWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  };

  const handleShareFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_SITE_URL)}&quote=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  };

  const handleShareX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(SHARE_SITE_URL)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  };

  const handleShareLinkedIn = () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SHARE_SITE_URL)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  };

  const handleShareInstagram = () => {
    handleCopyLink();
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  };

  return (
    <div className="mt-2.5 rounded-xl bg-[#0D131F] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-black/70 border border-white/10 flex items-center justify-center p-1.5 shrink-0">
          <ChannelLogo
            src={channel.logo}
            alt={channel.name}
            className="max-w-full max-h-full object-contain"
            iconClassName="w-5 h-5 text-brand-green"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-white truncate">{channel.name}</h3>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600/90 text-white text-[9px] font-extrabold uppercase tracking-wider shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              AO VIVO
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
            <span className="truncate">{channel.category}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="inline-flex items-center rounded-lg bg-white/5 border border-white/10 overflow-hidden">
          <button
            type="button"
            onClick={(e) => onVote(channel.id, 'like', e)}
            title="Curtir este canal"
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold transition cursor-pointer ${
              userVote === 'like'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ThumbsUp className={`w-4 h-4 ${userVote === 'like' ? 'fill-emerald-400' : ''}`} />
            <span>{likesCount.toLocaleString('pt-BR')}</span>
          </button>

          <div className="w-px h-5 bg-white/10" />

          <button
            type="button"
            onClick={(e) => onVote(channel.id, 'dislike', e)}
            title="Descurtir este canal"
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold transition cursor-pointer ${
              userVote === 'dislike'
                ? 'bg-rose-500/20 text-rose-400'
                : 'text-slate-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ThumbsDown className={`w-4 h-4 ${userVote === 'dislike' ? 'fill-rose-400' : ''}`} />
            <span>{dislikesCount.toLocaleString('pt-BR')}</span>
          </button>
        </div>

        <div className="relative" ref={shareMenuRef}>
          <button
            type="button"
            onClick={handleShareToggle}
            title="Compartilhar canal"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
              shareOpen
                ? 'bg-brand-green/20 border-brand-green/50 text-brand-green'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200 hover:text-white'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>Compartilhar</span>
          </button>

          {shareOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-56 rounded-xl bg-[#0B0F17] border border-white/15 shadow-2xl shadow-black/80 p-2 z-50">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Compartilhar {channel.name}
              </p>
              <div className="mt-1 space-y-1">
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-[#25D366]/20 hover:text-[#25D366] transition cursor-pointer"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareFacebook}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-[#1877F2]/20 hover:text-[#1877F2] transition cursor-pointer"
                >
                  <Facebook className="w-4 h-4" />
                  <span>Facebook</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareX}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <XIcon className="w-4 h-4" />
                  <span>X (Twitter)</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareInstagram}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-pink-500/20 hover:text-pink-400 transition cursor-pointer"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Instagram</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareLinkedIn}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-[#0A66C2]/20 hover:text-[#0A66C2] transition cursor-pointer"
                >
                  <Linkedin className="w-4 h-4" />
                  <span>LinkedIn</span>
                </button>
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-brand-green/15 hover:text-brand-green transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheater}
          className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition cursor-pointer"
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
  );
});

function PlanSelectionScreen({
  userEmail,
  selectedPlanId,
  savedPlan,
  onSelectPlan,
  onConfirmAcquiredPlan,
  onContinueFreeTrial,
  onSignOut
}) {
  const [qrErrors, setQrErrors] = useState({});
  const [bannerQrError, setBannerQrError] = useState(false);

  useEffect(() => {
    setBannerQrError(false);
  }, [selectedPlanId]);

  const activePlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[1];
  const alreadyAcquired = isPlanAcquired(savedPlan);

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col justify-between px-4 py-8 sm:py-12 font-sans selection:bg-brand-green selection:text-black">
      <div className="max-w-5xl w-full mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20">
              <Tv className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xl font-black tracking-tight text-white">
                  Brasil<span className="text-brand-green">Play</span>
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-green/15 text-brand-green border border-brand-green/30">
                  {alreadyAcquired ? 'Plano Adquirido' : '7 Dias Grátis'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Logado como <span className="text-slate-200 font-semibold">{userEmail}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-white/10 bg-white/5 text-slate-300 hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-400 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>

        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {alreadyAcquired ? 'Seus planos disponíveis' : 'Escolha seu plano para começar'}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            {alreadyAcquired ? (
              <>
                Se quiser, pode desconsiderar esta mensagem seja tiver para{' '}
                <button
                  type="button"
                  onClick={() => onConfirmAcquiredPlan(activePlan)}
                  className="inline-flex items-center gap-1 font-extrabold text-brand-green underline underline-offset-4 hover:text-emerald-300 transition cursor-pointer"
                >
                  <span>clique aqui e entrar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                .
              </>
            ) : (
              'Selecione o Plano Básico (50 canais), Plano Família (100 canais) ou Plano Total (Canais ilimitados) para exibir o QR Code de pagamento e continuar.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            const isSelected = selectedPlanId === plan.id;
            const isCurrentAcquiredPlan = alreadyAcquired && savedPlan?.planId === plan.id;
            const hasCardQrError = Boolean(qrErrors[plan.id]);

            return (
              <div
                key={plan.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPlan(plan.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPlan(plan.id);
                  }
                }}
                className={`relative rounded-2xl p-6 border cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#0E1626] border-brand-green ring-2 ring-brand-green/50 shadow-xl shadow-brand-green/10'
                    : 'bg-[#0D131F] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-white/10 text-brand-yellow">
                      <Sparkles className="w-3 h-3" />
                      {isCurrentAcquiredPlan ? 'Adquirido' : plan.badge}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        isSelected
                          ? 'bg-brand-green text-black'
                          : 'bg-white/5 text-brand-green border border-white/10'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  <h2 className="text-lg font-extrabold text-white">{plan.name}</h2>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-sm font-bold text-slate-400">R$</span>
                    <span className="text-3xl font-black text-white">{plan.price}</span>
                    <span className="text-xs text-slate-400">{plan.period}</span>
                  </div>

                  <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-xs text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-brand-green shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {isSelected && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-5 pt-4 border-t border-brand-green/30 flex flex-col items-center text-center gap-2.5"
                    >
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-green">
                        QR Code para pagar • {plan.name}
                      </span>
                      <a
                        href={plan.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-32 h-32 rounded-xl bg-white p-2 flex items-center justify-center border border-white/20 shadow-lg hover:scale-105 transition"
                        title={`Abrir QR Code de pagamento do ${plan.name}`}
                      >
                        {!hasCardQrError ? (
                          <img
                            src={plan.qrUrl}
                            alt={`QR Code para pagar ${plan.name}`}
                            className="w-full h-full object-contain"
                            onError={() =>
                              setQrErrors((prev) => ({ ...prev, [plan.id]: true }))
                            }
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-700 gap-1">
                            <QrCode className="w-8 h-8" />
                            <span className="text-[10px] font-bold leading-tight">
                              Abrir QR Code
                            </span>
                          </div>
                        )}
                      </a>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-3">
                  <div
                    className={`w-full py-2.5 rounded-xl text-center text-xs font-extrabold uppercase tracking-wider border transition ${
                      isSelected
                        ? 'bg-brand-green/15 border-brand-green text-brand-green'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {isCurrentAcquiredPlan
                      ? 'Plano já adquirido'
                      : isSelected
                        ? 'Plano selecionado • QR Code ativo'
                        : 'Selecionar plano'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-[#0D131F] border border-white/10 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <a
              href={activePlan.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-36 h-36 rounded-xl bg-white p-2.5 flex items-center justify-center shrink-0 border border-white/15 shadow-lg hover:scale-105 transition"
              title={`Abrir link de pagamento do ${activePlan.name}`}
            >
              {!bannerQrError ? (
                <img
                  src={activePlan.qrUrl}
                  alt={`QR Code do ${activePlan.name}`}
                  className="w-full h-full object-contain"
                  onError={() => setBannerQrError(true)}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-700 gap-1">
                  <QrCode className="w-10 h-10" />
                  <span className="text-[10px] font-bold text-center leading-tight">
                    QR Code indisponível no momento
                  </span>
                </div>
              )}
            </a>

            <div className="space-y-2 max-w-md">
              <p className="text-xs font-extrabold uppercase tracking-wider text-brand-green">
                QR Code • {activePlan.name} (R$ {activePlan.price})
              </p>
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                Escaneie o QR Code na plataforma
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {alreadyAcquired ? (
                  <>
                    Se quiser, pode desconsiderar esta mensagem seja tiver para{' '}
                    <button
                      type="button"
                      onClick={() => onConfirmAcquiredPlan(activePlan)}
                      className="inline-flex items-center gap-1 font-extrabold text-brand-green underline underline-offset-4 hover:text-emerald-300 transition cursor-pointer"
                    >
                      <span>clique aqui e entrar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    .
                  </>
                ) : (
                  'Aponte a câmera do seu celular para o QR Code ao lado ou clique no botão ao lado para prosseguir direto para os canais.'
                )}
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto flex flex-col items-stretch md:items-end gap-2 shrink-0">
            {alreadyAcquired ? (
              <button
                type="button"
                onClick={() => onConfirmAcquiredPlan(activePlan)}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-brand-green to-emerald-400 text-black font-black text-sm hover:brightness-110 transition shadow-lg shadow-brand-green/25 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Clique aqui e entrar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onContinueFreeTrial(activePlan)}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-brand-green to-emerald-400 text-black font-black text-sm hover:brightness-110 transition shadow-lg shadow-brand-green/25 cursor-pointer"
              >
                <span>Continuar meu 7 dias Grátis sem pagar</span>
              </button>
            )}

            <span className="text-[11px] text-slate-400 text-center md:text-right">
              Plano escolhido: <strong className="text-white">{activePlan.name}</strong> — R$ {activePlan.price}/mês
            </span>
          </div>
        </div>
      </div>

      <footer className="max-w-5xl w-full mx-auto pt-8 text-center text-[11px] text-slate-500">
        BrasilPlay IPTV • {alreadyAcquired ? 'Assinatura ativa' : 'Teste gratuito de 7 dias sem cobrança imediata'}
      </footer>
    </div>
  );
}

export default function App() {

  // Força o protocolo HTTP:// quando hospedado no GitHub Pages (github.io)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.location.hostname.endsWith('github.io') &&
      window.location.protocol === 'https:'
    ) {
      window.location.replace(
        window.location.href.replace(/^https:/i, 'http:')
      );
    }
  }, []);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [customChannels, setCustomChannels] = useState(() => readStorageArray(STORAGE_KEY_CUSTOM));
  const [favorites, setFavorites] = useState(() => readStorageArray(STORAGE_KEY_FAVS));
  const [votes, setVotes] = useState(() => readStorageVotes());

  const [savedPlan, setSavedPlan] = useState(() => readSavedPlan());
  const [selectedPlanId, setSelectedPlanId] = useState(() => readSavedPlan()?.planId || 'familia');
  const [showPlanScreenOnLogin, setShowPlanScreenOnLogin] = useState(false);

  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const sidebarResultsRef = useRef(null);
  const syncTimerRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setAuthLoading(false);
        setShowPlanScreenOnLogin(true);

        // Estratégia Stale-While-Revalidate: carrega do cache instantaneamente
        const cachedProfile = getCachedUserProfile(currentUser.uid);
        if (cachedProfile) {
          if (Array.isArray(cachedProfile.customChannels)) {
            setCustomChannels(cachedProfile.customChannels);
          }
          if (Array.isArray(cachedProfile.favorites)) {
            setFavorites(cachedProfile.favorites);
          }
          if (cachedProfile.selectedPlan?.planId) {
            setSavedPlan(cachedProfile.selectedPlan);
            setSelectedPlanId(cachedProfile.selectedPlan.planId);
            writeSavedPlan(cachedProfile.selectedPlan);
          }
          setChannelsLoading(false);
        } else {
          setChannelsLoading(true);
        }

        // Revalida em segundo plano com o Firestore apenas se necessário
        try {
          const snap = await getDoc(doc(db, 'users', currentUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            setCachedUserProfile(currentUser.uid, data);
            if (Array.isArray(data.customChannels)) setCustomChannels(data.customChannels);
            if (Array.isArray(data.favorites)) setFavorites(data.favorites);
            if (data.selectedPlan?.planId) {
              setSavedPlan(data.selectedPlan);
              setSelectedPlanId(data.selectedPlan.planId);
              writeSavedPlan(data.selectedPlan);
            }
          }
        } catch (err) {
          console.error('Erro ao carregar dados do usuário:', err);
        } finally {
          setChannelsLoading(false);
        }
      } else {
        setUser(null);
        setShowPlanScreenOnLogin(false);
        setChannelsLoading(false);
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sincroniza no Firestore com debounce de 800ms + atualiza cache local imediatamente
  useEffect(() => {
    if (!user || channelsLoading) return;

    const currentCached = getCachedUserProfile(user.uid) || {};
    setCachedUserProfile(user.uid, {
      ...currentCached,
      customChannels,
      favorites,
      selectedPlan: savedPlan || currentCached.selectedPlan
    });

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      setDoc(
        doc(db, 'users', user.uid),
        { customChannels, favorites },
        { merge: true }
      ).catch((err) => console.error('Erro ao sincronizar no banco:', err));
    }, 800);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [customChannels, favorites, savedPlan, user, channelsLoading]);

  useEffect(() => {
    writeStorageVotes(votes);
  }, [votes]);

  const handleVote = useCallback((id, type, e) => {
    e?.stopPropagation();
    setVotes((prev) => {
      const current = prev[id];
      if (current === type) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: type };
    });
  }, []);

  const handleContinueFreeTrial = useCallback(
    (plan) => {
      const planRecord = {
        planId: plan.id,
        planName: plan.name,
        price: plan.price,
        trialDays: 7,
        acquired: true,
        status: 'active',
        startedAt: new Date().toISOString()
      };
      setSavedPlan(planRecord);
      setSelectedPlanId(plan.id);
      setShowPlanScreenOnLogin(false);
      writeSavedPlan(planRecord);

      if (user) {
        const currentCached = getCachedUserProfile(user.uid) || {};
        setCachedUserProfile(user.uid, { ...currentCached, selectedPlan: planRecord });
        setDoc(
          doc(db, 'users', user.uid),
          { selectedPlan: planRecord },
          { merge: true }
        ).catch((err) => console.error('Erro ao salvar plano:', err));
      }
    },
    [user]
  );

  const handleConfirmAcquiredPlan = useCallback(
    (plan) => {
      const planRecord = {
        ...(savedPlan || {}),
        planId: plan.id,
        planName: plan.name,
        price: plan.price,
        acquired: true,
        status: 'active',
        updatedAt: new Date().toISOString()
      };
      setSavedPlan(planRecord);
      setSelectedPlanId(plan.id);
      setShowPlanScreenOnLogin(false);
      writeSavedPlan(planRecord);

      if (user) {
        const currentCached = getCachedUserProfile(user.uid) || {};
        setCachedUserProfile(user.uid, { ...currentCached, selectedPlan: planRecord });
        setDoc(
          doc(db, 'users', user.uid),
          { selectedPlan: planRecord },
          { merge: true }
        ).catch((err) => console.error('Erro ao atualizar plano:', err));
      }
    },
    [savedPlan, user]
  );

  const handleSignOut = useCallback(() => {
    if (user?.uid) {
      clearCachedUserProfile(user.uid);
    }
    setShowPlanScreenOnLogin(false);
    signOut(auth);
  }, [user?.uid]);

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

  // Pré-carrega os logos dos primeiros canais no cache do navegador para exibição instantânea
  useEffect(() => {
    preloadChannelLogos(allChannels, 24);
  }, [allChannels]);

  // Limpa cache de busca quando a lista de canais ou favoritos muda
  useEffect(() => {
    memoryCache.searchResults.clear();
  }, [allChannels, favorites]);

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

  const [activeChannelId, setActiveChannelId] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_LAST_CHANNEL) || allChannels[0]?.id || null;
    } catch {
      return allChannels[0]?.id ?? null;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Salva o último canal assistido no cache local
  useEffect(() => {
    if (!activeChannelId) return;
    try {
      localStorage.setItem(STORAGE_KEY_LAST_CHANNEL, String(activeChannelId));
    } catch {
      // ignora erro de cota
    }
  }, [activeChannelId]);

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

  const handleSearchChange = useCallback((value) => {
    setSearchQuery(value);
    if (value.trim().length > 0) {
      setIsTheaterMode(false);
    }
  }, []);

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

  const filteredChannels = useMemo(() => {
    const cacheKey = `${deferredSearchQuery.trim().toLowerCase()}|${selectedCategory}|${showFavoritesOnly ? 1 : 0}`;
    if (memoryCache.searchResults.has(cacheKey)) {
      return memoryCache.searchResults.get(cacheKey);
    }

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

    const finalChannels = results.map((r) => r.channel);

    // Armazena no cache LRU simples em memória
    if (memoryCache.searchResults.size >= SEARCH_CACHE_MAX_ENTRIES) {
      const oldestKey = memoryCache.searchResults.keys().next().value;
      memoryCache.searchResults.delete(oldestKey);
    }
    memoryCache.searchResults.set(cacheKey, finalChannels);

    return finalChannels;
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

  useEffect(() => {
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
  }, [handlePrevNext, isModalOpen]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && filteredChannels.length > 0) {
      handleSelectChannel(filteredChannels[0], true);
      e.target.blur();
    } else if (e.key === 'Escape') {
      handleSearchChange('');
      e.target.blur();
    }
  };

  if (authLoading || channelsLoading) {
    return (
      <div className="min-h-screen bg-[#070A10] flex flex-col items-center justify-center gap-4 text-slate-100 px-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20">
          <Tv className="w-8 h-8 text-black stroke-[2.5]" />
        </div>
        <div className="flex items-center gap-2.5 text-brand-green">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm font-bold tracking-wide">
            {channelsLoading ? 'Carregando seus canais...' : 'Verificando sua sessão...'}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          Brasil<span className="text-brand-green font-semibold">Play</span> IPTV
        </p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (showPlanScreenOnLogin || !savedPlan) {
    return (
      <PlanSelectionScreen
        userEmail={user.email}
        selectedPlanId={selectedPlanId}
        savedPlan={savedPlan}
        onSelectPlan={setSelectedPlanId}
        onConfirmAcquiredPlan={handleConfirmAcquiredPlan}
        onContinueFreeTrial={handleContinueFreeTrial}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col font-sans selection:bg-brand-green selection:text-black">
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

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-white/10 bg-white/5 text-slate-300 hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-400 transition"
              title={`Sair (${user.email})`}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-[1600px] w-full mx-auto flex">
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

        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-6">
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

          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className={`${isTheaterMode ? 'xl:col-span-12' : 'xl:col-span-8'} relative transition-all`}>
              <div className="rounded-xl overflow-hidden bg-black border border-white/10 shadow-2xl shadow-black/60">
                <UniversalPlayer key={activeChannel?.id || 'empty'} channel={activeChannel} />
              </div>

              <PlayerFooterBar
                channel={activeChannel}
                voteState={activeChannel ? votes[activeChannel.id] : null}
                onVote={handleVote}
                isTheaterMode={isTheaterMode}
                onToggleTheater={() => setIsTheaterMode((v) => !v)}
              />
            </div>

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
                    voteState={votes[ch.id]}
                    onSelect={handleSelectChannel}
                    onToggleFavorite={toggleFavorite}
                    onDeleteCustom={handleDeleteCustom}
                    onVote={handleVote}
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

      <AddChannelModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddChannel={handleAddChannel}
        onImportChannels={handleImportChannels}
      />
    </div>
  );
}
