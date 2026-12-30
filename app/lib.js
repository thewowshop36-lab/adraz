export async function sb(path, method = 'GET', body) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const r = await fetch(`${url}/rest/v1/${path}`, {
      method,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return r.ok ? r.json() : null;
  } catch { return null; }
}

export function slugify(name) {
  const s = (name || 'store').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'store';
}

export function uniqueSlug(name, taken) {
  let base = slugify(name), slug = base, n = 2;
  while (taken.includes(slug)) slug = `${base}-${n++}`;
  return slug;
}

export function loadStores() {
  try { return JSON.parse(localStorage.getItem('adraz-stores') || '{}'); } catch { return {}; }
}
export function saveStore(store) {
  try {
    const all = loadStores();
    all[store.slug] = store;
    localStorage.setItem('adraz-stores', JSON.stringify(all));
    localStorage.setItem('adraz-seller', JSON.stringify(store));
  } catch {}
}

// Store data travels inside the share link (?d=...) so the link opens with
// the seller's products in any Chrome, even before Supabase is connected.
export function encodeStore(store) {
  const slim = {
    slug: store.slug, store: store.store,
    // Customer-facing only: supplier cost / SKU / link must never travel in
    // the share link — anyone can decode it. Seller keeps full data locally
    // (and in Supabase when connected).
    products: (store.products || []).slice(0, 60).map(p => ({
      name: p.name, cat: p.cat, price: p.price, img: p.img, back: p.back, cur: p.cur,
    })),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(slim));
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeStore(d) {
  try {
    const bin = atob(d.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}
export function storeLink(store) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/store/${store.slug}?d=${encodeStore(store)}`;
}

export function Logo() {
  return (
    <a className="logo" href="/" aria-label="ADRaz home">
      <span className="logoAdr">ADR</span><span className="logoAz">az</span>
      <svg className="logoSmile" viewBox="0 0 120 22" aria-hidden="true">
        <path d="M4 4 Q60 26 108 6" fill="none" stroke="#f26522" strokeWidth="7" strokeLinecap="round" />
        <path d="M96 2 L112 5 L101 16" fill="none" stroke="#f26522" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}
