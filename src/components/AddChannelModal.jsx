import React, { useState } from 'react';
import { FileUp, Link2, ListPlus, Plus, X } from 'lucide-react';
import { detectVideoType, parseM3U } from '../utils/videoUtils';

export default function AddChannelModal({ isOpen, onClose, onAddChannel, onImportPlaylist }) {
  const [tab, setTab] = useState('single'); // 'single' | 'm3u'
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Meus Canais');
  const [logo, setLogo] = useState('');
  const [m3uText, setM3uText] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [feedback, setFeedback] = useState('');
  const [importing, setImporting] = useState(false);

  if (!isOpen) return null;

  const detectedType = url ? detectVideoType(url) : null;

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    setFeedback('');

    if (!url.trim()) {
      setFeedback('Informe a URL do vídeo, stream ou YouTube.');
      return;
    }

    const finalType = detectVideoType(url);
    if (finalType === 'm3u_playlist') {
      setFeedback('Esta URL parece ser uma playlist .m3u. Use a aba "Importar M3U".');
      return;
    }

    onAddChannel({
      id: `custom-${Date.now()}`,
      name: name.trim() || 'Novo Canal',
      url: url.trim(),
      category: category.trim() || 'Meus Canais',
      logo: logo.trim(),
      type: finalType,
      description: `Canal adicionado manualmente (${finalType.toUpperCase()})`
    });

    setName('');
    setUrl('');
    setLogo('');
    onClose();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      const parsed = parseM3U(content);
      if (parsed.length === 0) {
        setFeedback('Nenhum canal válido encontrado no arquivo M3U.');
        return;
      }
      onImportPlaylist(parsed);
      setFeedback(`${parsed.length} canal(is) importado(s) com sucesso!`);
      setTimeout(() => {
        setFeedback('');
        onClose();
      }, 600);
    };
    reader.readAsText(file);
  };

  const handleImportM3UText = () => {
    setFeedback('');
    const parsed = parseM3U(m3uText);
    if (parsed.length === 0) {
      setFeedback('Cole uma lista #EXTM3U válida ou links diretos (um por linha).');
      return;
    }
    onImportPlaylist(parsed);
    setM3uText('');
    onClose();
  };

  const handleImportM3UUrl = async () => {
    if (!m3uUrl.trim()) {
      setFeedback('Informe a URL da playlist .m3u ou .m3u8.');
      return;
    }
    setImporting(true);
    setFeedback('');
    try {
      const res = await fetch(m3uUrl.trim());
      if (!res.ok) throw new Error('Falha ao baixar playlist');
      const text = await res.text();
      const parsed = parseM3U(text);
      if (parsed.length === 0) {
        setFeedback('A lista baixada não contém canais válidos.');
      } else {
        onImportPlaylist(parsed);
        setM3uUrl('');
        onClose();
      }
    } catch {
      setFeedback('Não foi possível baixar a playlist (verifique CORS ou cole o conteúdo abaixo).');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0f172a] shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-slate-100">Adicionar Mídia ou Playlist</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="flex border-b border-slate-800 bg-slate-900/60">
          <button
            onClick={() => {
              setTab('single');
              setFeedback('');
            }}
            className={`flex flex-1 items-center justify-center gap-2 py-3 text-sm font-semibold transition ${
              tab === 'single'
                ? 'border-b-2 border-emerald-500 text-emerald-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link2 className="h-4 w-4" />
            Canal / Vídeo Único
          </button>
          <button
            onClick={() => {
              setTab('m3u');
              setFeedback('');
            }}
            className={`flex flex-1 items-center justify-center gap-2 py-3 text-sm font-semibold transition ${
              tab === 'm3u'
                ? 'border-b-2 border-emerald-500 text-emerald-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ListPlus className="h-4 w-4" />
            Importar M3U
          </button>
        </div>

        <div className="p-5">
          {tab === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Nome do canal ou vídeo
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Minha TV HD, Filme MP4, Live YouTube"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  URL (M3U8, HLS, MP4 ou YouTube) *
                </label>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://...m3u8 | .mp4 | youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                {detectedType && (
                  <p className="mt-1.5 text-xs text-emerald-400">
                    Formato detectado: <span className="font-bold uppercase">{detectedType}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Categoria</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Meus Canais"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Logo / Capa (opcional)
                  </label>
                  <input
                    type="text"
                    value={logo}
                    onChange={(e) => setLogo(e.target.value)}
                    placeholder="https://.../logo.png"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {feedback && <p className="text-xs font-medium text-amber-400">{feedback}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Adicionar Canal
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Upload de arquivo */}
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-900/60 p-4 text-center transition hover:border-emerald-500/70">
                <FileUp className="mb-2 h-6 w-6 text-emerald-400" />
                <span className="text-sm font-medium text-slate-200">
                  Enviar arquivo .m3u ou .m3u8
                </span>
                <span className="mt-0.5 text-xs text-slate-500">Clique para selecionar do computador</span>
                <input
                  type="file"
                  accept=".m3u,.m3u8,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {/* Importar por URL */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={m3uUrl}
                  onChange={(e) => setM3uUrl(e.target.value)}
                  placeholder="Ou cole a URL da playlist .m3u"
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  onClick={handleImportM3UUrl}
                  disabled={importing}
                  className="rounded-xl bg-slate-800 px-3.5 py-2 text-sm font-semibold text-emerald-400 transition hover:bg-slate-700 disabled:opacity-50"
                >
                  {importing ? 'Baixando...' : 'Baixar'}
                </button>
              </div>

              {/* Colar texto M3U */}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Ou cole o conteúdo #EXTM3U:
                </label>
                <textarea
                  rows={4}
                  value={m3uText}
                  onChange={(e) => setM3uText(e.target.value)}
                  placeholder="#EXTM3U&#10;#EXTINF:-1 group-title=&quot;Canais&quot;,Meu Canal HD&#10;https://exemplo.com/stream.m3u8"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-xs font-mono text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {feedback && <p className="text-xs font-medium text-amber-400">{feedback}</p>}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={handleImportM3UText}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Importar Texto
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
