import React, { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue } from 'react';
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
  CornerDownLeft
} from 'lucide-react';
import UniversalPlayer from './components/UniversalPlayer';
import AddChannelModal from './components/AddChannelModal';
import { DEFAULT_CHANNELS, CATEGORIES } from './data/defaultChannels';

const STORAGE_KEY_CUSTOM = 'brasilplay_custom_channels_v1';
const STORAGE_KEY_FAVS = 'brasilplay_favorite_ids_v1';

// Normaliza texto: remove acentos, converte para minúsculas e limpa espaços extras
const normalizeText = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// Extrai frases exatas entre aspas e palavras individuais da busca
const parseSearchQuery = (rawQuery) => {
  const normalized = normalizeText(rawQuery);
  if (!normalized) return { exactPhrases: [], terms: [], rawNormalized: '' };

  const exactPhrases = [];
  const remaining = normalized.replace(/"([^"]+)"/g, (_, phrase) => {
    const clean = phrase.trim();
    if (clean) exactPhrases.push(clean);
    return ' ';
  });

  const terms = remaining
    .split(' ')
    .map((t) => t.trim())
    .filter(Boolean);

  return { exactPhrases, terms, rawNormalized: normalized };
};

// Mapeia ícones para as categorias no estilo portal (CXTV)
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

// Componente de Logo da Emissora com fallback automático (evita ícone quebrado)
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

// Card memoizado para evitar re-renderizações desnecessárias na grade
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
      onClick={() => onSelect(ch, true)}
      className={`group rounded-xl overflow-hidden bg-[#0D131F] border cursor-pointer transition-all duration-200 flex flex-col hover:-translate-y-0.5 hover:border-brand-green/50 ${
        isActive
          ? 'border-brand-green ring-1 ring-brand-green/60 shadow-lg shadow-brand-green/10'
          : 'border-white/10'
      }`}
    >
      {/* Thumbnail / Logo do Canal */}
      <div className="aspect-video bg-gradient-to-br from-[#06090E] to-[#111827] relative flex items-center justify-center p-4 overflow-hidden">
        <ChannelLogo
          src={ch.logo}
          alt={ch.name}
          className="max-h-14 max-w-[75%] object-contain group-hover:scale-105 transition duration-300"
          iconClassName="w-8 h-8 text-brand-green/80"
        />

        {/* Selo AO VIVO */}
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600/95 text-white text-[9px] font-extrabold uppercase tracking-wider shadow">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          AO VIVO
        </span>

        {/* Qualidade */}
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-brand-yellow text-[9px] font-bold uppercase border border-white/10">
          {ch.quality || 'HD'}
        </span>

        {/* Overlay de Play no Hover */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-brand-green text-black flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 fill-black ml-0.5" />
          </div>
        </div>

        {/* Ações Rápidas (Favorito / Excluir) */}
        <div className="absolute top-1.5 right-1.5 flex items-center gap-1 z-10">
          <button
            onClick={(e) => onToggleFavorite(ch.id, e)}
            className="p-1.5 rounded-md bg-black/60 hover:bg-black text-white transition"
            title={isFav ? 'Remover dos favoritos' : 'Favoritar'}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
          {ch.isCustom && (
            <button
              onClick={(e) => onDeleteCustom(ch.id, e)}
              className="p-1.5 rounded-md bg-black/60 hover:bg-red-600 text-white transition"
              title="Remover canal personalizado"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Info do Card */}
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
  const [customChannels, setCustomChannels] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOM);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FAVS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const desktopSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const sidebarResultsRef = useRef(null);

  const allChannels = useMemo(() => {
    return [...customChannels, ...DEFAULT_CHANNELS];
  }, [customChannels]);

  // Pré-indexação dos canais para busca instantânea
  const indexedChannels = useMemo(() => {
    return allChannels.map((ch) => {
      const normName = normalizeText(ch.name);
      const normCategory = normalizeText(ch.category);
      const normDesc = normalizeText(ch.description);
      const normQuality = normalizeText(ch.quality);
      const normUrl = normalizeText(ch.url);
      return {
        channel: ch,
        normName,
        normCategory,
        normDesc,
        searchableText: [normName, normCategory, normDesc, normQuality, normUrl]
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
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [allChannels, customChannels.length]);

  const [activeChannel, setActiveChannel] = useState(allChannels[0] || null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Atualiza a busca, garantindo que o painel lateral esteja visível
  const handleSearchChange = useCallback((value) => {
    setSearchQuery(value);
    if (value.trim().length > 0) {
      setIsTheaterMode(false);
    }
  }, []);

  // Volta a rolagem dos Resultados da Busca lateral para o topo ao pesquisar
  useEffect(() => {
    if (sidebarResultsRef.current) {
      sidebarResultsRef.current.scrollTop = 0;
    }
  }, [deferredSearchQuery, selectedCategory, showFavoritesOnly]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM, JSON.stringify(customChannels));
    } catch (e) {
      console.error('Erro ao salvar canais:', e);
    }
  }, [customChannels]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(favorites));
    } catch (e) {
      console.error('Erro ao salvar favoritos:', e);
    }
  }, [favorites]);

  const toggleFavorite = useCallback((id, e) => {
    e?.stopPropagation();
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleAddChannel = useCallback((channel) => {
    setCustomChannels((prev) => [channel, ...prev]);
    setActiveChannel(channel);
  }, []);

  const handleImportChannels = useCallback((imported) => {
    setCustomChannels((prev) => [...imported, ...prev]);
    if (imported.length > 0) setActiveChannel(imported[0]);
  }, []);

  const handleDeleteCustom = useCallback(
    (id, e) => {
      e.stopPropagation();
      setCustomChannels((prev) => prev.filter((c) => c.id !== id));
      setActiveChannel((current) => {
        if (current?.id === id) {
          const remaining = allChannels.filter((c) => c.id !== id);
          return remaining[0] || null;
        }
        return current;
      });
    },
    [allChannels]
  );

  // Busca da barra superior: quando o usuário digita, pesquisa em TODOS os canais
  const filteredChannels = useMemo(() => {
    const { exactPhrases, terms, rawNormalized } = parseSearchQuery(deferredSearchQuery);
    const isSearching = rawNormalized.length > 0;
    const cleanFullQuery = [...exactPhrases, ...terms].join(' ').trim();
    const normSelectedCategory = normalizeText(selectedCategory);

    const results = [];

    for (let i = 0; i < indexedChannels.length; i++) {
      const item = indexedChannels[i];
      const { channel, searchableText, normName, normCategory, normDesc } = item;

      // Só restringe por categoria/favoritos quando NÃO estiver digitando uma busca
      if (!isSearching) {
        const matchesCategory =
          selectedCategory === 'Todos' ||
          (selectedCategory === 'Meus Canais'
            ? Boolean(channel.isCustom)
            : normCategory === normSelectedCategory);

        if (!matchesCategory) continue;
        if (showFavoritesOnly && !favoritesSet.has(channel.id)) continue;

        results.push({ channel, score: 0 });
        continue;
      }

      let ok = true;
      for (let p = 0; p < exactPhrases.length; p++) {
        if (!searchableText.includes(exactPhrases[p])) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      for (let t = 0; t < terms.length; t++) {
        if (!searchableText.includes(terms[t])) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      let score = 0;
      if (normName === cleanFullQuery) score += 100;
      else if (normName.startsWith(cleanFullQuery)) score += 60;
      else if (normName.includes(cleanFullQuery)) score += 40;
      if (normCategory.includes(cleanFullQuery)) score += 20;
      if (normDesc.includes(cleanFullQuery)) score += 10;

      results.push({ channel, score });
    }

    if (isSearching) {
      results.sort((a, b) => b.score - a.score);
    }

    return results.map((r) => r.channel);
  }, [indexedChannels, deferredSearchQuery, selectedCategory, showFavoritesOnly, favoritesSet]);

  const resultsHeading = useMemo(() => {
    const trimmedQuery = deferredSearchQuery.trim();
    const normCategory = normalizeText(selectedCategory);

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
    return `Resultados para ${normCategory}`;
  }, [deferredSearchQuery, selectedCategory, showFavoritesOnly]);

  const handleSelectChannel = useCallback((ch, scrollToTop = false) => {
    setActiveChannel(ch);
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handlePrevNext = useCallback(
    (direction) => {
      if (!filteredChannels.length || !activeChannel) return;
      const currentIndex = filteredChannels.findIndex((c) => c.id === activeChannel.id);
      if (currentIndex === -1) {
        setActiveChannel(filteredChannels[0]);
        return;
      }
      const nextIndex = (currentIndex + direction + filteredChannels.length) % filteredChannels.length;
      setActiveChannel(filteredChannels[nextIndex]);
    },
    [filteredChannels, activeChannel]
  );

  // Atalhos globais de teclado: "/" ou Ctrl+K busca | ← / → zapping rápido
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;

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

  const handleShare = useCallback(() => {
    if (!activeChannel) return;
    const shareText = `Assista ${activeChannel.name} ao vivo no BrasilPlay IPTV: ${window.location.href}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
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

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 flex flex-col font-sans selection:bg-brand-green selection:text-black">
      {/* Topbar Oficial estilo Portal TV */}
      <header className="sticky top-0 z-40 h-16 bg-[#0B0F17]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-[1600px] mx-auto px-4 h-full flex items-center justify-between gap-4">
          {/* Esquerda: Menu Mobile + Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
              aria-label="Abrir categorias"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div
              onClick={() => {
                setSelectedCategory('Todos');
                setShowFavoritesOnly(false);
                handleSearchChange('');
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

          {/* Centro: Busca Global exibida nos Resultados da Busca lateral */}
          <div className="flex-1 max-w-xl relative hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={desktopSearchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder='Pesquisar canal (pressione "/" ou Ctrl+K)...'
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

          {/* Direita: Status + Ações */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-white">{allChannels.length}</span>
              <span>canais online</span>
            </div>

            <button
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
                <span className="px-1.5 py-0.2 rounded bg-white/10 text-[10px]">
                  {favorites.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-xs hover:brightness-110 transition shadow-md shadow-brand-green/20"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              <span className="hidden sm:inline">Adicionar Canal / M3U</span>
              <span className="sm:hidden">Adicionar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Corpo Principal: Sidebar de Categorias + Conteúdo */}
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
                    <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-brand-green' : 'text-slate-400'}`} />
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

          {/* Mini Rodapé da Sidebar */}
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

        {/* Drawer Mobile de Categorias */}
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

        {/* Área de Conteúdo Principal */}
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
              placeholder='Pesquisar canal, "frase exata"...'
              className="w-full pl-10 pr-20 py-2.5 rounded-lg bg-[#121826] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Limpar
              </button>
            )}
          </div>

          {/* Seção do Player + Resultados da Busca Lateral */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Coluna do Player */}
            <div className={`${isTheaterMode ? 'xl:col-span-12' : 'xl:col-span-8'} space-y-3 transition-all`}>
              <div className="rounded-xl overflow-hidden bg-black border border-white/10 shadow-2xl shadow-black/60">
                <UniversalPlayer channel={activeChannel} />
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

                  {/* Controles Profissionais */}
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      onClick={() => handlePrevNext(-1)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition"
                      title="Canal anterior (←)"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handlePrevNext(1)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition"
                      title="Próximo canal (→)"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <button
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

            {/* Coluna Lateral: Resultados da Busca (logo em caixa abaixo da escrita para transmitir) */}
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
                        {/* Parte superior: escrita da emissora */}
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

                        {/* Caixa abaixo da escrita: logo clicável para transmitir a emissora */}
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
                      Nenhum canal encontrado para "{searchQuery}".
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

          {/* Grade Completa de Canais estilo CXTV */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-1 h-5 rounded-full bg-brand-green" />
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {resultsHeading}
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                  {filteredChannels.length}
                </span>
              </div>
              <button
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