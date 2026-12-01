// Bitrix24 abre o app com POST; arquivo estático na Vercel só aceita GET.
// Esta função devolve o HTML em qualquer método.
const fs = require('fs');
const path = require('path');

module.exports = (file) => (req, res) => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(html);
};
