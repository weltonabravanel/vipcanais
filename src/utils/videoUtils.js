/**
 * Extrai o ID de 11 caracteres de qualquer URL ou ID direto do YouTube.
 */
export function extractYouTubeId(input = '') {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // ID direto de 11 caracteres
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/i,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/i,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/i,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) return match[1];
  }
  return null;
}

/**
 * Detecta automaticamente o tipo de mídia/stream pela URL ou extensão.
 * Retornos possíveis: 'youtube' | 'hls' | 'm3u_playlist' | 'mp4' | 'unknown'
 */
export function detectVideoType(url = '') {
  const clean = url.trim().toLowerCase();
  if (!clean) return 'unknown';

  if (extractYouTubeId(url)) {
    return 'youtube';
  }

  // Removendo query strings para checar extensão
  const basePath = clean.split('?')[0].split('#')[0];

  if (basePath.endsWith('.m3u8') || clean.includes('.m3u8') || clean.includes('/hls/') || clean.includes('format=m3u8')) {
    return 'hls';
  }

  if (basePath.endsWith('.m3u')) {
    return 'm3u_playlist';
  }

  if (
    basePath.endsWith('.mp4') ||
    basePath.endsWith('.webm') ||
    basePath.endsWith('.ogg') ||
    basePath.endsWith('.mov') ||
    basePath.endsWith('.mkv') ||
    clean.includes('.mp4')
  ) {
    return 'mp4';
  }

  // Fallback seguro: streams HTTP sem extensão costumam ser HLS em IPTV
  return 'hls';
}

/**
 * Converte texto de uma playlist M3U / #EXTM3U em uma lista de canais.
 */
export function parseM3U(content = '') {
  const lines = content.split(/\r?\n/);
  const channels = [];
  let currentMeta = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.match(/,(.+)$/);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupMatch = line.match(/group-title="([^"]*)"/i);

      currentMeta = {
        name: nameMatch ? nameMatch[1].trim() : `Canal ${channels.length + 1}`,
        logo: logoMatch ? logoMatch[1].trim() : '',
        category: groupMatch && groupMatch[1].trim() ? groupMatch[1].trim() : 'Importados M3U',
      };
    } else if (!line.startsWith('#')) {
      const url = line;
      const detected = detectVideoType(url);
      const channelType = detected === 'm3u_playlist' ? 'hls' : detected;

      channels.push({
        id: `m3u-${Date.now()}-${channels.length}-${Math.random().toString(36).slice(2, 7)}`,
        name: currentMeta?.name || `Stream ${channels.length + 1}`,
        logo: currentMeta?.logo || '',
        category: currentMeta?.category || 'Importados M3U',
        type: channelType,
        url,
        description: `Canal importado via playlist M3U (${channelType.toUpperCase()})`
      });
      currentMeta = null;
    }
  }

  return channels;
}

/**
 * Retorna o rótulo amigável do formato para exibição na interface.
 */
export function getFormatLabel(type) {
  switch (type) {
    case 'youtube':
      return 'YouTube';
    case 'hls':
      return 'HLS / M3U8';
    case 'mp4':
      return 'MP4';
    case 'm3u_playlist':
      return 'Playlist M3U';
    default:
      return 'Stream';
  }
}
