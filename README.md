# BrasilPlay IPTV React

Player universal em **React + Vite + Tailwind CSS** com suporte nativo a:
- **M3U8 / HLS** (via `hls.js` com recuperação automática de erros e suporte nativo no Safari)
- **MP4 / WebM / OGG** (reprodução HTML5 direta com controles completos)
- **M3U / M3U8 Playlists** (parser embutido: importe listas via URL, arquivo `.m3u/.m3u8` ou colando o texto `#EXTM3U`)
- **YouTube** (links `watch?v=`, `youtu.be/`, `live/`, `shorts/`, `embed/` ou ID de 11 caracteres)

## Como rodar localmente

```bash
npm install
npm run dev
```

## Build para produção

```bash
npm run build
```

Os arquivos otimizados serão gerados na pasta `dist/`.
