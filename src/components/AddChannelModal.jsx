import React, { useState } from 'react';
import { X, Plus, Upload, Tv, Link as LinkIcon, CheckCircle2 } from 'lucide-react';
import { detectSourceType, parseM3U } from '../utils/videoUtils';

export default function AddChannelModal({ isOpen, onClose, onAddChannel, onImportChannels }) {
  const [activeTab, setActiveTab] = useState('single'); // 'single' | 'm3u'
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Meus Canais');
  const [quality, setQuality] = useState('HD');
  const [logo, setLogo] = useState('');
  const [m3uText, setM3uText] = useState('');
  const [feedback, setFeedback] = useState('');

  if (!isOpen) return null;

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;

    const newChannel = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      url: url.trim(),
      category,
      quality,
      country: 'Personalizado',
      logo: logo.trim(),
      type: detectSourceType(url.trim()),
      description: 'Canal adicionado pelo usuário.',
      isCustom: true
    };

    onAddChannel(newChannel);
    setName('');
    setUrl('');
    setLogo('');
    setFeedback('Canal adicionado com sucesso!');
    setTimeout(() => {
      setFeedback('');
      onClose();
    }, 800);
  };

  const handleM3UImport = (text) => {
    const parsed = parseM3U(text);
    if (parsed.length === 0) {
      setFeedback('Nenhum canal válido encontrado no texto M3U.');
      return;
    }
    onImportChannels(parsed);
    setM3uText('');
    setFeedback(`${parsed.length} canais importados com sucesso!`);
    setTimeout(() => {
      setFeedback('');
      onClose();
    }, 900);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result;
      if (typeof content === 'string') {
        handleM3UImport(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-[#111622] border border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-green/15 flex items-center justify-center">
              <Tv className="w-5 h-5 text-brand-green" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Adicionar Canais IPTV</h3>
              <p className="text-xs text-slate-400">Aceita M3U8, MP4, YouTube, Vimeo, Twitch e Embed</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 px-6 pt-3 gap-4">
          <button
            onClick={() => { setActiveTab('single'); setFeedback(''); }}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'single'
                ? 'border-brand-green text-brand-green'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4 inline mr-1.5" />
            Adicionar 1 Canal
          </button>
          <button
            onClick={() => { setActiveTab('m3u'); setFeedback(''); }}
            className={`pb-3 text-sm font-semibold border-b-2 transition ${
              activeTab === 'm3u'
                ? 'border-brand-green text-brand-green'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="w-4 h-4 inline mr-1.5" />
            Importar Lista M3U
          </button>
        </div>

        <div className="p-6">
          {feedback && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-brand-green/15 border border-brand-green/30 text-brand-green text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {feedback}
            </div>
          )}

          {activeTab === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Nome do Canal *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: ESPN HD, Telecine, Canal YouTube..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  URL do Vídeo ou Stream *
                </label>
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="url"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://.../playlist.m3u8 ou link do YouTube/MP4"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm focus:outline-none focus:border-brand-green"
                  >
                    <option>Meus Canais</option>
                    <option>TV Aberta</option>
                    <option>Notícias</option>
                    <option>Esportes</option>
                    <option>Filmes & Séries</option>
                    <option>Entretenimento</option>
                    <option>Música</option>
                    <option>Infantil</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Qualidade</label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm focus:outline-none focus:border-brand-green"
                  >
                    <option value="HD">HD</option>
                    <option value="FHD">Full HD</option>
                    <option value="4K">4K Ultra</option>
                    <option value="SD">SD</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">URL do Logo (opcional)</label>
                <input
                  type="url"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://.../logo.png"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-sm hover:brightness-110 transition shadow-lg shadow-brand-green/20"
              >
                Salvar e Adicionar Canal
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-white/15 rounded-xl cursor-pointer bg-[#080B11]/60 hover:border-brand-green/60 transition">
                <Upload className="w-7 h-7 text-brand-green mb-2" />
                <span className="text-sm font-semibold text-white">Selecionar arquivo .M3U ou .M3U8</span>
                <span className="text-xs text-slate-500 mt-0.5">Os canais ficam salvos no navegador</span>
                <input type="file" accept=".m3u,.m3u8,.txt" className="hidden" onChange={handleFileUpload} />
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Ou cole o conteúdo da lista M3U:</label>
                <textarea
                  rows={5}
                  value={m3uText}
                  onChange={(e) => setM3uText(e.target.value)}
                  placeholder={`#EXTM3U\n#EXTINF:-1 group-title="Abertos",Meu Canal\nhttps://exemplo.com/live.m3u8`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-xs font-mono placeholder:text-slate-600 focus:outline-none focus:border-brand-green"
                />
              </div>

              <button
                onClick={() => handleM3UImport(m3uText)}
                disabled={!m3uText.trim()}
                className="w-full py-3 rounded-xl bg-brand-yellow text-black font-extrabold text-sm hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Importar Lista M3U
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
