import React, { useEffect, useMemo, useState } from 'react';
import {
  Film,
  Globe,
  Play,
  Plus,
  Radio,
  Search,
  Trash2,
  Tv,
  Youtube,
} from 'lucide-react';
import { defaultChannels } from './data/defaultChannels';
import UniversalPlayer from './components/UniversalPlayer';
import AddChannelModal from './components/AddChannelModal';
import { detectVideoType, getFormatLabel } from './utils/videoUtils';

const STORAGE_KEY = 'brasilplay_iptv_channels_v1';

function TypeIcon({ type }) {
  if (type === 'youtube') return <Youtube className="h-3.5 w-3.5 text-red-400" />;
  if (type === 'mp4') return <Film className="h-3.5 w-3.5 text-amber-400" />;
  return <Radio className="h-3.5 w-3.5 text-emerald-400" />;
}

export default function App() {
  const [channels, setChannels] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignora erro de localStorage
    }
    return defaultChannels;
  });

  const [selectedId, setSelectedId] = useState(() => channels[0]?.id || null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [quickUrl, setQuickUrl] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(channels));
    } catch {
      // ignora erro de cota
    }
  }, [channels]);

  const categories = useMemo(() => {
    const unique = new Set(channels.map((c) => c.category || 'Outros'));
    return ['Todos', ...Array.from(unique)];
  }, [channels]);

  const filteredChannels = useMemo(() => {
    return channels.filter((c) => {
      const matchCat = activeCategory === 'Todos' || (c.category || 'Outros') === activeCategory;
      const matchSearch =
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.url.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [channels, activeCategory, searchTerm]);

  const currentChannel = useMemo(
    () => channels.find((c) => c.id === selectedId) || channels[0] || null,
    [channels, selectedId]
  );

  const handleAddChannel = (newChannel) => {
    setChannels((prev) => [newChannel, ...prev]);
    setSelectedId(newChannel.id);
  };

  const handleImportPlaylist = (imported) => {
    setChannels((prev) => [...imported, ...prev]);
    if (imported[0]) setSelectedId(imported[0].id);
  };

  const handleDeleteChannel = (id, e) => {
    e.stopPropagation();
    setChannels((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      if (selectedId === id) {
        setSelectedId(updated[0]?.id || null);
      }
      return updated;
    });
  };

  const handleQuickPlay = (e) => {
    e.preventDefault();
    if (!quickUrl.trim()) return;
    const type = detectVideoType(quickUrl);
    const channel = {
      id: `quick-${Date.now()}`,
      name: `Reprodução Rápida (${getFormatLabel(type)})`,
      category: 'Rápido',
      type: type === 'm3u_playlist' ? 'hls' : type,
      url: quickUrl.trim(),
      logo: '',
      description: 'Link inserido na barra rápida do BrasilPlay.'
    };
    handleAddChannel(channel);
    setQuickUrl('');
  };

  return (
    <div className="min-h-screen bg-[#0a0f18] text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0a0f18]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#009c3b] to-[#ffdf00] text-[#002776] shadow-lg shadow-emerald-900/40">
              <Tv className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                Brasil<span className="text-emerald-400">Play</span>{' '}
                <span className="text-yellow-400">IPTV</span>
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                M3U8 • HLS • MP4 • M3U • YouTube
              </p>
            </div>
          </div>

          {/* Barra rápida para tocar qualquer link */}
          <form onSubmit={handleQuickPlay} className="flex flex-1 max-w-md items-center gap-2">
            <input
              type="text"
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              placeholder="Cole um link M3U8, HLS, MP4 ou YouTube..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <Play className="h-4 w-4 fill-current" />
              Play
            </button>
          </form>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <Plus className="h-4 w-4" />
            Adicionar / M3U
          </button>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-12">
        {/* Área do Player */}
        <section className="space-y-4 lg:col-span-8">
          <UniversalPlayer channel={currentChannel} />

          {currentChannel && (
            <div className="rounded-2xl border border-slate-800/80 bg-[#111827]/80 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                      <TypeIcon type={currentChannel.type} />
                      {getFormatLabel(currentChannel.type)}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                      {currentChannel.category || 'Geral'}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white">{currentChannel.name}</h2>
                  {currentChannel.description && (
                    <p className="mt-1 text-sm text-slate-400">{currentChannel.description}</p>
                  )}
                </div>

                <a
                  href={currentChannel.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Abrir origem
                </a>
              </div>
            </div>
          )}
        </section>

        {/* Lista de Canais */}
        <aside className="flex h-[calc(100vh-140px)] flex-col rounded-2xl border border-slate-800/80 bg-[#111827]/70 p-4 lg:col-span-4 lg:sticky lg:top-20">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Lista de Canais{' '}
              <span className="ml-1 rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                {filteredChannels.length}
              </span>
            </h3>
          </div>

          {/* Busca */}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar canal ou URL..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Filtro por categoria */}
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  activeCategory === cat
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Itens */}
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredChannels.map((ch) => {
              const isActive = currentChannel?.id === ch.id;
              return (
                <div
                  key={ch.id}
                  onClick={() => setSelectedId(ch.id)}
                  className={`group flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                    isActive
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-800">
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <Tv className="h-5 w-5 text-slate-500" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-semibold ${
                        isActive ? 'text-emerald-300' : 'text-slate-200'
                      }`}
                    >
                      {ch.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <TypeIcon type={ch.type} />
                        {getFormatLabel(ch.type)}
                      </span>
                      <span className="truncate">• {ch.category}</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleDeleteChannel(ch.id, e)}
                    title="Remover canal"
                    className="rounded-lg p-1.5 text-slate-500 opacity-0 transition hover:bg-red-500/20 hover:text-red-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}

            {filteredChannels.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">
                Nenhum canal encontrado para esta busca.
              </p>
            )}
          </div>
        </aside>
      </main>

      <AddChannelModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddChannel={handleAddChannel}
        onImportPlaylist={handleImportPlaylist}
      />
    </div>
  );
}
