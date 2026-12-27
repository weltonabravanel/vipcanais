/**
 * Detecta automaticamente o tipo de fonte de vídeo a partir da URL informada.
 * Suporta: HLS (.m3u8), YouTube, Vimeo, Twitch, MP4/WebM/OGG e iframe/embed genérico.
 */
export function detectSourceType(url) {
  if (!url || typeof url !== 'string') return 'unknown';
  const cleanUrl = url.trim().toLowerCase();

  if (cleanUrl.includes('youtube.com/') || cleanUrl.includes('youtu.be/')) {
    return 'youtube';
  }
  if (cleanUrl.includes('vimeo.com/')) {
    return 'vimeo';
  }
  if (cleanUrl.includes('twitch.tv/')) {
    return 'twitch';
  }
  if (cleanUrl.includes('.m3u8') || cleanUrl.includes('playlist.m3u8') || cleanUrl.includes('/hls/')) {
    return 'hls';
  }
  if (cleanUrl.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/)) {
    return 'mp4';
  }
  if (cleanUrl.includes('embed') || cleanUrl.includes('player')) {
    return 'iframe';
  }
  return 'hls';
}

export function getYouTubeEmbedUrl(url) {
  try {
    let videoId = '';
    if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1].split(/[?&]/)[0];
    } else if (url.includes('watch?v=')) {
      videoId = url.split('watch?v=')[1].split('&')[0];
    } else if (url.includes('/live/')) {
      videoId = url.split('/live/')[1].split(/[?&]/)[0];
    } else if (url.includes('/embed/')) {
      return url;
    }
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
    }
  } catch (e) {
    console.error('Erro ao converter URL do YouTube:', e);
  }
  return url;
}

export function getVimeoEmbedUrl(url) {
  try {
    const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (match && match[1]) {
      return `https://player.vimeo.com/video/${match[1]}?autoplay=1`;
    }
  } catch (e) {
    console.error('Erro ao converter URL do Vimeo:', e);
  }
  return url;
}

export function getTwitchEmbedUrl(url) {
  try {
    const clean = url.split('twitch.tv/')[1]?.split(/[?/]/)[0];
    const parent = typeof window !== 'undefined' ? window.location.hostname || 'localhost' : 'localhost';
    if (clean) {
      return `https://player.twitch.tv/?channel=${clean}&parent=${parent}&autoplay=true`;
    }
  } catch (e) {
    console.error('Erro ao converter URL da Twitch:', e);
  }
  return url;
}

/**
 * Parser completo de listas IPTV (.m3u / .m3u8)
 */
export function parseM3U(content) {
  const lines = content.split(/\r?\n/);
  const channels = [];
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.split(',');
      const name = nameMatch.length > 1 ? nameMatch[nameMatch.length - 1].trim() : 'Canal IPTV';

      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const countryMatch = line.match(/tvg-country="([^"]*)"/i);

      current = {
        id: `m3u-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        logo: logoMatch ? logoMatch[1] : '',
        category: groupMatch && groupMatch[1] ? groupMatch[1] : 'Canais Enviados',
        country: countryMatch && countryMatch[1] ? countryMatch[1] : 'Internacional',
        quality: name.toLowerCase().includes('4k') ? '4K' : name.toLowerCase().includes('fhd') ? 'FHD' : 'HD',
        description: 'Canal adaptado e salvo permanentemente no site.',
        isCustom: true,
        permanent: true
      };
    } else if (!line.startsWith('#') && current) {
      current.url = line;
      current.type = detectSourceType(line);
      channels.push(current);
      current = null;
    }
  }

  return channels;
}

/**
 * Mescla canais evitando duplicatas pela URL
 */
export function mergePermanentChannels(existing, incoming) {
  const existingUrls = new Set(existing.map((c) => (c.url || '').trim().toLowerCase()));
  const uniqueNew = incoming
    .filter((c) => c && c.url && !existingUrls.has(c.url.trim().toLowerCase()))
    .map((c) => ({
      ...c,
      id: c.id || `perm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: c.type || detectSourceType(c.url),
      permanent: true,
      isCustom: true
    }));
  return [...uniqueNew, ...existing];
}

/**
 * Exporta todos os canais atuais no formato M3U
 */
export function exportToM3U(channels) {
  const header = '#EXTM3U\n';
  const body = channels
    .map(
      (ch) =>
        `#EXTINF:-1 tvg-logo="${ch.logo || ''}" group-title="${ch.category || 'TV Aberta'}",${ch.name}\n${ch.url}`
    )
    .join('\n');
  return header + body;
}
