import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readText(relPath) {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

const STANDALONE_HTML_PAGES = [
  'exam.html',
  'practice-centre.html',
  'dashboard.html',
  'writing-lab.html',
  'zero-foundation.html',
  'free-resources.html',
  'offline.html',
  'listening-hub.html',
];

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

test('Self-hosted engi-theme.css exists and standalone pages use offline CSS with zero CDN/Google Fonts links', () => {
  const cssPath = path.join(root, 'public/engi-theme.css');
  assert.equal(fs.existsSync(cssPath), true, 'Missing self-hosted public/engi-theme.css');
  const cssSize = fs.statSync(cssPath).size;
  assert.ok(cssSize > 20000, `Expected compiled public/engi-theme.css > 20KB, got ${cssSize}`);

  const cssContent = readText('public/engi-theme.css');
  assert.ok(cssContent.includes('.font-display-serif'));
  assert.ok(cssContent.includes('.fade-in'));
  assert.ok(cssContent.includes('.flipped'));

  for (const page of STANDALONE_HTML_PAGES) {
    const html = readText(`public/${page}`);
    assert.equal(html.includes('cdn.tailwindcss.com'), false, `Found cdn.tailwindcss.com in public/${page}`);
    assert.equal(html.includes('fonts.googleapis.com'), false, `Found external Google Fonts in public/${page}`);
    assert.equal(html.includes('/engi-theme.css'), true, `Missing /engi-theme.css link in public/${page}`);
  }
});

test('Light Academic compliance: no fabricated testimonials, no decorative pulse dots, no false CEFR 38/40 claims', () => {
  const homepage = readText('app/page.tsx');
  for (const fakeName of ['Hassan Raza', 'Zainab Fatima', 'Usman Tariq']) {
    assert.equal(homepage.includes(fakeName), false, `Found unverified testimonial name ${fakeName} in app/page.tsx`);
  }
  assert.equal(/animate-(pulse|ping|bounce)/.test(homepage), false, 'Found decorative pulse/ping/bounce class in app/page.tsx');

  for (const page of STANDALONE_HTML_PAGES) {
    const html = readText(`public/${page}`);
    assert.equal(/animate-(pulse|ping|bounce)/.test(html), false, `Found decorative pulse/ping/bounce class in public/${page}`);
  }

  const examHtml = readText('public/exam.html');
  const examJs = readText('public/exam.js');
  assert.equal(/\bclassName=/.test(examHtml), false, 'Found JSX className attribute inside public/exam.html');
  assert.equal(examHtml.includes('#pauseExamBtn') || examHtml.includes('id="pauseExamBtn"'), true);
  assert.equal(examHtml.includes('id="examPausedBanner"'), true);
  assert.equal(/B2\s+Higher/i.test(examHtml), false);
  assert.equal(/38\/40|38 out of 40/.test(examJs), false);

  const writingHtml = readText('public/writing-lab.html');
  assert.equal(writingHtml.includes('data-filter="management_letter"'), true);

  const dashHtml = readText('public/dashboard.html');
  assert.equal(dashHtml.includes('id="writingHistorySummaryBadge"'), true);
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
  assert.equal(sw.includes("'/engi-theme.css'"), true);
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

test('Gemini server proxy enforces allowlist, origin check, and coordinated timeout budget', () => {
  const route = readText('app/api/gemini/route.ts');
  const client = readText('public/api-handler.js');

  assert.match(route, /GEMINI_API_KEY_ICAP/);
  assert.match(route, /x-api-key/);
  assert.match(route, /ALLOWED_REQUEST_FIELDS/);
  assert.match(route, /validateClientApiKey/);
  assert.match(route, /isSameOriginIfPresent/);
  assert.match(route, /MAX_USER_PROMPT_CHARS/);
  assert.match(route, /429|rate/i);

  const serverMatch = route.match(/TOTAL_UPSTREAM_DEADLINE_MS\s*=\s*(\d+)/);
  const clientMatch = client.match(/controller\.abort\(\),\s*(\d+)/);
  assert.ok(serverMatch && clientMatch, 'Expected explicit timeout budgets in server and client');
  assert.ok(
    Number(serverMatch[1]) < Number(clientMatch[1]),
    `Expected server deadline (${serverMatch[1]}ms) < client timeout (${clientMatch[1]}ms)`
  );
});
