import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Loader2,
  Maximize2,
  Minimize2,
  Radio,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { detectVideoType, extractYouTubeId, getFormatLabel } from '../utils/videoUtils';

export default function UniversalPlayer({ channel, onReload }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const resolvedType = channel?.url
    ? (channel.type && channel.type !== 'unknown' && channel.type !== 'm3u_playlist'
        ? channel.type
        : detectVideoType(channel.url))
    : 'unknown';

  const youtubeId = resolvedType === 'youtube' ? extractYouTubeId(channel?.url || '') : null;

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    // Limpa instância anterior do HLS
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setError('');
    if (!channel?.url) return;

    if (resolvedType === 'youtube') {
      setLoading(false);
      return;
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;

    setLoading(true);

    const handleCanPlay = () => {
      setLoading(false);
      setError('');
      videoEl.play().catch(() => {
        // Autoplay pode ser bloqueado pelo navegador caso não esteja mudo
      });
    };

    const handleVideoError = () => {
      setLoading(false);
      setError('Não foi possível reproduzir este stream. Verifique se a URL está online e permite CORS.');
    };

    videoEl.addEventListener('canplay', handleCanPlay);
    videoEl.addEventListener('error', handleVideoError);

    if (resolvedType === 'hls') {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 90,
        });
        hlsRef.current = hls;

        hls.loadSource(channel.url);
        hls.attachMedia(videoEl);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setLoading(false);
          setError('');
          videoEl.play().catch(() => {});
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                hls.startLoad();
                setError('Erro de rede ao carregar HLS/M3U8. Tentando reconectar...');
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                hls.recoverMediaError();
                break;
              default:
                hls.destroy();
                setLoading(false);
                setError('Falha fatal ao reproduzir o stream M3U8/HLS.');
                break;
            }
          }
        });
      } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        // Suporte nativo (ex.: Safari / iOS)
        videoEl.src = channel.url;
      } else {
        setLoading(false);
        setError('Seu navegador não suporta reprodução HLS (M3U8).');
      }
    } else if (resolvedType === 'mp4') {
      videoEl.src = channel.url;
      videoEl.load();
    } else {
      setLoading(false);
      setError('Formato de vídeo não reconhecido.');
    }

    return () => {
      videoEl.removeEventListener('canplay', handleCanPlay);
      videoEl.removeEventListener('error', handleVideoError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel?.url, resolvedType, reloadKey]);

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleRetry = () => {
    setReloadKey((k) => k + 1);
    onReload?.();
  };

  if (!channel) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/90 p-8 text-center">
        <Radio className="mb-3 h-12 w-12 text-emerald-500/70" />
        <p className="text-lg font-semibold text-slate-200">Selecione um canal ou vídeo</p>
        <p className="mt-1 text-sm text-slate-400">
          Suporte para M3U8, HLS, MP4, playlists M3U e YouTube.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-800/90 bg-black shadow-2xl shadow-black/60"
    >
      {/* Badge do formato atual */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2">
        <span className="rounded-full bg-black/70 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-400 backdrop-blur-md border border-emerald-500/30">
          {getFormatLabel(resolvedType)}
        </span>
      </div>

      {/* Player YouTube */}
      {resolvedType === 'youtube' && youtubeId ? (
        <iframe
          key={`${youtubeId}-${reloadKey}`}
          className="h-full w-full"
          src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
          title={channel.name}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <video
          ref={videoRef}
          className="h-full w-full bg-black object-contain"
          controls
          playsInline
          autoPlay
          muted={isMuted}
        />
      )}

      {/* Overlay de carregamento */}
      {loading && resolvedType !== 'youtube' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-400" />
          <span className="mt-3 text-sm font-medium text-slate-200">
            Carregando {getFormatLabel(resolvedType)}...
          </span>
        </div>
      )}

      {/* Overlay de erro */}
      {error && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center backdrop-blur-sm">
          <AlertCircle className="mb-3 h-10 w-10 text-amber-400" />
          <p className="max-w-md text-sm font-medium text-slate-200">{error}</p>
          <button
            onClick={handleRetry}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
          >
            <RefreshCw className="h-4 w-4" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* Controles rápidos flutuantes */}
      {resolvedType !== 'youtube' && (
        <div className="absolute right-3 top-3 z-20 flex items-center gap-2 opacity-90 transition group-hover:opacity-100">
          <button
            onClick={toggleMute}
            title={isMuted ? 'Ativar som' : 'Silenciar'}
            className="rounded-lg border border-white/10 bg-black/65 p-2 text-slate-200 backdrop-blur-md transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            onClick={handleRetry}
            title="Recarregar stream"
            className="rounded-lg border border-white/10 bg-black/65 p-2 text-slate-200 backdrop-blur-md transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
            className="rounded-lg border border-white/10 bg-black/65 p-2 text-slate-200 backdrop-blur-md transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      )}
    </div>
  );
}
