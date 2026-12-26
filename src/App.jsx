import React, { useState, useEffect, useMemo } from 'react';
import {
  Tv,
  Search,
  Plus,
  Heart,
  Trash2,
  Radio,
  ShieldCheck,
  Sparkles,
  Globe,
  Play,
  Layers
} from 'lucide-react';
import UniversalPlayer from './components/UniversalPlayer';
import AddChannelModal from './components/AddChannelModal';
import { DEFAULT_CHANNELS, CATEGORIES } from './data/defaultChannels';

const STORAGE_KEY_CUSTOM = 'brasilplay_custom_channels_v1';
const STORAGE_KEY_FAVS = 'brasilplay_favorite_ids_v1';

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

  const allChannels = useMemo(() => {
    return [...customChannels, ...DEFAULT_CHANNELS];
  }, [customChannels]);

  const [activeChannel, setActiveChannel] = useState(allChannels[0] || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const toggleFavorite = (id, e) => {
    e.stopPropagation();
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddChannel = (channel) => {
    setCustomChannels((prev) => [channel, ...prev]);
    setActiveChannel(channel);
  };

  const handleImportChannels = (imported) => {
    setCustomChannels((prev) => [...imported, ...prev]);
    if (imported.length > 0) setActiveChannel(imported[0]);
  };

  const handleDeleteCustom = (id, e) => {
    e.stopPropagation();
    setCustomChannels((prev) => prev.filter((c) => c.id !== id));
    if (activeChannel?.id === id) {
      const remaining = allChannels.filter((c) => c.id !== id);
      setActiveChannel(remaining[0] || null);
    }
  };

  const filteredChannels = useMemo(() => {
    return allChannels.filter((ch) => {
      const matchesSearch =
        ch.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ch.category || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategory === 'Todos' ||
        (selectedCategory === 'Meus Canais' ? ch.isCustom : ch.category === selectedCategory);
      const matchesFav = !showFavoritesOnly || favorites.includes(ch.id);
      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [allChannels, searchQuery, selectedCategory, showFavoritesOnly, favorites]);

  return (
    <div className="min-h-screen bg-[#080B11] text-white flex flex-col">
      {/* Header Oficial */}
      <header className="sticky top-0 z-40 glass-panel border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-green to-brand-yellow flex items-center justify-center shadow-lg shadow-brand-green/20">
              <Tv className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white">
                Brasil<span className="text-brand-green">Play</span>
              </span>
              <span className="ml-1.5 text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-brand-yellow/15 text-brand-yellow border border-brand-yellow/30">
                IPTV Oficial
              </span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-md relative hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar canais ao vivo ou categorias..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0D121D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowFavoritesOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                showFavoritesOnly
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-rose-400' : ''}`} />
              <span className="hidden sm:inline">Favoritos</span>
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-lg shadow-brand-green/20"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              Adicionar Canal
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Search Mobile */}
        <div className="md:hidden relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar canais ao vivo..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D121D] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green"
          />
        </div>

        {/* Hero Player + Active Channel Info */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <UniversalPlayer channel={activeChannel} />

            {activeChannel && (
              <div className="rounded-2xl glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-[#080B11] border border-white/10 flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                    {activeChannel.logo ? (
                      <img
                        src={activeChannel.logo}
                        alt={activeChannel.name}
                        className="w-full h-full object-contain"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <Radio className="w-6 h-6 text-brand-green" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-xl font-extrabold text-white">{activeChannel.name}</h1>
                      <span className="px-2 py-0.5 rounded-md bg-brand-green/15 text-brand-green text-xs font-bold">
                        {activeChannel.category}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">{activeChannel.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={(e) => toggleFavorite(activeChannel.id, e)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold transition"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favorites.includes(activeChannel.id)
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-slate-300'
                      }`}
                    />
                    {favorites.includes(activeChannel.id) ? 'Favoritado' : 'Favoritar'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Lateral Quick Guide */}
          <aside className="lg:col-span-4 rounded-2xl glass-panel p-4 flex flex-col max-h-[540px]">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-green" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                  Guia Rápido ({filteredChannels.length})
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">Canais Abertos</span>
            </div>

            <div className="space-y-2 overflow-y-auto pr-1 flex-1">
              {filteredChannels.map((ch) => {
                const isActive = activeChannel?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    onClick={() => setActiveChannel(ch)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition ${
                      isActive
                        ? 'bg-brand-green/15 border-brand-green/50 shadow-md shadow-brand-green/10'
                        : 'bg-[#0C111B]/70 border-white/5 hover:border-white/20 hover:bg-white/5'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-lg bg-[#080B11] border border-white/10 flex items-center justify-center shrink-0 p-1 overflow-hidden">
                      {ch.logo ? (
                        <img
                          src={ch.logo}
                          alt={ch.name}
                          className="w-full h-full object-contain"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <Tv className="w-4 h-4 text-brand-green" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-bold truncate ${isActive ? 'text-brand-green' : 'text-white'}`}>
                        {ch.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] font-semibold text-slate-400 truncate">
                          {ch.category}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-white/10 text-brand-yellow">
                          {ch.quality || 'HD'}
                        </span>
                      </div>
                    </div>
                    {isActive && <Play className="w-4 h-4 text-brand-green fill-brand-green shrink-0" />}
                  </button>
                );
              })}

              {filteredChannels.length === 0 && (
                <div className="py-10 text-center text-slate-500 text-sm">
                  Nenhum canal encontrado para este filtro.
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* Categorias Pills */}
        <section className="flex items-center gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                selectedCategory === cat
                  ? 'bg-brand-green text-black border-brand-green shadow-md shadow-brand-green/20'
                  : 'bg-[#111622] text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </section>

        {/* Grade Completa de Canais */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-yellow" />
              Grade Oficial de Canais
            </h2>
            <button
              onClick={() => setIsModalOpen(true)}
              className="text-xs font-bold text-brand-green hover:underline"
            >
              + Adicionar canal ou lista M3U
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredChannels.map((ch) => {
              const isActive = activeChannel?.id === ch.id;
              const isFav = favorites.includes(ch.id);
              return (
                <div
                  key={ch.id}
                  onClick={() => {
                    setActiveChannel(ch);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`glass-card rounded-2xl p-4 cursor-pointer relative flex flex-col justify-between ${
                    isActive ? 'ring-2 ring-brand-green/70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-12 h-12 rounded-xl bg-[#080B11] border border-white/10 flex items-center justify-center p-1.5 overflow-hidden">
                      {ch.logo ? (
                        <img
                          src={ch.logo}
                          alt={ch.name}
                          className="w-full h-full object-contain"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      ) : (
                        <Radio className="w-5 h-5 text-brand-green" />
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => toggleFavorite(ch.id, e)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 transition"
                        title="Favoritar"
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>
                      {ch.isCustom && (
                        <button
                          onClick={(e) => handleDeleteCustom(ch.id, e)}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition"
                          title="Remover canal personalizado"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-white text-base truncate">{ch.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1 min-h-[2rem]">
                      {ch.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-brand-green">{ch.category}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-brand-yellow uppercase">
                      {ch.quality || 'HD'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer Oficial */}
      <footer className="mt-12 border-t border-white/10 bg-[#06090E] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-green" />
            <span>
              <strong className="text-white">BrasilPlay IPTV</strong> — Plataforma Oficial de Canais Abertos
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-brand-yellow" />
              Suporte Universal (HLS, MP4, YouTube, Vimeo, Twitch, M3U)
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
