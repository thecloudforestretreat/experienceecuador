import { createCipheriv, randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile, cp } from 'node:fs/promises';

const key = Buffer.from((await readFile(process.argv[2], 'utf8')).trim(), 'base64');
if (key.length !== 32) throw new Error('A 32-byte proposal key is required');
const source = '../terrabambu-proposal/public';
const destination = 'proposals/terrabambu/';
const host = 'https://experienceecuador.com/';
const oldHost = 'https://proposal.mindobirdwatching.com/';
const files = {};
for (const lang of ['en', 'es']) {
  const route = lang === 'es' ? '/es/propuestas/terrabambu/' : '/proposals/terrabambu/';
  for (const page of ['roadmap', 'concept', 'phase-1-agreement']) {
    let html = await readFile(source + '/terrabambu/' + page + '/index.html', 'utf8');
    html = html.replace(/(?:https:\/\/proposal\.mindobirdwatching\.com)?\/terrabambu\//g,
      match => (match.startsWith('https:') ? host.slice(0, -1) : '') + route)
      .replaceAll(oldHost + 'assets/terrabambu-proposal-share.jpg', host + destination + 'share.jpg')
      .replace(/(["'])\/assets\/(partners\/|(?:styles|roadmap|agreement|app)\.)/g, '$1/proposals/terrabambu/media/$2');
    if (lang === 'en') html = html.replace('<html lang="es-EC">', '<html lang="en">');
    files[lang + ':' + page] = html;
  }
}
for (const asset of ['styles.css', 'roadmap.css', 'agreement.css', 'app.js', 'roadmap.js', 'agreement.js']) {
  files['media/' + asset] = (await readFile(source + '/assets/' + asset, 'utf8'))
    .replaceAll('/api/config', '/proposals/terrabambu/config')
    .replaceAll('/api/demo-inquiry', '/proposals/terrabambu/demo-inquiry')
    .replace(/\(\) => set(?:RoadmapLanguage|AgreementLanguage|Language)\(button\.dataset\.language\)/g,
      '() => navigateProposalLanguage(button.dataset.language)')
    .replace(/localStorage\.getItem\('terrabambu-proposal-language'\) \|\| 'es'/g,
      "location.pathname.startsWith('/es/') ? 'es' : 'en'");
  if (asset.endsWith('.js')) {
    files['media/' + asset] += `
function navigateProposalLanguage(language) {
  const url = new URL(location.href);
  const tail = url.pathname.split('/terrabambu/')[1] || '';
  url.pathname = (language === 'es' ? '/es/propuestas/terrabambu/' : '/proposals/terrabambu/') + tail;
  if (url.href !== location.href) location.assign(url);
}
`;
  }
}

const nonce = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm', key, nonce);
const ciphertext = Buffer.concat([cipher.update(JSON.stringify(files)), cipher.final()]);
await mkdir(destination + 'media/partners', { recursive: true });
await writeFile(destination + 'presentation.sealed', Buffer.concat([nonce, ciphertext, cipher.getAuthTag()]));
for (const name of ['experience-ecuador.png', 'mindo-bird-watching.png']) {
  await cp(source + '/assets/partners/' + name, destination + 'media/partners/' + name);
}
await cp(source + '/assets/terrabambu-proposal-share.jpg', destination + 'share.jpg');
