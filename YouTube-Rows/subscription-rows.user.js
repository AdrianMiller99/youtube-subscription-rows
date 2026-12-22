// ==UserScript==
// @name         YouTube Subscription Rows
// @namespace    local.youtube.subscription.rows
// @license      MIT
// @homepageURL  https://github.com/AdrianMiller99/youtube-subscription-rows
// @version      1.1.0
// @description  One video per row on desktop YouTube Subscriptions, with short descriptions.
// @match        https://www.youtube.com/*
// @noframes
// @grant        none
// @run-at       document-start
// ==/UserScript==

(() => {
  'use strict';

  // Change to 0 to disable all description lookups.
  const descriptionLines = 2;
  const hideShorts = true;
  const hideMostRelevant = true;

  const feed = 'ytd-browse[page-subtype="subscriptions"]:not([hidden])';
  const item = 'ytd-rich-item-renderer:not([hidden], .ytdRichItemRendererIsShelfItem, ytd-rich-section-renderer *, ytd-rich-shelf-renderer *)';
  const isFeed = () => /^\/feed\/subscriptions\/?$/.test(location.pathname);
  const style = document.createElement('style');
  style.id = 'subscription-rows-style';
  style.textContent = `
    ${feed} ytd-rich-grid-renderer {
      --sr-image: clamp(160px, 28%, 304px);
      --sr-gap: clamp(14px, 1.6vw, 22px);
      --sr-title: 1.96rem;
      --sr-padding: 16px;
      --sr-description: light-dark(#525252, #bdbdbd);

      /* YouTube's selected appearance can differ from the system theme. */
      :is(html[dark]:not([dark="false"]), ytd-app[dark]:not([dark="false"])) & {
        --sr-description: #bdbdbd;
      }

      & > #contents {
        width: calc(100% - 40px) !important;
        max-width: 1110px !important;
        margin-inline: auto !important;
        padding-inline: 0 !important;
        box-sizing: border-box;
      }
      ytd-rich-grid-row-renderer:not([hidden]),
      ytd-rich-grid-row-renderer > #contents {
        display: contents !important;
      }
      ${hideShorts ? `
      ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model, a[href^="/shorts/"], [is-shorts]),
      ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model, a[href^="/shorts/"]) {
        display: none !important;
      }` : ''}
      [data-sr-relevant] { display: none !important; }

      ${item} {
        flex: 0 0 100% !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        margin: 0 !important;
        padding: var(--sr-padding) 0 !important;
        box-sizing: border-box;

        /* Support both direct children and the older #content wrapper. */
        & > #content, yt-lockup-view-model, ytd-rich-grid-media {
          width: 100% !important;
          max-width: none !important;
          min-width: 0;
        }
        ytd-rich-grid-media { margin-inline: 0 !important; }
        .ytLockupViewModelHost, ytd-rich-grid-media > #dismissible {
          flex-direction: row !important;
          align-items: flex-start;
          gap: var(--sr-gap);
          width: 100%;
        }
        .ytLockupViewModelContentImage, #dismissible > #thumbnail {
          flex: 0 0 var(--sr-image) !important;
          width: var(--sr-image) !important;
          padding: 0 !important;
          margin: 0 !important;
          aspect-ratio: 16 / 9;
          align-self: flex-start;
        }
        .ytLockupViewModelMetadata, #dismissible > #details {
          flex: 1 1 0 !important;
          min-width: 0 !important;
          padding-top: 2px;
        }
        /* Let the title and description span both columns. Only the byline
           shares a row with the avatar, even when the title wraps. */
        .ytLockupMetadataViewModelHost, #dismissible > #details {
          display: grid !important;
          grid-template-columns: max-content minmax(0, 1fr);
          grid-template-rows: auto minmax(36px, auto) auto;
          align-content: start;
          align-items: center;
          gap: 0;
        }
        .ytLockupMetadataViewModelTextContainer, #details > #meta {
          display: contents !important;
        }
        .ytLockupMetadataViewModelTextContainer > h3, #details #meta > h3 {
          grid-area: 1 / 1 / 2 / -1;
          margin: 0 0 10px !important;
          min-width: 0;
        }
        .ytLockupMetadataViewModelAvatar, #details > #avatar-container {
          grid-area: 2 / 1;
          place-self: center start;
          margin: 0 !important;
          margin-inline-end: 12px !important;
        }
        .ytLockupMetadataViewModelMetadata, #meta > ytd-video-meta-block {
          grid-area: 2 / 2;
          align-self: center;
          min-width: 0;
        }
        #details #meta > :is(h3, ytd-video-meta-block) {
          padding-inline-end: 28px;
        }
        #details > :is(#menu, #immediate-load-menu) {
          grid-area: 1 / 2;
          place-self: start end;
        }
        #meta > :is(#buttons, #view-more) {
          grid-column: 1 / -1;
          min-width: 0;
        }
        .ytLockupMetadataViewModelTitle, #video-title {
          font-size: var(--sr-title) !important;
          line-height: 1.25 !important;
          max-height: 2.5em !important;
          -webkit-line-clamp: 2 !important;
          margin-bottom: 0;
          overflow-wrap: anywhere;
        }
        .sr-description {
          grid-area: 3 / 1 / 4 / -1;
          min-width: 0;
          color: var(--sr-description) !important;
          font: 400 1.45rem/1.45 Roboto, Arial, sans-serif;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: ${descriptionLines};
          overflow: hidden;
          white-space: normal;
          overflow-wrap: anywhere;
          margin-top: 12px;
          margin-inline-end: 22px;
        }
        .ytLockupAttachmentsViewModelHost { flex-direction: row; }
        #dismissible > #attached-survey:empty { display: none; }
      }
    }
    @media (max-width: 820px) {
      ${feed} ytd-rich-grid-renderer {
        --sr-image: 30%;
        --sr-title: 1.6rem;
        --sr-gap: 10px;
        --sr-padding: 14px;
        & > #contents { width: calc(100% - 32px) !important; }
      }
    }
  `;

  const cache = new Map();
  const nearby = new Set();
  const pending = new Set();
  const inFlight = new Map();
  let pausedUntil = 0;
  let active = false;

  function videoId(card) {
    const link = card.querySelector('a.ytLockupViewModelContentImage[href], a#thumbnail[href], a.ytLockupMetadataViewModelTitle[href], a#video-title-link[href]');
    if (!link) return;
    const url = new URL(link.href);
    const id = url.searchParams.get('v') || url.pathname.match(/^\/live\/([^/]+)/)?.[1];
    return /^[\w-]{11}$/.test(id) ? id : null;
  }

  // Only request the description field, without account cookies or visitor data.
  async function lookup(id, controller) {
    const client = window.ytcfg?.get?.('INNERTUBE_CONTEXT')?.client;
    if (!client || Date.now() < pausedUntil) return '';
    const { clientName, clientVersion, hl, gl } = client;
    const context = { client: { clientName, clientVersion, hl, gl } };
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('/youtubei/v1/player?prettyPrint=false&fields=videoDetails(shortDescription)', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: id, context }),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal
      });
      if (!response.ok) {
        if ([400, 403, 429].includes(response.status)) pausedUntil = Date.now() + 60000;
        return '';
      }
      const json = await response.json();
      return json.videoDetails?.shortDescription || '';
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  function show(card, id, text) {
    if (!text || !active || !isFeed() || !card.isConnected || !card.closest(feed) || videoId(card) !== id) return;
    const box = card.querySelector('.ytLockupMetadataViewModelTextContainer, #details > #meta');
    if (!box || box.querySelector('.sr-description')) return;
    const snippet = document.createElement('div');
    snippet.className = 'sr-description';
    snippet.dataset.video = id;
    snippet.textContent = text.replace(/\s+/g, ' ').trim().slice(0, 550);
    box.append(snippet);
  }

  function pump() {
    if (!active || !isFeed()) return;
    for (const card of pending) {
      if (inFlight.size >= 2) break;
      pending.delete(card);
      if (!nearby.has(card) || !card.isConnected || !card.closest(feed) || !card.matches(item)) continue;
      const id = videoId(card);
      if (!id || card.querySelector('.sr-description') || !card.querySelector('.ytLockupMetadataViewModelTextContainer, #details > #meta')) continue;
      const native = card.querySelector('ytd-rich-grid-media')?.data?.descriptionSnippet;
      const text = native?.simpleText || native?.runs?.map(run => run.text).join('');
      if (text || cache.has(id)) {
        show(card, id, text || cache.get(id));
        continue;
      }
      if (inFlight.has(id)) {
        inFlight.get(id).cards.add(card);
        continue;
      }
      const job = { controller: new AbortController(), cards: new Set([card]) };
      inFlight.set(id, job);
      lookup(id, job.controller).then(description => {
        if (inFlight.get(id) !== job) return;
        inFlight.delete(id);
        if (cache.size >= 300) cache.delete(cache.keys().next().value);
        cache.set(id, description);
        for (const target of job.cards) show(target, id, description);
        pump();
      });
    }
  }

  const visibility = new IntersectionObserver(entries => {
    if (!active) return;
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        nearby.add(target);
        pending.add(target);
      } else {
        nearby.delete(target);
        pending.delete(target);
      }
    }
    pump();
  }, { rootMargin: '160px 0px' });

  function track(card) {
    if (!descriptionLines || !card.closest(feed) || !card.matches(item)) return;
    const old = card.querySelector('.sr-description');
    if (old && old.dataset.video !== videoId(card)) old.remove();
    visibility.observe(card);
    if (nearby.has(card) && !card.querySelector('.sr-description')) pending.add(card);
  }

  function checkShelf(shelf) {
    if (!hideMostRelevant) return;
    const heading = shelf.querySelector('#title, h2, [role="heading"]');
    const label = (heading?.textContent || shelf.textContent).trim().slice(0, 80);
    shelf.toggleAttribute('data-sr-relevant', /^(Most relevant|Am relevantesten|Relevanteste)(\b|$)/i.test(label));
  }

  function scan(node) {
    if (node.nodeType !== Node.ELEMENT_NODE || node.classList.contains('sr-description')) return;
    const shelf = node.closest('ytd-rich-section-renderer');
    if (shelf) {
      if (shelf.closest(feed)) checkShelf(shelf);
      return;
    }
    const card = node.closest('ytd-rich-item-renderer');
    if (card) {
      track(card);
      return;
    }
    if (!node.closest(feed)) {
      const nested = node.querySelector(feed);
      if (nested) scan(nested);
      return;
    }
    node.querySelectorAll('ytd-rich-section-renderer').forEach(checkShelf);
    if (descriptionLines) node.querySelectorAll(item).forEach(track);
  }

  // Keep YouTube's own cards, including the menu, progress indicator and links.
  const changes = new MutationObserver(records => {
    if (!isFeed()) return sync();
    for (const record of records) {
      if (record.type === 'attributes') scan(record.target);
      else {
        for (const node of record.addedNodes) scan(node);
        for (const node of record.removedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE || node.isConnected) continue;
          const untrack = card => {
            visibility.unobserve(card);
            nearby.delete(card);
            pending.delete(card);
          };
          if (node.matches('ytd-rich-item-renderer')) untrack(node);
          node.querySelectorAll('ytd-rich-item-renderer').forEach(untrack);
        }
      }
    }
    pump();
  });

  function sync() {
    if (isFeed() && document.documentElement) {
      if (!active) {
        active = true;
        (document.head || document.documentElement).append(style);
        changes.observe(document.documentElement, {
          childList: true, subtree: true, attributeFilter: ['href', 'page-subtype', 'hidden']
        });
      }
      const current = document.querySelector(feed);
      if (current) scan(current);
      pump();
    } else if (active) {
      active = false;
      changes.disconnect();
      visibility.disconnect();
      nearby.clear();
      pending.clear();
      for (const job of inFlight.values()) job.controller.abort();
      inFlight.clear();
      style.remove();
      document.querySelectorAll('.sr-description').forEach(el => el.remove());
      document.querySelectorAll('[data-sr-relevant]').forEach(el => el.removeAttribute('data-sr-relevant'));
    }
  }

  document.addEventListener('yt-navigate-finish', sync, true);
  document.addEventListener('yt-page-data-updated', sync, true);
  document.addEventListener('DOMContentLoaded', sync, { once: true });
  window.addEventListener('popstate', sync);
  window.addEventListener('pageshow', sync);
  sync();
})();
