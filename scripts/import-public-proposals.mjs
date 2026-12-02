import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';

const host = 'https://experienceecuador.com';
const legacyHost = 'https://proposal.mindobirdwatching.com';
const source = '../terrabambu-proposal/public';

export function route(slug, language) {
  return (language === 'es' ? '/es/propuestas/' : '/proposals/') + slug + '/';
}

async function importProposal(slug) {
  const en = route(slug, 'en');
  const es = route(slug, 'es');
  const original = source + '/' + slug;
  await mkdir('.' + en, { recursive: true });
  await mkdir('.' + es, { recursive: true });
  for (const entry of await readdir(original)) {
    if (entry !== 'es' && entry !== 'index.html') await cp(original + '/' + entry, '.' + en + entry, { recursive: true });
  }
  const oldBase = '/' + slug + '/';
  for (const language of ['en', 'es']) {
    const path = route(slug, language);
    let html = await readFile(original + (language === 'es' ? '/es' : '') + '/index.html', 'utf8');
    html = html.replaceAll(legacyHost + oldBase + 'es/', host + es)
      .replaceAll(legacyHost + oldBase, host + en)
      .replaceAll('href="' + oldBase + 'es/"', 'href="' + es + '"')
      .replaceAll('href="' + oldBase, 'href="' + en)
      .replaceAll('src="' + oldBase, 'src="' + en);
    if (slug === 'mindoloft') {
      html = html.replaceAll(legacyHost + '/assets/mindoloft-proposal-og-v2.png', host + en + 'share.png')
        .replaceAll('/assets/partners/mindo-bird-watching.png', en + 'assets/mbw.png')
        .replace(/(src|href)="(assets\/|styles\.css|app\.js)/g, '$1="' + en + '$2');
    }
    await writeFile('.' + path + 'index.html', html);
  }
  if (slug === 'mindoloft') {
    await cp(source + '/assets/mindoloft-proposal-og-v2.png', '.' + en + 'share.png');
    await cp(source + '/assets/partners/mindo-bird-watching.png', '.' + en + 'assets/mbw.png');
    const app = '.' + en + 'app.js';
    await writeFile(app, (await readFile(app, 'utf8')).replaceAll("'assets/", "'" + en + "assets/"));
  }
}

for (const slug of ['bear-canyon-lodge', 'mindoloft']) await importProposal(slug);
