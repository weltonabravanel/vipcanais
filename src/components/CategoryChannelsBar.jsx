import React from 'react';
import { Search, Tv, FolderOpen, X } from 'lucide-react';

export default function CategoryChannelsBar({
  channels,
  categoriesWithCounts,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  activeChannelId,
  onSelectChannel,
  onRemoveChannel,
}) {
  // Garante que apenas os canais da categoria ativa (e do filtro de busca) sejam renderizados
  const visibleChannels = channels.filter((ch) => {
    const chCat = (ch.category || 'Meus Canais').trim();
    const matchesCat = selectedCategory === 'Todas' || chCat === selectedCategory;
    if (!matchesCat) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      ch.name.toLowerCase().includes(q) ||
      chCat.toLowerCase().includes(q) ||
      (ch.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="mt-6 rounded-2xl bg-[#111622] border border-white/10 p-5 space-y-5">
      {/* Cabeçalho + Busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FolderOpen className="w-5 h-5 text-brand-green" />
          <div>
            <h3 className="text-base font-bold text-white">Canais por Categoria</h3>
            <p className="text-xs text-slate-400">
              Exibindo <span className="text-brand-green font-semibold">{visibleChannels.length}</span>{' '}
              {visibleChannels.length === 1 ? 'canal' : 'canais'} em{' '}
              <span className="text-white font-semibold">{selectedCategory}</span>
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar canal ou seção..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#080B11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Abas de Categorias com contagem exata */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onSelectCategory('Todas')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-2 ${
            selectedCategory === 'Todas'
              ? 'bg-brand-green text-black border-brand-green'
              : 'bg-[#080B11] text-slate-300 border-white/10 hover:border-white/25'
          }`}
        >
          <span>Todas</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
              selectedCategory === 'Todas' ? 'bg-black/15 text-black' : 'bg-white/10 text-slate-200'
            }`}
          >
            {channels.length}
          </span>
        </button>

        {categoriesWithCounts.map(({ category, count }) => {
          const isSelected = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-2 ${
                isSelected
                  ? 'bg-brand-green text-black border-brand-green'
                  : 'bg-[#080B11] text-slate-300 border-white/10 hover:border-white/25'
              }`}
            >
              <span>{category}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                  isSelected ? 'bg-black/15 text-black' : 'bg-white/10 text-slate-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grade abre SOMENTE a quantidade de canais existente na categoria */}
      {visibleChannels.length === 0 ? (
        <div className="py-10 text-center rounded-xl bg-[#080B11] border border-dashed border-white/10">
          <p className="text-sm text-slate-400">Nenhum canal encontrado para esse filtro.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {visibleChannels.map((ch) => {
            const isPlaying = ch.id === activeChannelId;
            return (
              <div
                key={ch.id}
                onClick={() => onSelectChannel(ch)}
                className={`group relative cursor-pointer rounded-xl p-3.5 border transition flex items-center gap-3 ${
                  isPlaying
                    ? 'bg-brand-green/10 border-brand-green'
                    : 'bg-[#080B11] border-white/10 hover:border-brand-green/50'
                }`}
              >
                {ch.logo ? (
                  <img
                    src={ch.logo}
                    alt={ch.name}
                    className="w-11 h-11 rounded-lg object-cover bg-white/5 shrink-0"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-brand-green/15 flex items-center justify-center shrink-0">
                    <Tv className="w-5 h-5 text-brand-green" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white truncate">{ch.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {ch.category} · <span className="text-emerald-400">{ch.quality || 'HD'}</span>
                  </p>
                </div>

                {ch.isCustom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveChannel(ch.id);
                    }}
                    title="Remover canal"
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
