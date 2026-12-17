import { mkdir, readdir, rename, readFile, writeFile, copyFile } from 'node:fs/promises';

// Keep the test build at its original paths. Only package the public site once
// Cloudflare has completed the existing Deskathon checks.
if (process.env.CF_PAGES === '1') {
  await mkdir('dist/demo', { recursive: true });
  for (const entry of await readdir('dist')) {
    if (entry !== 'demo' && entry !== '_headers') {
      await rename(`dist/${entry}`, `dist/demo/${entry}`);
    }
  }
  async function relocate(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) await relocate(path);
      else if (/\.(?:m?js|css|html)$/.test(entry.name) && !path.includes('/ocr/') && !path.includes('/elevenlabs-sdk.js')) {
        const source = await readFile(path, 'utf8');
        const updated = source.replace(/(["'])\/(assets\/|features\/|ocr\/|src\/|mariana\.svg)/g, '$1/demo/$2');
        if (updated !== source) await writeFile(path, updated);
      }
    }
  }
  await relocate('dist/demo');
  for (const name of ['index.html', 'index-en.html']) {
    const html = await readFile(`landing/${name}`, 'utf8');
    await writeFile(`dist/${name}`, html.replaceAll('https://mi-salud-mx.pages.dev/', '/demo/'));
  }
  await copyFile('landing/style.css', 'dist/style.css');
  await copyFile('landing/cercavia-logo.svg', 'dist/cercavia-logo.svg');
  const headers = await readFile('dist/_headers', 'utf8');
  const demoHeaders = headers.replace(/^\/(.*)$/gm, (_, path) => path === '*' ? '/demo/*' : `/demo/${path}`);
  await writeFile('dist/_headers', `${demoHeaders}\n/\n  Cache-Control: no-cache\n/index-en\n  Cache-Control: no-cache\n`);
}
