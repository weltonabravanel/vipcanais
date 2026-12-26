export const DEFAULT_CHANNELS = [
  {
    id: 'ch-record-news',
    name: 'Record News',
    category: 'Notícias',
    country: 'Brasil',
    quality: 'HD',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Record_News_logo_2022.svg/512px-Record_News_logo_2022.svg.png',
    url: 'https://stream.ads.ottera.tv/playlist.m3u8?network_id=2116',
    type: 'hls',
    description: 'Jornalismo 24 horas ao vivo com as principais notícias do Brasil e do mundo.'
  },
  {
    id: 'ch-sbt-news',
    name: 'SBT Ao Vivo (Sinal Aberto)',
    category: 'Entretenimento',
    country: 'Brasil',
    quality: 'HD',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/SBT_logo_2012.svg/512px-SBT_logo_2012.svg.png',
    url: 'https://cdn.live.br1.jmvstream.com/w/LVW-10801/LVW10801_Xvg4R0u57n/playlist.m3u8',
    type: 'hls',
    description: 'Programação oficial aberta de entretenimento, auditório e jornalismo.'
  },
  {
    id: 'ch-tv-cultura',
    name: 'TV Cultura',
    category: 'Educação & Cultura',
    country: 'Brasil',
    quality: 'FHD',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/TV_Cultura_logo.svg/512px-TV_Cultura_logo.svg.png',
    url: 'https://player-tvcultura.stream.uol.com.br/live/tvcultura.m3u8',
    type: 'hls',
    description: 'Educação, jornalismo cultural, música e programação infantil de qualidade.'
  },
  {
    id: 'ch-tv-brasil',
    name: 'TV Brasil',
    category: 'TV Aberta',
    country: 'Brasil',
    quality: 'HD',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/TV_Brasil_2019.svg/512px-TV_Brasil_2019.svg.png',
    url: 'https://tvbrasil-stream.ebc.com.br/index.m3u8',
    type: 'hls',
    description: 'Emissora pública nacional com notícias, esportes, cultura e cidadania.'
  },
  {
    id: 'ch-rede-brasil',
    name: 'Rede Brasil de Televisão',
    category: 'Entretenimento',
    country: 'Brasil',
    quality: 'HD',
    logo: 'https://upload.wikimedia.org/wikipedia/pt/thumb/a/a2/Logotipo_da_Rede_Brasil_de_Televis%C3%A3o.png/400px-Logotipo_da_Rede_Brasil_de_Televis%C3%A3o.png',
    url: 'https://5b7f3c45ab7c2.streamlock.net/rbtv/myStream/playlist.m3u8',
    type: 'hls',
    description: 'Filmes clássicos, séries nostálgicas, desenhos e programas de variedades.'
  },
  {
    id: 'ch-nasa-tv',
    name: 'NASA TV Live',
    category: 'Ciência & Espaço',
    country: 'EUA',
    quality: '4K',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/NASA_logo.svg/512px-NASA_logo.svg.png',
    url: 'https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8',
    type: 'hls',
    description: 'Transmissões ao vivo da Estação Espacial Internacional e lançamentos espaciais.'
  },
  {
    id: 'ch-youtube-demo',
    name: 'Canal Música & Clipes 24h',
    category: 'Música',
    country: 'Global',
    quality: 'FHD',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/YouTube_full-color_icon_%282017%29.svg/512px-YouTube_full-color_icon_%282017%29.svg.png',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    type: 'youtube',
    description: 'Transmissão contínua via YouTube com suporte nativo no player universal.'
  },
  {
    id: 'ch-mp4-demo',
    name: 'BrasilPlay Cinema Demo (MP4)',
    category: 'Filmes & Séries',
    country: 'Brasil',
    quality: 'FHD',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Meetup_Logo.png/240px-Meetup_Logo.png',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    type: 'mp4',
    description: 'Canal de teste em alta definição para validação direta de arquivos MP4.'
  }
];

export const CATEGORIES = [
  'Todos',
  'TV Aberta',
  'Notícias',
  'Entretenimento',
  'Esportes',
  'Filmes & Séries',
  'Educação & Cultura',
  'Música',
  'Ciência & Espaço',
  'Infantil',
  'Meus Canais'
];
