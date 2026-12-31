import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  AlertCircle,
  Loader2,
  Radio,
  ExternalLink,
  RefreshCw,
  Users,
  Shield
} from 'lucide-react';
import {
  detectSourceType,
  getYouTubeEmbedUrl,
  getVimeoEmbedUrl,
  getTwitchEmbedUrl
} from '../utils/videoUtils';

const MIN_VIEWERS = 100;
const MAX_VIEWERS = 10642;

// Proxies de fallback caso o servidor do canal bloqueie CORS.
// Recomendação para produção: substitua pelo seu próprio endpoint (ex: '/api/proxy?url=')
const CORS_PROXIES = [
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
];

// Gera uma audiência base consistente para cada canal entre 100 e 10642
function getChannelBaseViewers(channel) {
  const key = `${channel?.id || ''}-${channel?.name || ''}-${channel?.url || ''}`;
  if (!key.replace(/-/g, '')) {
    return Math.floor(Math.random() * (MAX_VIEWERS - MIN_VIEWERS + 1)) + MIN_VIEWERS;
  }

  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }

  const range = MAX_VIEWERS - MIN_VIEWERS + 1;
  return MIN_VIEWERS + (hash % range);
}

export default function UniversalPlayer({ channel }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [proxyIndex, setProxyIndex] = useState(-1); // -1 = conexão direta
  const [viewerCount, setViewerCount] = useState(() => getChannelBaseViewers(channel));

  const detectedType = channel ? detectSourceType(channel.url) : 'unknown';
  const sourceType =
    channel?.type && channel.type !== 'unknown'
      ? channel.type
      : detectedType;

  const isHls =
    sourceType === 'hls' ||
    sourceType === 'm3u8' ||
    (channel?.url || '').toLowerCase().includes('.m3u8');

  const isEmbed = ['youtube', 'vimeo', 'twitch', 'iframe'].includes(sourceType) && !isHls;

  // Reseta o proxy ao trocar de canal
  useEffect(() => {
    setProxyIndex(-1);
  }, [channel?.url, channel?.id]);

  // Define a audiência específica do canal e faz oscilar entre 100 e 10642
  useEffect(() => {
    if (!channel?.url) return;

    const baseViewers = getChannelBaseViewers(channel);
    setViewerCount(baseViewers);

    const interval = setInterval(() => {
      setViewerCount((prev) => {
        // Variação proporcional à audiência atual (de ~1% a 3%, no mínimo -15 a +15)
        const maxStep = Math.max(15, Math.floor(prev * 0.03));
        const delta = Math.floor(Math.random() * (maxStep * 2 + 1)) - maxStep;
        const next = prev + delta;
        return Math.min(MAX_VIEWERS, Math.max(MIN_VIEWERS, next));
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [channel?.url, channel?.id, channel?.name]);

  useEffect(() => {
    if (!channel || !channel.url) return;
    setError(null);
    setLoading(true);

    if (isEmbed) {
      const timer = setTimeout(() => setLoading(false), 600);
      return () => clearTimeout(timer);
    }

    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Define se usa URL direta ou através do proxy atual
    const streamUrl =
      proxyIndex >= 0 && proxyIndex < CORS_PROXIES.length
        ? CORS_PROXIES[proxyIndex](channel.url)
        : channel.url;

    const tryNextProxyOrFail = (message) => {
      if (proxyIndex + 1 < CORS_PROXIES.length) {
        // Tenta o próximo proxy automaticamente sem mostrar erro
        setProxyIndex((prev) => prev + 1);
      } else {
        setError(message);
        setLoading(false);
      }
    };

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        // Força requisições sem cookies/credenciais para evitar bloqueios de CORS
        xhrSetup: (xhr) => {
          xhr.withCredentials = false;
        }
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        video.play().catch(() => {
          setIsMuted(true);
          video.muted = true;
          video.play().catch(() => {});
        });
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.destroy();
              tryNextProxyOrFail('Não foi possível conectar ao servidor do canal. Ele pode estar offline no momento.');
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              tryNextProxyOrFail('Erro ao reproduzir este fluxo de vídeo. Verifique o link informado.');
              break;
          }
        }
      });
    } else if (isHls && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
      video.addEventListener('loadedmetadata', () => {
        setLoading(false);
        video.play().catch(() => {});
      });
      video.onerror = () => {
        tryNextProxyOrFail('Não foi possível abrir o canal no momento.');
      };
    } else {
      // MP4, WebM, OGG direto
      video.src = streamUrl;
      video.onloadeddata = () => {
        setLoading(false);
        video.play().catch(() => {});
      };
      video.onerror = () => {
        tryNextProxyOrFail('Formato não suportado ou link indisponível no momento.');
      };
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel, isHls, isEmbed, retryKey, proxyIndex]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const handleFullscreen = () => {
    const container = document.getElementById('brasilplay-player-container');
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const handleRetry = () => {
    setProxyIndex(-1);
    setRetryKey((k) => k + 1);
  };

  const renderEmbed = () => {
    let embedUrl = channel.url;
    if (sourceType === 'youtube') embedUrl = getYouTubeEmbedUrl(channel.url);
    else if (sourceType === 'vimeo') embedUrl = getVimeoEmbedUrl(channel.url);
    else if (sourceType === 'twitch') embedUrl = getTwitchEmbedUrl(channel.url);

    return (
      <iframe
        key={channel.url + retryKey}
        src={embedUrl}
        title={channel.name}
        className="w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  };

  if (!channel) {
    return (
      <div className="aspect-video w-full rounded-2xl glass-panel flex flex-col items-center justify-center text-slate-400">
        <Radio className="w-12 h-12 mb-3 text-brand-green opacity-60" />
        <p className="text-lg font-medium">Selecione um canal para assistir ao vivo</p>
      </div>
    );
  }

  return (
    <div
      id="brasilplay-player-container"
      className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl shadow-black/60 group"
    >
      {/* Badge Ao Vivo + Espectadores + Qualidade */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/90 backdrop-blur-md text-white text-xs font-bold tracking-wider shadow-lg">
          <span className="w-2 h-2 rounded-full bg-white live-dot" />
          AO VIVO
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white text-xs font-semibold tabular-nums">
          <Users className="w-3.5 h-3.5 text-brand-green" />
          {viewerCount.toLocaleString('pt-BR')} assistindo
        </span>
        <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-brand-yellow text-xs font-bold">
          {channel.quality || 'HD'}
        </span>
        <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-slate-200 text-xs font-medium uppercase">
          {isHls ? 'hls / m3u8' : sourceType}
        </span>
        {proxyIndex >= 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/70 backdrop-blur-md text-white text-xs font-medium">
            <Shield className="w-3 h-3" />
            Rota Alternativa
          </span>
        )}
      </div>

      {/* Área do Vídeo */}
      {isEmbed ? (
        renderEmbed()
      ) : (
        <video
          ref={videoRef}
          className="w-full h-full object-contain bg-black"
          playsInline
          autoPlay
          muted={isMuted}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* Loading Overlay */}
      {loading && !error && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
          <Loader2 className="w-10 h-10 text-brand-green animate-spin mb-3" />
          <p className="text-sm font-medium text-slate-200">
            {proxyIndex >= 0
              ? `Reconectando via rota alternativa (${proxyIndex + 1})...`
              : `Conectando ao sinal de ${channel.name}...`}
          </p>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#080B11]/95 p-6 text-center">
          <AlertCircle className="w-12 h-12 text-amber-400 mb-3" />
          <h4 className="text-lg font-bold text-white mb-1">Sinal temporariamente indisponível</h4>
          <p className="text-sm text-slate-400 max-w-md mb-5">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-green text-black font-bold text-sm hover:brightness-110 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Tentar Novamente
            </button>
            <a
              href={channel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white font-medium text-sm hover:bg-white/20 transition"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir Link Direto
            </a>
          </div>
        </div>
      )}

      {/* Controles Inferiores (apenas para HLS/MP4) */}
      {!isEmbed && !error && (
        <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-4 py-3.5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlay}
              className="p-2 rounded-lg bg-white/10 hover:bg-brand-green hover:text-black text-white transition"
              title={isPlaying ? 'Pausar' : 'Reproduzir'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={toggleMute}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
              title={isMuted ? 'Ativar som' : 'Silenciar'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <span className="text-xs sm:text-sm font-semibold text-white truncate max-w-[180px] sm:max-w-xs">
              {channel.name}
            </span>
          </div>

          <button
            onClick={handleFullscreen}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
            title="Tela Cheia"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}