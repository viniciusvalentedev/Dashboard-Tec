// Servidor mínimo para testar o app local no Bitrix24 (via ngrok).
// O Bitrix abre o app com POST, então GET e POST devolvem o mesmo arquivo.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

http.createServer((req, res) => {
  req.resume(); // descarta o corpo do POST (tokens do Bitrix); o BX24.js cuida da autenticação
  let p = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (p === '/' || p === '' || p === '/app') p = '/index.html';   // /app = mesmo caminho usado na Vercel
  if (p === '/install') p = '/install.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
}).listen(PORT, () => {
  console.log(`Dash Homologações rodando em http://localhost:${PORT}`);
  console.log(`Modo demonstração: http://localhost:${PORT}/?demo=1`);
});
