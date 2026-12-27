import React, { useState, useEffect } from 'react';
import { X, Plus, Upload, Tv, Link as LinkIcon, CheckCircle2, Save, Download, Lock } from 'lucide-react';
import { detectSourceType, parseM3U } from '../utils/videoUtils';

export default function AddChannelModal({
  isOpen,
  onClose,
  editingChannel,
  onAddChannel,
  onUpdateChannel,
  onImportChannels,
  onExportJSON,
  onExportM3U
}) {
  const [activeTab, setActiveTab] = useState('single'); // 'single' | 'm3u' | 'export'
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Canais Enviados');
  const [quality, setQuality] = useState('HD');
  const [logo, setLogo] = useState('');
  const [description, setDescription] = useState('');
  const [m3uText, setM3uText] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (editingChannel) {
      setActiveTab('single');
      setName(editingChannel.name || '');
      setUrl(editingChannel.url || '');
      setCategory(editingChannel.category || 'Canais Enviados');
      setQuality(editingChannel.quality || 'HD');
      setLogo(editingChannel.logo || '');
      setDescription(editingChannel.description || '');
      setFeedback('');
    } else {
      setName('');
      setUrl('');
      setCategory('Canais Enviados');
      setQuality('HD');
      setLogo('');
      setDescription('');
      setFeedback('');
    }
  }, [editingChannel, isOpen]);

  if (!isOpen) return null;

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;

    const payload = {
      id: editingChannel ? editingChannel.id : `perm-${Date.now()}`,
      name: name.trim(),
      url: url.trim(),
      category,
      quality,
      country: editingChannel?.country || 'Brasil',
      logo: logo.trim(),
      type: detectSourceType(url.trim()),
      description: description.trim() || 'Canal adaptado e salvo permanentemente no site.',
      isCustom: true,
      permanent: true
    };

    if (editingChannel) {
      onUpdateChannel(payload);
      setFeedback('Canal adaptado e mantido permanentemente no site!');
    } else {
      onAddChannel(payload);
      setFeedback('Canal inserido para sempre no site!');
    }

    setTimeout(() => {
      setFeedback('');
      onClose();
    }, 700);
  };

  const handleM3UImport = (text) => {
    const parsed = parseM3U(text);
    if (parsed.length === 0) {
      setFeedback('Nenhum canal válido encontrado no texto M3U.');
      return;
    }
    onImportChannels(parsed);
    setM3uText('');
    setFeedback(`${parsed.length} canais inseridos permanentemente no site!`);
    setTimeout(() => {
      setFeedback('');
      onClose();
    }, 800);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result;
      if (typeof content !== 'string') return;
      if (file.name.endsWith('.json')) {
        try {
          const parsedJson = JSON.parse(content);
          if (Array.isArray(parsedJson)) {
            onImportChannels(parsedJson);
            setFeedback(`${parsedJson.length} canais inseridos permanentemente do JSON!`);
            setTimeout(() => { setFeedback(''); onClose(); }, 800);
          }
        } catch {
          setFeedback('Arquivo JSON inválido.');
        }
      } else {
        handleM3UImport(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-[#111622] border border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-green/15 flex items-center justify-center">
              <Tv className="w-5 h-5 text-brand-green" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {editingChannel ? 'Adaptar Canal Permanente' : 'Enviar Canais Permanentes'}
              </h3>
              <p className="text-xs text-slate-400">
                Todo canal enviado é fixado no site e nunca é removido
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aviso de Permanência */}
        <div className="mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-brand-green/10 border border-brand-green/25 flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-brand-green shrink-0" />
          <p className="text-xs text-slate-200">
            <strong className="text-brand-green">Modo Permanente Ativo:</strong> todos os canais adicionados ou importados são somados e salvos definitivamente na grade do site.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 px-6 pt-3 gap-4 overflow-x-auto">
          <button
            onClick={() => { setActiveTab('single'); setFeedback(''); }}
            className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
              activeTab === 'single'
                ? 'border-brand-green text-brand-green'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {editingChannel ? <Save className="w-4 h-4 inline mr-1.5" /> : <Plus className="w-4 h-4 inline mr-1.5" />}
            {editingChannel ? 'Adaptar Canal' : 'Enviar 1 Canal'}
          </button>
          {!editingChannel && (
            <>
              <button
                onClick={() => { setActiveTab('m3u'); setFeedback(''); }}
                className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                  activeTab === 'm3u'
                    ? 'border-brand-green text-brand-green'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Upload className="w-4 h-4 inline mr-1.5" />
                Importar M3U / JSON
              </button>
              <button
                onClick={() => { setActiveTab('export'); setFeedback(''); }}
                className={`pb-3 text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                  activeTab === 'export'
                    ? 'border-brand-green text-brand-green'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Download className="w-4 h-4 inline mr-1.5" />
                Exportar Grade
              </button>
            </>
          )}
        </div>

        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {feedback && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-brand-green/15 border border-brand-green/30 text-brand-green text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {feedback}
            </div>
          )}

          {activeTab === 'single' && (
            <form onSubmit={handleSingleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nome do Canal *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: ESPN HD, Canal YouTube, Live Twitch..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  URL do Vídeo ou Stream *
                </label>
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="url"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://.../live.m3u8, YouTube, Twitch ou MP4"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm focus:outline-none focus:border-brand-green"
                  >
                    <option>Canais Enviados</option>
                    <option>TV Aberta</option>
                    <option>Notícias</option>
                    <option>Esportes</option>
                    <option>Filmes & Séries</option>
                    <option>Entretenimento</option>
                    <option>Educação & Cultura</option>
                    <option>Música</option>
                    <option>Ciência & Espaço</option>
                    <option>Infantil</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Qualidade</label>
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
                <label className="block text-xs font-semibold text-slate-300 mb-1">URL do Logo (opcional)</label>
                <input
                  type="url"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://.../logo.png"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Descrição (opcional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Breve descrição do canal..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-brand-green transition"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-green to-emerald-400 text-black font-extrabold text-sm hover:brightness-110 transition shadow-lg shadow-brand-green/20"
              >
                {editingChannel ? 'Salvar Adaptação Permanente' : 'Inserir Permanentemente no Site'}
              </button>
            </form>
          )}

          {activeTab === 'm3u' && (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-white/15 rounded-xl cursor-pointer bg-[#080B11]/60 hover:border-brand-green/60 transition">
                <Upload className="w-7 h-7 text-brand-green mb-2" />
                <span className="text-sm font-semibold text-white">Selecionar arquivo .M3U, .M3U8 ou .JSON</span>
                <span className="text-xs text-slate-500 mt-0.5">Todos os canais são somados definitivamente</span>
                <input type="file" accept=".m3u,.m3u8,.json,.txt" className="hidden" onChange={handleFileUpload} />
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
                Importar e Fixar no Site
              </button>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#080B11] border border-white/10 p-4 space-y-2">
                <h4 className="text-sm font-bold text-white">Exportar Grade Permanente</h4>
                <p className="text-xs text-slate-400">
                  Baixe toda a grade atual (todos os canais padrão + enviados e adaptados) em JSON ou M3U para backup ou publicação.
                </p>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={onExportJSON}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-green/15 border border-brand-green/30 text-brand-green text-xs font-bold hover:bg-brand-green/25 transition"
                  >
                    <Download className="w-4 h-4" />
                    Baixar JSON
                  </button>
                  <button
                    onClick={onExportM3U}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-yellow/15 border border-brand-yellow/30 text-brand-yellow text-xs font-bold hover:bg-brand-yellow/25 transition"
                  >
                    <Download className="w-4 h-4" />
                    Baixar M3U
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
