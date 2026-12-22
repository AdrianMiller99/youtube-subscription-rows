import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';

const files = new URL('../YouTube-Rows/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', files), 'utf8'));
const source = readFileSync(new URL('subscription-rows.user.js', files), 'utf8');

test('the extension and userscript agree on scope and version', () => {
  const [entry] = manifest.content_scripts;
  assert.equal(manifest.content_scripts.length, 1);
  assert.deepEqual(entry.matches, ['https://www.youtube.com/*']);
  assert.deepEqual(entry.js, ['subscription-rows.user.js']);
  assert.deepEqual(manifest.permissions ?? [], []);
  assert.deepEqual(manifest.host_permissions ?? [], []);
  assert.equal(source.match(/^\/\/ @version\s+(\S+)/m)[1], manifest.version);
  assert.equal(source.match(/^\/\/ @match\s+(\S+)/m)[1], entry.matches[0]);
  assert.match(source, /^\/\/ @grant\s+none$/m);
});

// Exercise the shipped script with one synthetic card. No browser profile or
// network access is needed. Visibility and page navigation are controlled here.
function setup({ pathname = '/feed/subscriptions', descriptions = true } = {}) {
  const location = { pathname };
  const listeners = new Map();
  const requests = [];
  const client = { clientName: 'WEB', clientVersion: '1', hl: 'en', gl: 'GB' };
  const videoId = 'example0001';
  const observed = new Set();
  let onVisibility;
  let snippet;
  let style;

  const box = {
    append(element) { snippet = element; },
    querySelector: selector => selector === '.sr-description' ? snippet : null,
  };
  const card = {
    isConnected: true,
    closest: () => feed,
    matches: () => true,
    querySelector(selector) {
      if (selector.startsWith('a.')) return { href: 'https://www.youtube.com/watch?v=' + videoId };
      if (selector === '.sr-description') return snippet;
      if (selector.startsWith('.ytLockupMetadataViewModelTextContainer')) return box;
      return null;
    },
  };
  const feed = {
    nodeType: 1,
    classList: { contains: () => false },
    closest: selector => selector.startsWith('ytd-browse') ? feed : null,
    querySelectorAll: selector => selector.startsWith('ytd-rich-item-renderer') ? [card] : [],
  };
  const document = {
    documentElement: { append(element) { style = element; } },
    createElement: () => ({ dataset: {}, remove() { if (this === style) style = null; } }),
    querySelector: () => feed,
    querySelectorAll: () => [],
    addEventListener(name, handler) { listeners.set(name, handler); },
  };
  const context = {
    document, location, URL, AbortController, setTimeout, clearTimeout, Node: { ELEMENT_NODE: 1 },
    window: {
      addEventListener() {},
      ytcfg: { get: () => ({ client: { ...client, visitorData: 'excluded' }, user: 'excluded' }) },
    },
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class {
      constructor(handler) { onVisibility = handler; }
      observe(target) { observed.add(target); }
      disconnect() { observed.clear(); }
    },
    async fetch(url, options) {
      requests.push({ url, options });
      return { ok: true, json: async () => ({ videoDetails: { shortDescription: 'Sample text' } }) };
    },
  };
  const script = descriptions ? source : source.replace(/const descriptionLines = \d+;/, 'const descriptionLines = 0;');
  runInNewContext(script, context);
  return {
    client, videoId, requests,
    get style() { return style; },
    get snippet() { return snippet; },
    async reveal() {
      if (observed.has(card)) onVisibility([{ target: card, isIntersecting: true }]);
      await setImmediate();
    },
    navigate(path) {
      location.pathname = path;
      listeners.get('yt-navigate-finish')();
    },
  };
}

test('activates on Subscriptions and removes its styles on exit', () => {
  const page = setup({ pathname: '/' });
  assert.ok(!page.style);
  page.navigate('/feed/subscriptions');
  assert.equal(page.style.id, 'subscription-rows-style');
  page.navigate('/watch');
  assert.ok(!page.style);
  assert.equal(page.requests.length, 0);
});

test('requests only public metadata for visible cards and reuses the snippet', async () => {
  const page = setup();
  assert.equal(page.requests.length, 0);
  await page.reveal();
  const [{ url, options }] = page.requests;
  assert.equal(url, '/youtubei/v1/player?prettyPrint=false&fields=videoDetails(shortDescription)');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.referrerPolicy, 'no-referrer');
  assert.deepEqual(Object.entries(options.headers), [['Content-Type', 'application/json']]);
  assert.deepEqual(JSON.parse(options.body), { videoId: page.videoId, context: { client: page.client } });
  assert.equal(page.snippet.textContent, 'Sample text');
  await page.reveal();
  assert.equal(page.requests.length, 1);
});

test('disabling descriptions leaves the layout active without requests', async () => {
  const page = setup({ descriptions: false });
  assert.ok(page.style);
  await page.reveal();
  assert.equal(page.requests.length, 0);
  assert.ok(!page.snippet);
});
