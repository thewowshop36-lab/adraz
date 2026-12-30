'use client';
import { useEffect, useState } from 'react';
import { sb } from './lib';

// ---------------------------------------------------------------------------
// Dropshipping: ADRaz never stocks or delivers. Products are imported from
// Markaz / Shopify / WooCommerce / Excel CSV, the seller adds a margin, and
// when a customer orders, the seller forwards the order packet to Markaz (or
// the supplier), who packs, delivers and collects COD. Markaz has no public
// API, so forwarding is one-tap manual: copy packet / WhatsApp / open Markaz.
// Supplier SKU, link and cost are seller-only: never rendered for customers
// and stripped from share links (see encodeStore in lib.js).
// ---------------------------------------------------------------------------

export const MARKAZ_URL = 'https://www.markaz.app';
export const DELIVERY_NOTE =
  'Delivery Markaz / supplier karega — ADRaz stock nahi rakhta aur khud delivery nahi karta. ' +
  'Customer cash on delivery dega, parcel Markaz bhejega, aap ka profit aap ko milega.';

// ---- CSV parsing (quoted fields, BOM, comma / semicolon / tab) ----
export function parseCSV(text) {
  const src = text.replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/)[0] || '';
  const delim = ['\t', ';', ','].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQ) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(f => f.trim())) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(f => f.trim())) rows.push(row);
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map(h => h.trim());
  const records = rows.slice(1).map(r => Object.fromEntries(headers.map((h, i) => [h, (r[i] || '').trim()])));
  return { headers, records };
}

const num = v => parseFloat(String(v || '').replace(/[^0-9.]/g, '')) || 0;
const pick = (rec, names) => {
  for (const n of names) {
    const k = Object.keys(rec).find(h => h.toLowerCase() === n.toLowerCase());
    if (k && rec[k]) return rec[k];
  }
  return '';
};

function supplierOf(sku, link, fallback) {
  if (/^MKZ-/i.test(sku || '') || /markaz/i.test(link || '')) return 'Markaz';
  return fallback || 'Supplier';
}

// Parse any supported export into ADRaz products. `marginPct` is added on
// top of supplier cost to make the customer selling price.
export function parseImport(raw, marginPct = 30) {
  const text = (raw || '').trim();
  if (!text) throw new Error('empty');
  const sell = cost => Math.round(cost * (1 + marginPct / 100));

  if (text.startsWith('[')) {
    return JSON.parse(text).map(r => {
      const cost = num(r.cost ?? r.supplier_cost ?? r.price);
      const sku = r.sku || '';
      return {
        name: r.name || r.title, cat: r.cat || r.category || 'Tops',
        cost, price: r.price && r.cost ? num(r.price) : sell(cost),
        img: r.img || r.image, back: r.back || r.img || r.image,
        sku, link: r.link || r.url || '', supplier: supplierOf(sku, r.link, r.supplier),
        cur: /^MKZ-/i.test(sku) ? 'PKR' : (r.cur || 'AED'),
      };
    }).filter(p => p.name && p.img);
  }

  const { headers, records } = parseCSV(text);
  const has = h => headers.some(x => x.toLowerCase() === h.toLowerCase());
  let out = [];

  if (has('Handle') && has('Variant Price')) {
    // Shopify product export (Markaz sellers export this format too).
    // One product = many rows (variants/images); group by Handle.
    const byHandle = new Map();
    for (const r of records) {
      const h = r.Handle || r.Title;
      if (!byHandle.has(h)) byHandle.set(h, []);
      byHandle.get(h).push(r);
    }
    for (const rows of byHandle.values()) {
      const head = rows.find(r => r.Title) || rows[0];
      const images = rows.map(r => r['Image Src']).filter(Boolean);
      const sku = pick(head, ['Variant SKU', 'SKU']) || rows.map(r => r['Variant SKU']).find(Boolean) || '';
      const cost = num(head['Variant Price']) || num(rows.map(r => r['Variant Price']).find(Boolean));
      const link = pick(head, ['Variant Barcode']) && /^https?:/.test(head['Variant Barcode']) ? head['Variant Barcode'] : '';
      out.push({
        name: head.Title, cat: pick(head, ['Type', 'Product Category', 'Tags']).split(',')[0] || 'Tops',
        cost, price: sell(cost), img: images[0], back: images[1] || images[0],
        sku, link, supplier: supplierOf(sku, link, 'Shopify'),
        cur: /^MKZ-/i.test(sku) ? 'PKR' : 'AED',
        desc: (head['Body (HTML)'] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160),
      });
    }
  } else if (has('Regular price') || has('Images')) {
    // WooCommerce product export.
    out = records.filter(r => r.Name).map(r => {
      const images = (r.Images || '').split(',').map(s => s.trim()).filter(Boolean);
      const cost = num(r['Regular price']) || num(r['Sale price']);
      const sku = r.SKU || '';
      return {
        name: r.Name, cat: (r.Categories || 'Tops').split(/[>,]/)[0].trim() || 'Tops',
        cost, price: sell(cost), img: images[0], back: images[1] || images[0],
        sku, link: '', supplier: supplierOf(sku, '', 'WooCommerce'),
        cur: /^MKZ-/i.test(sku) ? 'PKR' : 'AED',
      };
    });
  } else if (headers.length > 1 && records.length && pick(records[0], ['Title', 'Name', 'Product', 'Product Name'])) {
    // Generic Excel / Google Sheets CSV with a header row.
    out = records.map(r => {
      const sku = pick(r, ['SKU', 'Variant SKU', 'Code']);
      const link = pick(r, ['Link', 'URL', 'Supplier Link', 'Product Link']);
      const cost = num(pick(r, ['Cost', 'Supplier Cost', 'Variant Price', 'Price', 'Wholesale Price']));
      const img = pick(r, ['Image Src', 'Image', 'Image URL', 'Images']).split(',')[0].trim();
      return {
        name: pick(r, ['Title', 'Name', 'Product', 'Product Name']),
        cat: pick(r, ['Category', 'Type', 'Cat']) || 'Tops',
        cost, price: sell(cost), img, back: img, sku, link,
        supplier: supplierOf(sku, link, pick(r, ['Supplier']) || 'Supplier'),
        cur: /^MKZ-/i.test(sku) ? 'PKR' : 'AED',
      };
    });
  } else {
    // Simple ADRaz lines: name, selling price, supplier cost, image, link, category[, sku]
    out = text.split('\n').filter(Boolean).map(l => {
      const [name, price, cost, img, link, cat, sku] = l.split(',').map(s => s?.trim());
      return {
        name, price: num(price), cost: num(cost), img, back: img, link: link || '',
        cat: cat || 'Tops', sku: sku || '', supplier: supplierOf(sku, link),
        cur: /^MKZ-/i.test(sku || '') ? 'PKR' : 'AED',
      };
    });
  }
  out = out.filter(p => p.name && p.img && p.price > 0);
  if (!out.length) throw new Error('no products parsed');
  return out.map(p => ({ tag: 'Seller', ...p }));
}

// ---- orders (seller side) ----
export function loadOrders() {
  try { return JSON.parse(localStorage.getItem('adraz-orders') || '[]'); } catch { return []; }
}
export function saveOrders(orders) {
  try { localStorage.setItem('adraz-orders', JSON.stringify(orders.slice(0, 200))); } catch {}
}

// Customer checkout creates the order; supplier fields stay in the record
// (seller dashboard + Supabase), never on the customer screen.
export function createOrder({ store, customer, cart }) {
  const items = cart.map(p => ({
    name: p.name, qty: p.qty || 1, size: p.size || '', color: p.color || '',
    price: p.price, cost: p.cost || 0, sku: p.sku || '', link: p.link || '',
    supplier: p.supplier || 'Supplier', cur: p.cur || 'AED',
  }));
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const profit = items.reduce((s, i) => s + (i.price - i.cost) * i.qty, 0);
  const order = {
    id: 'AD' + Date.now().toString(36).toUpperCase(),
    created: new Date().toISOString(),
    storeSlug: store?.slug || '', storeName: store?.store || 'ADRaz',
    customer, items, total, profit, cur: items[0]?.cur || 'AED', status: 'pending',
  };
  saveOrders([order, ...loadOrders()]);
  sb('orders', 'POST', {
    customer_name: customer.name, phone: customer.phone, address: customer.address,
    items, total, status: 'pending', store_slug: order.storeSlug, profit,
  });
  return order;
}

export function forwardPacket(o) {
  const lines = [
    `FORWARD TO ${o.items[0]?.supplier === 'Markaz' ? 'MARKAZ' : 'SUPPLIER'} — ADRaz order ${o.id}`,
    `Store: ${o.storeName}`,
    '',
    ...o.items.map(i =>
      `• ${i.name}${i.sku ? ` [SKU: ${i.sku}]` : ''} x${i.qty}` +
      `${i.size ? ` · Size ${i.size}` : ''}${i.color && i.color !== 'Original' ? ` · ${i.color}` : ''}` +
      `\n  Supplier cost: ${i.cur} ${i.cost * i.qty}${i.link ? `\n  ${i.link}` : ''}`),
    '',
    `Customer: ${o.customer.name}`,
    `Phone: ${o.customer.phone}`,
    `Address: ${o.customer.address}`,
    `COD collect from customer: ${o.cur} ${o.total}`,
    `Seller profit: ${o.cur} ${o.profit}`,
    'Delivery: Markaz/supplier parcel bhejega, ADRaz delivery nahi karta.',
  ];
  return lines.join('\n');
}

const STATUS = ['pending', 'forwarded', 'delivered'];

// Seller dashboard: orders with Forward-to-Markaz packet + status + profit.
export function OrdersPanel({ storeSlug }) {
  const [orders, setOrders] = useState([]);
  const [copied, setCopied] = useState('');
  useEffect(() => { setOrders(loadOrders().filter(o => !storeSlug || o.storeSlug === storeSlug)); }, [storeSlug]);

  function setStatus(id, status) {
    const all = loadOrders().map(o => (o.id === id ? { ...o, status } : o));
    saveOrders(all);
    setOrders(all.filter(o => !storeSlug || o.storeSlug === storeSlug));
  }
  const profit = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (o.profit || 0), 0);

  return (
    <div className="cardForm ordersPanel">
      <h3>Orders — Forward to Markaz</h3>
      <p className="fine">{DELIVERY_NOTE}</p>
      <p className="fine">
        Markaz ka koi auto API nahi hai: order aane par packet copy karke Markaz app mein
        order place karein, phir status “forwarded” kar dein. Parcel Markaz deliver karega.
      </p>
      <div className="profitBox">
        <span>Orders <b>{orders.length}</b></span>
        <span>Pending <b>{orders.filter(o => o.status === 'pending').length}</b></span>
        <span className="profit">Total profit <b>{orders[0]?.cur || 'AED'} {profit}</b></span>
      </div>
      {!orders.length && <p className="fine">Abhi koi order nahi. Customer order karega to packet yahan banega.</p>}
      {orders.map(o => (
        <article key={o.id} className="orderCard">
          <div className="orderHead">
            <strong>{o.id}</strong>
            <span className={'statusPill ' + o.status}>{o.status}</span>
            <span>{o.cur} {o.total} COD · profit {o.cur} {o.profit}</span>
          </div>
          <p className="fine">
            {o.customer.name} · {o.customer.phone} · {o.customer.address}<br />
            {o.items.map(i => `${i.name}${i.sku ? ` [${i.sku}]` : ''} x${i.qty}`).join(', ')}
          </p>
          <pre className="packet">{forwardPacket(o)}</pre>
          <div className="orderBtns">
            <button className="black" onClick={async () => {
              try { await navigator.clipboard.writeText(forwardPacket(o)); setCopied(o.id); } catch {}
            }}>{copied === o.id ? 'Copied ✓' : 'Copy packet'}</button>
            <a className="pill" target="_blank" rel="noreferrer"
               href={`https://wa.me/?text=${encodeURIComponent(forwardPacket(o))}`}>WhatsApp packet</a>
            <a className="pill" target="_blank" rel="noreferrer" href={MARKAZ_URL}>Open Markaz ↗</a>
            {STATUS.map(s => (
              <button key={s} className={'pill ' + (o.status === s ? 'on' : '')} onClick={() => setStatus(o.id, s)}>{s}</button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

// Import box shared by homepage seller section and store manage panel.
export function ImportBox({ onImport, setMsg }) {
  const [raw, setRaw] = useState('');
  const [margin, setMargin] = useState(30);

  function run(text) {
    try {
      const rows = parseImport(text ?? raw, margin);
      const mkz = rows.filter(r => r.supplier === 'Markaz').length;
      onImport(rows);
      setMsg(`${rows.length} products imported${mkz ? ` (${mkz} Markaz)` : ''} — margin ${margin}% laga. Supplier SKU/cost customer ko nazar nahi aayega.`);
    } catch {
      setMsg('Import samajh nahi aaya. Shopify / WooCommerce / Excel CSV file dein, ya lines: name,price,cost,image,link,category,sku');
    }
  }
  return (
    <div>
      <h3>Import from Markaz / Shopify / WooCommerce / Excel</h3>
      <p className="fine">
        Markaz ya Shopify se products ki CSV file export karke yahan dein.
        Title, price, image aur SKU (MKZ-…) khud parh liya jayega.
        Supplier cost par aap ka margin lagega — customer ko sirf aap ki price dikhegi.
      </p>
      <label className="fine">Apna profit margin %&nbsp;
        <input type="number" min="0" max="300" value={margin} style={{ width: 90, display: 'inline-block' }}
               onChange={e => setMargin(Math.max(0, +e.target.value || 0))} />
      </label>
      <input type="file" accept=".csv,.txt,.json" onChange={async e => {
        const f = e.target.files?.[0];
        if (f) { const t = await f.text(); setRaw(t); run(t); }
      }} />
      <textarea rows="5" value={raw} onChange={e => setRaw(e.target.value)}
        placeholder={'CSV yahan paste karein, ya simple lines:\nHoodie,189,100,https://image...,https://markaz...,Hoodies,MKZ-12345'} />
      <button className="black" onClick={() => run()}>Import products</button>
      <div className="profitBox">
        <span>Supplier cost <b>100</b></span>
        <span>Margin {margin}%</span>
        <span>Selling price <b>{Math.round(100 * (1 + margin / 100))}</b></span>
        <span className="profit">Your profit <b>{Math.round(100 * margin / 100)}</b></span>
      </div>
    </div>
  );
}
