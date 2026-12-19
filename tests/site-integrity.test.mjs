import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readText(relPath) {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

test('Retired duplicate homepage and listening-hub script are removed, redirect HTML is noindex', () => {
  assert.equal(fs.existsSync(path.join(root, 'public/index.html')), false);
  assert.equal(fs.existsSync(path.join(root, 'public/listening-hub.js')), false);
  assert.equal(fs.existsSync(path.join(root, 'public/listening-hub.html')), true);
  const redirectHtml = readText('public/listening-hub.html');
  assert.match(redirectHtml, /noindex/);
  assert.match(redirectHtml, /practice-centre\.html/);
});

test('Zero browser dialogs (alert/confirm/prompt) or inline HTML event attributes remain', () => {
  const publicDir = path.join(root, 'public');
  const files = fs.readdirSync(publicDir);

  for (const file of files) {
    if (file.endsWith('.js')) {
      const content = readText(`public/${file}`);
      assert.equal(/\b(window\.)?(alert|confirm|prompt)\s*\(/.test(content), false, `Found native dialog in public/${file}`);
    }
    if (file.endsWith('.html')) {
      const content = readText(`public/${file}`);
      assert.equal(/\son(click|change|submit|input)=/i.test(content), false, `Found inline event attribute in public/${file}`);
    }
  }
});

test('Manifest icons, Service Worker precache assets, and Sitemap URLs map to real files', () => {
  const manifest = JSON.parse(readText('public/manifest.json'));
  assert.ok(!manifest.description.includes('#1'));
  for (const icon of manifest.icons) {
    assert.equal(
      fs.existsSync(path.join(root, 'public', icon.src.replace(/^\//, ''))),
      true,
      `Missing manifest icon: ${icon.src}`
    );
  }
  for (const sc of manifest.shortcuts) {
    assert.equal(
      fs.existsSync(path.join(root, 'public', sc.url.replace(/^\//, ''))),
      true,
      `Missing shortcut target: ${sc.url}`
    );
  }

  const sw = readText('public/service-worker.js');
  assert.match(sw, /startsWith\('\/api\/'\)/);
  assert.equal(sw.includes("'/index.html'"), false);
  const precacheMatch = sw.match(/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(precacheMatch, 'Missing PRECACHE_ASSETS array');
  const entries = [...precacheMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const entry of entries) {
    if (entry === '/') continue;
    assert.equal(
      fs.existsSync(path.join(root, 'public', entry.replace(/^\//, ''))),
      true,
      `Missing SW precache asset: ${entry}`
    );
  }

  const sitemap = readText('public/sitemap.xml');
  assert.equal(sitemap.includes('listening-hub.html'), false);
  assert.equal(sitemap.includes('practice-centre.html'), true);
});

test('Gemini server proxy enforces env/header lookup and safe request limits', () => {
  const route = readText('app/api/gemini/route.ts');
  assert.match(route, /GEMINI_API_KEY_ICAP/);
  assert.match(route, /x-api-key/);
  assert.match(route, /MAX_USER_PROMPT_CHARS/);
  assert.match(route, /429|rate/i);
});
