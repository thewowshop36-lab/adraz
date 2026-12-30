'use client';
import { use, useEffect, useState } from 'react';
import { sb, Logo, loadStores, saveStore, decodeStore, storeLink } from '../../lib';

export default function StorePage({ params }) {
  const { slug } = use(params);
  const [store, setStore] = useState(null);
  const [cart, setCart] = useState([]);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState('');
  const [manage, setManage] = useState(false);

  useEffect(() => {
    const d = new URLSearchParams(window.location.search).get('d');
    const fromLink = d ? decodeStore(d) : null;
    const local = loadStores()[slug];
    if (local) { setStore(local); setManage(true); }
    else if (fromLink) setStore({ ...fromLink, products: fromLink.products || [] });
    // Supabase (when connected) is the shared source for every Chrome.
    sb(`sellers?slug=eq.${encodeURIComponent(slug)}&select=*`).then(rows => {
      if (rows?.[0]) setStore(s => ({ ...(s || {}), store: rows[0].store_name, slug, email: rows[0].email, products: s?.products || [] }));
    });
    sb(`products?store_slug=eq.${encodeURIComponent(slug)}&select=*`).then(rows => {
      if (rows?.length) setStore(s => ({
        ...(s || { slug, store: slug }),
        products: rows.map(p => ({ name: p.name, cat: p.category, price: +p.price, cost: +p.supplier_cost, img: p.image_url, back: p.back_image_url || p.image_url, link: p.supplier_link, tag: 'Seller' })),
      }));
    });
  }, [slug]);

  function addProducts(rows) {
    rows = rows.map(r => ({ tag: 'Seller', cat: r.cat || 'Tops', back: r.back || r.img, ...r }));
    const upd = { ...store, products: [...rows, ...(store.products || [])] };
    setStore(upd); saveStore(upd);
    rows.forEach(p => sb('products', 'POST', { name: p.name, category: p.cat, price: p.price, supplier_cost: p.cost, supplier_link: p.link, image_url: p.img, back_image_url: p.back, seller_email: store.email, store_slug: slug }));
    setMsg(rows.length + ' product(s) added. Copy the new store link below and share it.');
  }
  function importText() {
    try {
      const raw = (form.import || '').trim();
      if (!raw) return setMsg('Paste CSV lines or JSON first.');
      const rows = raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').filter(Boolean).map(l => {
        const [name, price, cost, img, link, c] = l.split(',').map(s => s?.trim());
        return { name, price: +price, cost: +cost, img, link, cat: c || 'Tops' };
      });
      addProducts(rows);
    } catch { setMsg('Import format: name,price,cost,image,link,category'); }
  }
  const total = cart.reduce((s, p) => s + p.price, 0);
  function order(e) {
    e.preventDefault();
    sb('orders', 'POST', { customer_name: form.name, phone: form.phone, address: form.address, items: cart, total });
    const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '971500000000';
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(`ADRaz order from ${store.store} — AED ${total}\n` + cart.map(x => x.name).join('\n') + `\nName: ${form.name}\nPhone: ${form.phone}\nAddress: ${form.address}`)}`);
    setMsg('Order placed. Cash on delivery.'); setCart([]);
  }

  if (!store) return (
    <main><header className="top"><Logo /></header>
      <section className="section"><h2>Store not found</h2>
      <p className="fine">This store link is incomplete. Ask the seller for the full link, or <a href="/">open ADRaz</a> and create your own store.</p></section>
    </main>
  );

  return (
    <main>
      <header className="top"><Logo />
        <div className="topActions">
          <a className="pill" href="/">← ADRaz marketplace</a>
          <button className="pill dark" onClick={() => document.getElementById('bag')?.scrollIntoView({ behavior: 'smooth' })}>Bag ({cart.length})</button>
        </div>
      </header>

      <section className="section storeHead">
        <p className="eyebrow">ADRaz SELLER STORE</p>
        <h2>{store.store}</h2>
        <p className="fine">adraz.vercel.app/store/{slug} · Cash on delivery · WhatsApp order</p>
        <div className="linkBox">
          <input readOnly value={typeof window !== 'undefined' ? storeLink(store) : ''} onFocus={e => e.target.select()} />
          <button className="black" onClick={async () => { try { await navigator.clipboard.writeText(storeLink(store)); setMsg('Store link copied! Share it on WhatsApp, TikTok, Facebook.'); } catch { setMsg('Long-press the link to copy it.'); } }}>Copy store link</button>
        </div>
        {msg && <p className="msg">{msg}</p>}
      </section>

      <section className="section">
        <h2>{store.store} products</h2>
        {!(store.products || []).length && <p className="fine">No products yet. Seller: add your first product below.</p>}
        <div className="grid">
          {(store.products || []).map((p, i) => (
            <article className="prod" key={p.name + i}>
              <div className="prodImg">
                <img src={p.img} alt={p.name} loading="lazy" />
                {p.back && <img className="prodBack" src={p.back} alt={p.name + ' back'} loading="lazy" />}
                <span className="tag">{store.store}</span>
              </div>
              <h3>{p.name}</h3>
              <p>{p.cat} · <strong>AED {p.price}</strong></p>
              <div className="prodBtns"><button className="black" onClick={() => setCart([...cart, p])}>Add to bag</button></div>
            </article>
          ))}
        </div>
      </section>

      <section className="section sellerSec">
        <p className="eyebrow">SELLER MANAGE</p>
        <h2>Add / import products to {store.store}</h2>
        {!manage
          ? <button className="black" onClick={() => setManage(true)}>I am the seller — manage my store</button>
          : (
            <div className="cardForm">
              <h3>Quick add one product</h3>
              <input placeholder="Product name" onChange={e => setForm({ ...form, pname: e.target.value })} />
              <input placeholder="Selling price (AED)" inputMode="numeric" onChange={e => setForm({ ...form, pprice: e.target.value })} />
              <input placeholder="Supplier cost (AED)" inputMode="numeric" onChange={e => setForm({ ...form, pcost: e.target.value })} />
              <input placeholder="Product image link" onChange={e => setForm({ ...form, pimg: e.target.value })} />
              <input placeholder="Supplier product link" onChange={e => setForm({ ...form, plink: e.target.value })} />
              <input placeholder="Category (Hoodies, Tops, Bags…)" onChange={e => setForm({ ...form, pcat: e.target.value })} />
              <button className="black" onClick={() => {
                if (!form.pname || !form.pprice || !form.pimg) return setMsg('Name, price and image link are required.');
                addProducts([{ name: form.pname, price: +form.pprice, cost: +form.pcost || 0, img: form.pimg, link: form.plink, cat: form.pcat || 'Tops' }]);
              }}>Add product to my store</button>
              <h3 style={{ marginTop: 26 }}>Import many products</h3>
              <p>One per line: <code>name, selling price, supplier cost, image url, supplier link, category</code> — or paste a JSON array.</p>
              <textarea rows="5" placeholder={'Hoodie,189,100,https://image...,https://supplier...,Hoodies'} onChange={e => setForm({ ...form, import: e.target.value })} />
              <button className="black" onClick={importText}>Import products</button>
              <p className="fine">After adding, copy the store link at the top again — the new link carries your latest products to any Chrome.</p>
            </div>
          )}
      </section>

      <section id="bag" className="section">
        <h2>Your bag</h2>
        {!cart.length && <p className="fine">Bag is empty.</p>}
        {cart.map((p, i) => (
          <div className="cartRow" key={i}><img src={p.img} alt={p.name} />
            <div><strong>{p.name}</strong><small>{store.store}</small></div><b>AED {p.price}</b>
            <button className="pill" onClick={() => setCart(cart.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        {!!cart.length && (
          <form className="cardForm" onSubmit={order}>
            <h3>Total AED {total} (cash on delivery)</h3>
            <input required placeholder="Your name" onChange={e => setForm({ ...form, name: e.target.value })} />
            <input required placeholder="Phone / WhatsApp" onChange={e => setForm({ ...form, phone: e.target.value })} />
            <input required placeholder="Delivery address" onChange={e => setForm({ ...form, address: e.target.value })} />
            <button className="black big">Place order — COD + WhatsApp</button>
          </form>
        )}
      </section>

      <footer className="footer"><Logo /><p>{store.store} on ADRaz · Cash on delivery</p></footer>
    </main>
  );
}
