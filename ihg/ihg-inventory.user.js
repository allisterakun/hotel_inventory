// ==UserScript==
// @name         IHG Room Inventory
// @namespace    https://github.com/allisterakun/hotel_inventory
// @version      1.0.0
// @description  Shows rooms left, cash price, points price and cents per point on IHG room-rate pages
// @author       Allister Liu
// @license      MIT
// @homepageURL  https://github.com/allisterakun/hotel_inventory
// @supportURL   https://github.com/allisterakun/hotel_inventory/issues
// @downloadURL  https://raw.githubusercontent.com/allisterakun/hotel_inventory/main/ihg/ihg-inventory.user.js
// @updateURL    https://raw.githubusercontent.com/allisterakun/hotel_inventory/main/ihg/ihg-inventory.user.js
// @match        https://www.ihg.com/*/find-hotels/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  const CACHE_KEY = 'CACHE_STORAGE';
  const OPEN_KEY = 'ihg-inventory-open';
  const MAX_COUNT = 9; // IHG never reports more than 9 rooms

  // ---------- Reading IHG's data ----------

  // IHG stores JSON strings inside JSON strings, so decode every level.
  const deep = v => {
    if (typeof v === 'string' && /^[\[{]/.test(v)) { try { return deep(JSON.parse(v)); } catch { return v; } }
    if (Array.isArray(v)) return v.map(deep);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)]));
    return v;
  };

  // IHG's URL months start at 0: day "24" with "112026" is 2026-12-24.
  const isoDate = (day, monthYear) =>
    day && monthYear ? `${monthYear.slice(2)}-${String(+monthYear.slice(0, 2) + 1).padStart(2, '0')}-${day.padStart(2, '0')}` : null;

  const readStay = () => {
    const url = new URLSearchParams(location.search);
    return {
      hotel: url.get('qSlH'),
      from: isoDate(url.get('qCiD'), url.get('qCiMy')),
      to: isoDate(url.get('qCoD'), url.get('qCoMy')),
    };
  };

  const findHotel = (cache, { hotel, from, to }) => {
    const searches = deep(cache ?? '{}')['q#getSinglePropertyAvailabilityRaw'] ?? [];
    return searches.findLast(s =>
      s.response?.hotels?.[0]?.hotelMnemonic === hotel &&
      s.parameters[0].startDate === from &&
      s.parameters[0].endDate === to)?.response.hotels[0];
  };

  const rates = { USD: 1 };
  const usdRate = async currency => {
    rates[currency] ??= await fetch(`https://open.er-api.com/v6/latest/${currency}`)
      .then(r => r.json()).then(j => j.rates.USD).catch(() => null);
    return rates[currency];
  };

  const summarize = (h, nights, usd) => {
    const names = Object.fromEntries(h.productDefinitions.map(p => [p.inventoryTypeCode, p.inventoryTypeName]));
    const rooms = {};
    let freeNights = 0;
    for (const o of h.rateDetails.offers) for (const p of o.productUses) {
      if (p.numberOfAvailableProducts == null) continue;
      const r = rooms[p.inventoryTypeCode] ??= { code: p.inventoryTypeCode, name: names[p.inventoryTypeCode]?.trim() };
      if (/^IVAN/.test(o.ratePlanCode)) { // points rates
        const pts = o.rewardNights?.pointsOnly;
        r.pointsLeft = p.numberOfAvailableProducts;
        if (pts?.totalPoints && !(r.totalPoints <= pts.totalPoints)) {
          r.totalPoints = pts.totalPoints;
          freeNights = Math.max(freeNights, (pts.daily ?? []).filter(d => d.points === 0 && d.originalPoints > 0).length);
        }
      } else {
        r.cashLeft = p.numberOfAvailableProducts;
        const price = parseFloat(o.totalRate?.average?.amountAfterTax);
        if (price && !(r.cash <= price)) r.cash = price;
      }
    }
    for (const r of Object.values(rooms)) {
      if (r.totalPoints) r.points = Math.round(r.totalPoints / nights);
      if (r.cash && usd) r.usd = r.cash * usd;
      if (r.usd && r.totalPoints) r.cpp = r.usd * nights / r.totalPoints * 100;
    }
    // Rooms bookable with points first, then cheapest first.
    const list = Object.values(rooms).sort((a, b) =>
      (b.pointsLeft > 0) - (a.pointsLeft > 0) || (a.cash ?? Infinity) - (b.cash ?? Infinity));
    return { list, freeNights };
  };

  // ---------- Panel ----------

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  const host = el('div', { id: 'ihg-inventory' });
  const root = host.attachShadow({ mode: 'open' });
  const summary = el('span', { className: 'summary' });
  const body = el('div', { className: 'body' });
  const refresh = el('button', { type: 'button', textContent: 'Refresh', title: 'Reload the page with fresh data from IHG' });
  const panel = el('details', { open: localStorage.getItem(OPEN_KEY) !== 'false' },
    el('summary', {}, el('b', { textContent: 'Rooms left' }), summary),
    body,
    el('div', { className: 'foot' },
      el('span', { textContent: 'Cash is the lowest rate, with the taxes and fees IHG lists. It may be non-refundable.' }), refresh));
  panel.addEventListener('toggle', () => localStorage.setItem(OPEN_KEY, panel.open));
  refresh.addEventListener('click', () => { sessionStorage.removeItem(CACHE_KEY); location.reload(); });
  root.append(el('style', { textContent: `
    :host { all: initial; }
    details { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; max-width: calc(100vw - 32px);
      box-sizing: border-box; background: #fff; color: #222; border: 1px solid #b8c0c8; border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, .25); font: 13px/1.4 system-ui, sans-serif; }
    summary { cursor: pointer; padding: 10px 14px; }
    .summary { margin-left: 8px; color: #555; }
    .body { max-height: 45vh; overflow: auto; border-top: 1px solid #dde2e6; }
    .msg { padding: 12px 14px; }
    table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
    th, td { padding: 6px 10px; text-align: right; white-space: nowrap; }
    th { position: sticky; top: 0; background: #24434f; color: #fff; font-weight: 600; }
    th:first-child, td:first-child { text-align: left; white-space: normal; min-width: 150px; }
    tr:nth-child(even) td { background: #f4f6f7; }
    .foot { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 8px 14px;
      border-top: 1px solid #dde2e6; color: #555; font-size: 12px; }
    button { font: inherit; padding: 4px 10px; cursor: pointer; border: 1px solid #24434f; border-radius: 4px;
      background: #fff; color: #24434f; }
  ` }), panel);

  const showMessage = text => {
    summary.textContent = '';
    body.replaceChildren(el('div', { className: 'msg', textContent: text }));
  };

  const count = n => n == null ? '–' : n >= MAX_COUNT ? `${MAX_COUNT}+` : String(n);
  const num = (n, digits = 0) => n == null ? '–' : n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const showRooms = ({ list, freeNights }, stay, nights, currency) => {
    const foreign = currency !== 'USD';
    const columns = [
      ['Room', r => r.name || r.code],
      ['Cash left', r => count(r.cashLeft)],
      ['Points left', r => count(r.pointsLeft)],
      [`${currency}/night`, r => num(r.cash, 2)],
      ...(foreign ? [['USD/night', r => num(r.usd, 2)]] : []),
      ['Points/night', r => num(r.points)],
      ['Total points', r => num(r.totalPoints)],
      ['¢/point', r => num(r.cpp, 2)],
    ];
    summary.textContent = `${stay.hotel} · ${stay.from} → ${stay.to} · ${nights} night${nights === 1 ? '' : 's'}` +
      (freeNights ? ` · ${freeNights} free with points` : '');
    body.replaceChildren(el('table', {},
      el('thead', {}, el('tr', {}, ...columns.map(([title]) => el('th', { textContent: title })))),
      el('tbody', {}, ...list.map(r => el('tr', { title: r.code }, ...columns.map(([, cell]) => el('td', { textContent: cell(r) })))))));
  };

  // ---------- Keeping up with the page ----------

  // IHG changes hotels and dates without reloading, so watch the URL and its saved results.
  let lastUrl, lastCache;
  const update = async () => {
    const cache = sessionStorage.getItem(CACHE_KEY);
    if (location.href === lastUrl && cache === lastCache) return;
    lastUrl = location.href;
    lastCache = cache;

    if (!location.pathname.endsWith('/select-roomrate')) return host.remove();
    if (!host.isConnected) document.documentElement.append(host);

    try {
      const stay = readStay();
      const h = findHotel(cache, stay);
      if (!h?.rateDetails?.offers?.length) return showMessage('Waiting for IHG to load room data…');
      const nights = Math.round((new Date(stay.to) - new Date(stay.from)) / 864e5);
      const usd = await usdRate(h.propertyCurrency);
      if (location.href !== lastUrl || cache !== lastCache) return; // page moved on while the rate loaded
      showRooms(summarize(h, nights, usd), stay, nights, h.propertyCurrency);
    } catch (e) {
      console.error('[IHG Room Inventory]', e);
      showMessage("Couldn't read IHG's room data. IHG may have changed its site.");
    }
  };

  setInterval(update, 1000);
  update();
})();
