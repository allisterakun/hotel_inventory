(async () => {
  const deep = v => {
    if (typeof v === 'string' && /^[\[{]/.test(v)) { try { return deep(JSON.parse(v)); } catch { return v; } }
    if (Array.isArray(v)) return v.map(deep);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)]));
    return v;
  };
  const url = new URLSearchParams(location.search);
  const iso = (d, my) => d && my ? `${my.slice(2)}-${String(+my.slice(0, 2) + 1).padStart(2, '0')}-${d.padStart(2, '0')}` : null;
  const [hotel, from, to] = [url.get('qSlH'), iso(url.get('qCiD'), url.get('qCiMy')), iso(url.get('qCoD'), url.get('qCoMy'))];
  const searches = deep(sessionStorage.CACHE_STORAGE ?? '{}')['q#getSinglePropertyAvailabilityRaw'] ?? [];
  const hit = searches.findLast(s => s.response?.hotels?.[0]?.hotelMnemonic === hotel && s.parameters[0].startDate === from && s.parameters[0].endDate === to);
  const h = hit?.response.hotels[0];
  if (!h?.rateDetails?.offers?.length) return console.warn(`No room data for ${hotel} ${from} → ${to}. Open the hotel's room-rate page, let it finish loading, then rerun.`);
  const nights = Math.round((new Date(to) - new Date(from)) / 864e5);
  const cur = h.propertyCurrency;
  const usd = cur === 'USD' ? 1 : await fetch(`https://open.er-api.com/v6/latest/${cur}`).then(r => r.json()).then(j => j.rates.USD).catch(() => null);
  const names = Object.fromEntries(h.productDefinitions.map(p => [p.inventoryTypeCode, p.inventoryTypeName]));
  const rows = {};
  let freeNights = 0;
  for (const o of h.rateDetails.offers) for (const p of o.productUses) {
    if (p.numberOfAvailableProducts == null) continue;
    const r = rows[p.inventoryTypeCode] ??= { Room: names[p.inventoryTypeCode], Cash: '-', Points: '-', [`Cash/night (${cur})`]: '-', ...(cur !== 'USD' && { 'Cash/night (USD)': '-' }), 'Points/night': '-', 'Total points': '-', 'Cents/point': '-' };
    const n = p.numberOfAvailableProducts >= 9 ? '9+' : p.numberOfAvailableProducts;
    if (/^IVAN/.test(o.ratePlanCode)) {
      const pts = o.rewardNights?.pointsOnly;
      r.Points = n;
      if (pts?.totalPoints && !(r['Total points'] <= pts.totalPoints)) {
        r['Total points'] = pts.totalPoints;
        r['Points/night'] = Math.round(pts.totalPoints / nights);
        freeNights = Math.max(freeNights, (pts.daily ?? []).filter(d => d.points === 0 && d.originalPoints > 0).length);
      }
    } else {
      r.Cash = n;
      const price = parseFloat(o.totalRate?.average?.amountAfterTax);
      if (price && !(r[`Cash/night (${cur})`] <= price)) r[`Cash/night (${cur})`] = price;
    }
  }
  for (const r of Object.values(rows)) {
    const cash = r[`Cash/night (${cur})`] * usd;
    if (!(cash > 0)) continue;
    if (cur !== 'USD') r['Cash/night (USD)'] = +cash.toFixed(2);
    if (r['Total points'] > 0) r['Cents/point'] = +(cash * nights / r['Total points'] * 100).toFixed(2);
  }
  console.log(hotel, from, '→', to, `(${nights} nights)`, '| free reward nights applied:', freeNights);
  console.table(rows);
})()
