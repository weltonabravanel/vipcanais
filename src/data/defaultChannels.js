export const defaultChannels = [
  {
    id: 'hls-big-buck-bunny',
    name: 'Big Buck Bunny (HLS / M3U8)',
    category: 'HLS / Ao Vivo',
    type: 'hls',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/320px-Big_buck_bunny_poster_big.jpg',
    description: 'Stream de teste adaptativo HLS (.m3u8) com múltiplas qualidades.'
  },
  {
    id: 'mp4-elephants-dream',
    name: 'Elephants Dream (MP4)',
    category: 'Filmes / MP4',
    type: 'mp4',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/ElephantsDreamPoster.jpg/320px-ElephantsDreamPoster.jpg',
    description: 'Vídeo direto em formato MP4 de alta compatibilidade.'
  },
  {
    id: 'yt-lofi-radio',
    name: 'Lofi Girl — Beats 24/7 (YouTube)',
    category: 'YouTube',
    type: 'youtube',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    logo: 'https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg',
    description: 'Transmissão ao vivo incorporada diretamente do YouTube.'
  },
  {
    id: 'hls-bipbop',
    name: 'Apple BipBop Stream (M3U8)',
    category: 'HLS / Ao Vivo',
    type: 'hls',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    logo: '',
    description: 'Stream HLS fMP4 oficial de referência.'
  },
  {
    id: 'mp4-for-bigger-blazes',
    name: 'For Bigger Blazes (MP4)',
    category: 'Filmes / MP4',
    type: 'mp4',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    logo: '',
    description: 'Clipe de demonstração MP4 para teste rápido.'
  }
];
