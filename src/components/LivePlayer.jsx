import React, { useEffect, useRef } from "react";
import Hls from "hls.js";
import { Tv, Radio } from "lucide-react";
import {
  detectSourceType,
  getYouTubeEmbedUrl,
  getTwitchEmbedUrl,
  getVimeoEmbedUrl,
} from "../utils/videoUtils";

export default function LivePlayer({ channel }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  const sourceType = channel ? channel.type || detectSourceType(channel.url) : "unknown";
  const isHls = sourceType === "hls" || (channel?.url || "").toLowerCase().includes(".m3u8");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel || !channel.url) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (isHls) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 90,
        });
        hlsRef.current = hls;
        hls.loadSource(channel.url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {
            video.muted = true;
            video.play().catch(() => {});
          });
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = channel.url;
        video.addEventListener("loadedmetadata", () => {
          video.play().catch(() => {});
        });
      }
    } else if (sourceType === "mp4") {
      video.src = channel.url;
      video.play().catch(() => {});
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel, sourceType, isHls]);

  if (!channel) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-[#111622] border border-white/10 flex flex-col items-center justify-center text-slate-400">
        <Tv className="w-10 h-10 mb-2 opacity-60" />
        <p className="text-sm font-medium">Selecione um canal para assistir ao vivo</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden bg-[#111622] border border-white/10 shadow-2xl">
      <div className="relative aspect-video w-full bg-black">
        {sourceType === "youtube" ? (
          <iframe
            src={getYouTubeEmbedUrl(channel.url)}
            title={channel.name}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : sourceType === "twitch" ? (
          <iframe
            src={getTwitchEmbedUrl(channel.url)}
            title={channel.name}
            className="w-full h-full border-0"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : sourceType === "vimeo" ? (
          <iframe
            src={getVimeoEmbedUrl(channel.url)}
            title={channel.name}
            className="w-full h-full border-0"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : isHls || sourceType === "mp4" ? (
          <video
            ref={videoRef}
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          <iframe
            src={channel.url}
            title={channel.name}
            className="w-full h-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )}
      </div>

      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">
            <Radio className="w-3 h-3 animate-pulse" />
            AO VIVO
          </span>
          <h2 className="text-base font-bold text-white truncate">{channel.name}</h2>
          <span className="text-xs px-2 py-0.5 rounded-md bg-brand-green/15 text-brand-green font-semibold">
            {channel.category}
          </span>
        </div>
        <span className="text-xs text-slate-400 uppercase">
          {sourceType} · {channel.quality || "HD"}
        </span>
      </div>
    </div>
  );
}
