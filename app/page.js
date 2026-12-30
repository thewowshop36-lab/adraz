'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { sb, Logo, uniqueSlug, loadStores, saveStore, storeLink } from './lib';

const U = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;

// Real photographic products. back = a real back / reverse-angle photo.
const seed = [
  { name: 'Cloud Hoodie', cat: 'Hoodies', price: 189, cost: 100, tag: 'Bestseller', desc: 'Heavyweight fleece, kangaroo pocket, soft brushed inside.', img: U('photo-1556821840-3a63f95609a7'), back: U('photo-1578681994506-b8f463449011') },
  { name: 'Sunset Hoodie', cat: 'Hoodies', price: 199, cost: 105, tag: 'New', desc: 'Relaxed fit hoodie in warm sunset tones.', img: U('photo-1509942774463-acf339cf87d5'), back: U('photo-1620799140408-edc6dcb6d633') },
  { name: 'Street Tee', cat: 'Tops', price: 99, cost: 45, tag: 'Essential', desc: 'Premium cotton tee, clean street fit.', img: U('photo-1521572163474-6864f9cf17ab'), back: U('photo-1583743814966-8936f5b7be1a') },
  { name: 'Graphic Tee', cat: 'Tops', price: 119, cost: 52, tag: 'Trending', desc: 'Bold graphic print on heavy cotton.', img: U('photo-1503341504253-dff4815485f1'), back: U('photo-1576566588028-4147f3842f27') },
  { name: 'Denim Jacket', cat: 'Jackets', price: 249, cost: 130, tag: 'Iconic', desc: 'Classic washed denim, metal buttons.', img: U('photo-1551537482-f2075a1d41f2'), back: U('photo-1495121605193-b116b5b9c5fe') },
  { name: 'Leather Jacket', cat: 'Jackets', price: 449, cost: 240, tag: 'Premium', desc: 'Biker silhouette, quilted shoulders.', img: U('photo-1551028719-00167b16eac5'), back: U('photo-1520975954732-35dd22299614') },
  { name: 'Summer Dress', cat: 'Dresses', price: 179, cost: 85, tag: 'New', desc: 'Flowing summer dress, airy fabric.', img: U('photo-1595777457583-95e059d581b8'), back: U('photo-1572804013309-59a88b7e92f1') },
  { name: 'Evening Dress', cat: 'Dresses', price: 329, cost: 170, tag: 'Limited', desc: 'Elegant evening silhouette.', img: U('photo-1496747611176-843222e1e57c'), back: U('photo-1509631179647-0177331693ae') },
  { name: 'Tan Leather Bag', cat: 'Bags', price: 299, cost: 150, tag: 'Premium', desc: 'Structured leather tote, gold hardware.', img: U('photo-1584917865442-de89df76afd3'), back: U('photo-1548036328-c9fa89d128fa') },
  { name: 'City Backpack', cat: 'Bags', price: 229, cost: 115, tag: 'Travel', desc: 'Everyday backpack with laptop sleeve.', img: U('photo-1553062407-98eeb64c6a62'), back: U('photo-1547949003-9792a18a2601') },
  { name: 'Runner Shoes', cat: 'Shoes', price: 279, cost: 140, tag: 'Sport', desc: 'Feather-light knit runner.', img: U('photo-1542291026-7eec264c27ff'), back: U('photo-1595950653106-6c9ebd614d3a') },
  { name: 'White Sneakers', cat: 'Shoes', price: 259, cost: 128, tag: 'Essential', desc: 'Clean minimal sneakers for every outfit.', img: U('photo-1549298916-b41d501d3772'), back: U('photo-1600185365483-26d7a4cc7519') },
  { name: 'Classic Cap', cat: 'Caps', price: 69, cost: 30, tag: 'Essential', desc: 'Six-panel cap, adjustable strap at back.', img: U('photo-1588850561407-ed78c282e89b'), back: U('photo-1521369909029-2afed882baee') },
  { name: 'Cargo Trousers', cat: 'Trousers', price: 159, cost: 75, tag: 'Trending', desc: 'Relaxed cargo with deep pockets.', img: U('photo-1624378439575-d8705ad7ae80'), back: U('photo-1594633312681-425c7b97ccd1') },
];
const cats = ['All', 'Hoodies', 'Tops', 'Jackets', 'Dresses', 'Bags', 'Shoes', 'Caps', 'Trousers'];
const catImg = {
  Hoodies: U('photo-1556821840-3a63f95609a7', 600), Tops: U('photo-1521572163474-6864f9cf17ab', 600),
  Jackets: U('photo-1551028719-00167b16eac5', 600), Dresses: U('photo-1595777457583-95e059d581b8', 600),
  Bags: U('photo-1584917865442-de89df76afd3', 600), Shoes: U('photo-1542291026-7eec264c27ff', 600),
  Caps: U('photo-1588850561407-ed78c282e89b', 600), Trousers: U('photo-1624378439575-d8705ad7ae80', 600),
};
const colors = [
  { name: 'Original', hex: '#d8cfc0', filter: 'none' },
  { name: 'Black', hex: '#171512', filter: 'grayscale(.7) brightness(.55)' },
  { name: 'Ocean', hex: '#2563eb', filter: 'hue-rotate(180deg) saturate(1.3)' },
  { name: 'Orange', hex: '#f26522', filter: 'sepia(.6) hue-rotate(-25deg) saturate(2)' },
  { name: 'Rose', hex: '#e58bb1', filter: 'sepia(.5) hue-rotate(300deg) saturate(1.6)' },
];

export default function Home() {
  const [products, setProducts] = useState(seed);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [pos, setPos] = useState(0);            // rail position, fractional index
  const [open, setOpen] = useState(null);
  const [cart, setCart] = useState([]);
  const [drawer, setDrawer] = useState(false);
  const [seller, setSeller] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState('');
  const drag = useRef(null);
  const vel = useRef(0);
  const raf = useRef(null);

  useEffect(() => {
    sb('products?select=*').then(d => {
      if (d?.length) setProducts(d.map(p => ({ name: p.name, cat: p.category, price: +p.price, cost: +p.supplier_cost, img: p.image_url, back: p.back_image_url || p.image_url, tag: 'Seller', desc: '' })));
    });
    try { const s = localStorage.getItem('adraz-seller'); if (s) setSeller(JSON.parse(s)); } catch {}
  }, []);

  const list = useMemo(
    () => products.filter(p => (cat === 'All' || p.cat === cat) && p.name.toLowerCase().includes(q.toLowerCase())),
    [products, cat, q]
  );
  useEffect(() => { setPos(0); }, [cat, q]);

  const focus = Math.max(0, Math.min(list.length - 1, Math.round(pos)));
  const total = cart.reduce((s, p) => s + p.price * (p.qty || 1), 0);

  // ---- rail drag with inertia + snap ----
  function railDown(e) {
    cancelAnimationFrame(raf.current);
    drag.current = { x: e.clientX, pos, moved: false, last: e.clientX, t: performance.now() };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function railMove(e) {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) d.moved = true;
    const now = performance.now();
    vel.current = (e.clientX - d.last) / Math.max(1, now - d.t);
    d.last = e.clientX; d.t = now;
    const spacing = window.innerWidth < 760 ? 210 : 285;
    setPos(Math.max(-0.4, Math.min(list.length - 0.6, d.pos - dx / spacing)));
  }
  function railUp() {
    const d = drag.current; drag.current = null;
    if (!d) return;
    let p = pos, v = -vel.current * 14; // index velocity
    const step = () => {
      p += v * 0.016; v *= 0.92;
      const target = Math.max(0, Math.min(list.length - 1, Math.round(p)));
      if (Math.abs(v) < 1.2) { p += (target - p) * 0.18; if (Math.abs(target - p) < 0.01) { setPos(target); return; } }
      p = Math.max(-0.4, Math.min(list.length - 0.6, p));
      setPos(p);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }
  function openProduct(p) { setOpen(p); }
  function add(p, n = 1, opts = {}) {
    setCart(c => [...c, { ...p, qty: n, size: opts.size || 'M', color: opts.color || 'Original' }]);
    setDrawer(true); setOpen(null);
  }
  async function order(e) {
    e.preventDefault();
    await sb('orders', 'POST', { customer_name: form.name, phone: form.phone, address: form.address, items: cart, total });
    const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '971500000000';
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent('ADRaz order — AED ' + total + '\n' + cart.map(x => `${x.name} x${x.qty || 1}`).join('\n') + `\nName: ${form.name}\nPhone: ${form.phone}\nAddress: ${form.address}`)}`);
    setMsg('Order placed. Cash on delivery — pay when your parcel arrives.');
    setCart([]);
  }
  function importText() {
    try {
      let rows;
      const raw = (form.import || '').trim();
      if (!raw) return setMsg('Paste CSV lines or JSON first.');
      if (raw.startsWith('[')) rows = JSON.parse(raw);
      else rows = raw.split('\n').filter(Boolean).map(l => {
        const [name, price, cost, img, link, c] = l.split(',').map(s => s?.trim());
        return { name, price: +price, cost: +cost, img, link, cat: c || 'Tops', back: img };
      });
      rows = rows.map(r => ({ tag: 'Seller', desc: 'Imported by ' + (seller?.store || 'seller'), back: r.back || r.img, cat: r.cat || 'Tops', storeSlug: seller?.slug, ...r }));
      setProducts([...rows, ...products]);
      if (seller) { const upd = { ...seller, products: [...rows, ...(seller.products || [])] }; setSeller(upd); saveStore(upd); }
      rows.forEach(p => sb('products', 'POST', { name: p.name, category: p.cat, price: p.price, supplier_cost: p.cost, supplier_link: p.link, image_url: p.img, back_image_url: p.back, seller_email: seller?.email, store_slug: seller?.slug }));
      setMsg(rows.length + ' products imported. Your store link below now shows them — copy and share it.');
    } catch { setMsg('Import format check karein — name,price,cost,image,link,category'); }
  }

  return (
    <main>
      <header className="top">
        <Logo />
        <nav className="navLinks">
          {['Hoodies', 'Jackets', 'Dresses', 'Bags', 'Shoes'].map(c => (
            <button key={c} onClick={() => setCat(c)}>{c}</button>
          ))}
        </nav>
        <div className="topActions">
          <input className="search" placeholder="Search products" value={q} onChange={e => setQ(e.target.value)} />
          <button className="pill" onClick={() => document.getElementById('seller')?.scrollIntoView({ behavior: 'smooth' })}>Sell on ADRaz</button>
          <button className="pill dark" onClick={() => setDrawer(true)}>Bag ({cart.length})</button>
        </div>
      </header>

      {/* ---------- HERO RAIL ---------- */}
      <section className="hero">
        <div className="heroHead">
          <p className="eyebrow">NEW COLLECTION · 3D MARKETPLACE</p>
          <h1>Wear the <em>future.</em></h1>
          <p className="heroSub">Drag the rail. Every piece turns in 3D — front, side and back.</p>
        </div>
        <div className="cats">
          {cats.map(c => <button key={c} className={'pill ' + (cat === c ? 'on' : '')} onClick={() => setCat(c)}>{c}</button>)}
        </div>

        <div className="railStage">
          <div className="railBar" />
          <button className="arrow left" aria-label="Previous" onClick={() => setPos(p => Math.max(0, Math.round(p) - 1))}>‹</button>
          <button className="arrow right" aria-label="Next" onClick={() => setPos(p => Math.min(list.length - 1, Math.round(p) + 1))}>›</button>
          <div
            className="rail"
            onPointerDown={railDown} onPointerMove={railMove} onPointerUp={railUp} onPointerCancel={railUp}
          >
            {list.map((p, i) => {
              const d = i - pos;                       // distance from centre
              const ad = Math.abs(d);
              const style = {
                transform: `translate(-50%,0) translateX(${d * (typeof window !== 'undefined' && window.innerWidth < 760 ? 72 : 82)}%) rotateY(${Math.max(-52, Math.min(52, -d * 34))}deg) scale(${Math.max(0.68, 1.06 - ad * 0.16)})`,
                opacity: Math.max(0.18, 1 - ad * 0.34),
                filter: `blur(${Math.min(5, ad * 2.2)}px) saturate(${Math.max(0.5, 1 - ad * 0.22)})`,
                zIndex: 50 - Math.round(ad * 10),
              };
              return (
                <article
                  key={p.name + i}
                  className={'hang ' + (i === focus ? 'focus' : '')}
                  style={style}
                  onClick={() => { if (!drag.current?.moved) (i === focus ? openProduct(p) : setPos(i)); }}
                >
                  <div className="hanger"><span className="hook" /><span className="bar" /></div>
                  <div className="hangImg">
                    <img src={p.img} alt={p.name} draggable="false" />
                    {p.tag && <span className="tag">{p.tag}</span>}
                    <span className="priceTag">AED {p.price}</span>
                  </div>
                  <div className="hangMeta">
                    <h3>{p.name}</h3>
                    <p>{p.cat} · AED {p.price}</p>
                    {i === focus && <button className="pill on" onClick={e => { e.stopPropagation(); openProduct(p); }}>Open 3D · rotate</button>}
                  </div>
                </article>
              );
            })}
            {!list.length && <p className="empty">No products found. Try another search.</p>}
          </div>
          <div className="railFoot">
            <span className="counter">{String(focus + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</span>
            <span className="dots">{list.map((_, i) => <i key={i} className={i === focus ? 'on' : ''} onClick={() => setPos(i)} />)}</span>
            <span className="dragHint">← drag →</span>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marqueeTrack">
          {Array(2).fill('ADRaz ✦ HOODIES ✦ JACKETS ✦ DRESSES ✦ BAGS ✦ SHOES ✦ CAPS ✦ CASH ON DELIVERY ✦ SELL & EARN ✦ ').map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>

      {/* ---------- ARCH CATEGORIES ---------- */}
      <section className="section reveal">
        <p className="eyebrow">SHOP BY CATEGORY</p>
        <h2>Categories A to Z</h2>
        <div className="arch">
          {cats.slice(1).map(c => (
            <button key={c} className="archCard" onClick={() => { setCat(c); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <span className="archImg"><img src={catImg[c]} alt={c} loading="lazy" /></span>
              <strong>{c}</strong><small>Shop now →</small>
            </button>
          ))}
        </div>
      </section>

      {/* ---------- TRY THE LOOK ---------- */}
      <section className="section look">
        <p className="eyebrow">TRY THE LOOK</p>
        <h2>One rail, full outfit</h2>
        <div className="lookRow">
          {[seed[5], seed[0], seed[10], seed[8]].map(p => (
            <article key={p.name} className="lookCard" onClick={() => openProduct(p)}>
              <img src={p.img} alt={p.name} loading="lazy" />
              <div><strong>{p.name}</strong><span>AED {p.price}</span></div>
            </article>
          ))}
        </div>
        <button className="black wide" onClick={() => { [seed[5], seed[0], seed[10]].forEach(p => setCart(c => [...c, { ...p, qty: 1 }])); setDrawer(true); }}>
          Add full look to bag
        </button>
      </section>

      {/* ---------- GRID ---------- */}
      <section className="section">
        <p className="eyebrow">{cat === 'All' ? 'ALL PRODUCTS' : cat.toUpperCase()}</p>
        <h2>{cat === 'All' ? 'The collection' : cat}</h2>
        <div className="grid">
          {list.map((p, i) => (
            <article className="prod" key={p.name + i}>
              <div className="prodImg" onClick={() => openProduct(p)}>
                <img src={p.img} alt={p.name} loading="lazy" />
                <img className="prodBack" src={p.back} alt={p.name + ' back'} loading="lazy" />
                {p.tag && <span className="tag">{p.tag}</span>}
              </div>
              <h3>{p.name}</h3>
              <p>{p.cat} · <strong>AED {p.price}</strong></p>
              <div className="prodBtns">
                <button className="pill" onClick={() => openProduct(p)}>3D view</button>
                <button className="black" onClick={() => add(p)}>Add to bag</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- SELLER ---------- */}
      <section id="seller" className="section sellerSec">
        <p className="eyebrow">SELLER / DROPSHIPPING</p>
        <h2>Open your store. Import. Earn the profit.</h2>
        <p className="heroSub">Like Shopify dropshipping and Markaz — create a store, import products from any supplier, set your price. Customer pays cash on delivery, you forward the order to the supplier and keep the difference.</p>
        {!seller ? (
          <form className="cardForm" onSubmit={e => {
            e.preventDefault();
            const slug = uniqueSlug(form.store, Object.keys(loadStores()));
            const s = { email: form.email, store: form.store, slug, products: [] };
            setSeller(s); saveStore(s);
            sb('sellers', 'POST', { email: s.email, store_name: s.store, slug });
            setMsg('Store live! Your store link is below — copy it and share anywhere.');
          }}>
            <input required type="email" placeholder="Seller email" onChange={e => setForm({ ...form, email: e.target.value })} />
            <input required placeholder="Store name" onChange={e => setForm({ ...form, store: e.target.value })} />
            <button className="black">Create seller store</button>
          </form>
        ) : (
          <div className="cardForm">
            <h3>{seller.store}</h3>
            <p className="fine">Your live store link — anyone opening it in Chrome sees only your products:</p>
            <div className="linkBox">
              <input readOnly value={typeof window !== 'undefined' ? storeLink(seller) : '/store/' + seller.slug} onFocus={e => e.target.select()} />
              <button className="black" onClick={async () => { try { await navigator.clipboard.writeText(storeLink(seller)); setMsg('Store link copied!'); } catch { setMsg('Long-press the link to copy it.'); } }}>Copy link</button>
              <a className="pill" href={typeof window !== 'undefined' ? storeLink(seller) : '#'} target="_blank" rel="noreferrer">Open my store ↗</a>
            </div>
            <p>Import products — one per line:<br /><code>name, selling price, supplier cost, image url, supplier link, category</code><br />or paste a JSON array.</p>
            <textarea rows="6" placeholder={'Hoodie,189,100,https://image...,https://supplier...,Hoodies'} onChange={e => setForm({ ...form, import: e.target.value })} />
            <button className="black" onClick={importText}>Import products</button>
            <div className="profitBox">
              <span>Selling price <b>AED 189</b></span><span>Supplier cost <b>AED 100</b></span><span className="profit">Your profit <b>AED 89</b></span>
            </div>
            <button className="pill" onClick={() => { setSeller(null); try { localStorage.removeItem('adraz-seller'); } catch {} }}>Sign out store</button>
          </div>
        )}
        {msg && <p className="msg">{msg}</p>}
      </section>

      <footer className="footer">
        <Logo />
        <p>Cash on delivery · WhatsApp order · Seller marketplace</p>
        <p className="fine">ADRaz — drag it, turn it, wear it.</p>
      </footer>

      {open && <ProductModal key={open.name} p={open} onClose={() => setOpen(null)} onAdd={add} />}

      {/* ---------- CART DRAWER ---------- */}
      {drawer && (
        <div className="scrim" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()}>
            <button className="pill" onClick={() => setDrawer(false)}>✕ Close</button>
            <h2>Your bag</h2>
            {!cart.length && <p>Bag is empty. Drag the rail and pick a piece.</p>}
            {cart.map((p, i) => (
              <div className="cartRow" key={i}>
                <img src={p.img} alt={p.name} />
                <div><strong>{p.name}</strong><small>{p.size || 'M'} · {p.color || 'Original'} · x{p.qty || 1}</small></div>
                <b>AED {p.price * (p.qty || 1)}</b>
                <button className="pill" onClick={() => setCart(cart.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            {!!cart.length && (
              <>
                <h3>Total AED {total} <small>(cash on delivery)</small></h3>
                <form onSubmit={order}>
                  <input required placeholder="Your name" onChange={e => setForm({ ...form, name: e.target.value })} />
                  <input required placeholder="Phone / WhatsApp" onChange={e => setForm({ ...form, phone: e.target.value })} />
                  <input required placeholder="Delivery address" onChange={e => setForm({ ...form, address: e.target.value })} />
                  <button className="black big">Place order — COD + WhatsApp</button>
                </form>
              </>
            )}
            {msg && <p className="msg">{msg}</p>}
          </aside>
        </div>
      )}
    </main>
  );
}

// 360 view runs on refs + rAF and writes transform directly to the DOM,
// so rotating never re-renders the page (that froze/reloaded the product).
function ProductModal({ p, onClose, onAdd }) {
  const [auto, setAuto] = useState(true);
  const [size, setSize] = useState('M');
  const [color, setColor] = useState(colors[0]);
  const [qty, setQty] = useState(1);
  const [face, setFace] = useState(0);
  const angle = useRef(0);
  const spinRef = useRef(null);
  const pillRef = useRef(null);
  const dragX = useRef(null);

  function paint() {
    const norm = ((angle.current % 360) + 360) % 360;
    if (spinRef.current) spinRef.current.style.transform = `rotateY(${angle.current}deg)`;
    const label = norm < 45 || norm > 315 ? 'Front' : norm < 135 ? 'Side' : norm < 225 ? 'Back' : 'Side';
    if (pillRef.current) pillRef.current.textContent = `${Math.round(norm)}° · ${label} · drag to rotate 360°`;
  }
  useEffect(() => {
    paint();
    document.body.style.overflow = 'hidden';
    const esc = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc); };
  }, []);
  useEffect(() => {
    if (!auto) return;
    let raf, last = performance.now();
    const tick = now => {
      if (!document.hidden && dragX.current === null) {
        angle.current = (angle.current + Math.min(50, now - last) * 0.045) % 360;
        paint();
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [auto]);

  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="stage">
          <div className="hanger big"><span className="hook" /><span className="bar" /></div>
          <div
            ref={spinRef}
            className="spin"
            onPointerDown={e => { dragX.current = e.clientX; setAuto(false); e.currentTarget.setPointerCapture?.(e.pointerId); }}
            onPointerMove={e => { if (dragX.current !== null) { angle.current += (e.clientX - dragX.current) * 0.9; dragX.current = e.clientX; paint(); } }}
            onPointerUp={() => { dragX.current = null; setFace(Math.round((((angle.current % 360) + 360) % 360) / 90) % 4); }}
            onPointerCancel={() => { dragX.current = null; }}
          >
            <img src={p.img} alt={p.name + ' front'} draggable="false" decoding="async" style={{ filter: color.filter }} />
            <img className="backFace" src={p.back} alt={p.name + ' back'} draggable="false" decoding="async" style={{ filter: color.filter }} />
          </div>
          <div className="shadow" />
          <p className="anglePill" ref={pillRef}>0° · Front · drag to rotate 360°</p>
          <div className="thumbs">
            {[['Front', 0, p.img], ['Side', 90, p.img], ['Back', 180, p.back], ['Side', 270, p.back]].map(([label, a, src], i) => (
              <button key={label + a} className={'thumb ' + (face === i ? 'on' : '')} onClick={() => { setAuto(false); angle.current = a; setFace(i); paint(); }}>
                <img src={src} alt={label} loading="lazy" /><small>{label} {a}°</small>
              </button>
            ))}
          </div>
          <div className="stageBtns">
            <button className="pill" onClick={() => setAuto(!auto)}>Auto rotate {auto ? 'OFF' : 'ON'}</button>
            <button className="pill on" onClick={() => { setAuto(false); angle.current = 180; setFace(2); paint(); }}>Back side</button>
          </div>
        </div>
        <div className="detail">
          <button className="pill closeBtn" onClick={onClose}>✕ Close</button>
          <p className="eyebrow">{p.cat} {p.tag ? '· ' + p.tag : ''}</p>
          <h2>{p.name}</h2>
          <h3 className="price">AED {p.price}</h3>
          <p>{p.desc}</p>
          <p className="fine">Front and back are real photos. Side angle is illustrative until the seller adds a side photo.</p>
          <h4>Colour — {color.name}</h4>
          <div className="swatches">
            {colors.map(c => (
              <button key={c.name} title={c.name} className={'swatch ' + (color.name === c.name ? 'on' : '')} style={{ background: c.hex }} onClick={() => setColor(c)} />
            ))}
          </div>
          <h4>Size</h4>
          <div className="sizes">
            {['S', 'M', 'L', 'XL'].map(s2 => <button key={s2} className={'pill ' + (size === s2 ? 'on' : '')} onClick={() => setSize(s2)}>{s2}</button>)}
          </div>
          <p className="fine">Measurements — S: chest 96cm · M: 102cm · L: 108cm · XL: 114cm</p>
          <h4>Quantity</h4>
          <div className="sizes">
            <button className="pill" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
            <strong>{qty}</strong>
            <button className="pill" onClick={() => setQty(qty + 1)}>+</button>
          </div>
          <button className="black big" onClick={() => onAdd(p, qty, { size, color: color.name })}>Add to bag — AED {p.price * qty}</button>
          <p className="fine">Cash on delivery · WhatsApp confirmation · Easy size exchange</p>
        </div>
      </div>
    </div>
  );
}
