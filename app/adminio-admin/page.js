'use client';

import { useState, useEffect } from 'react';
import { normalizeImageUrl, compressImageFile } from '@/lib/images';
import { paletteFromImages, themeTokens } from '@/lib/theme';

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [wilayas, setWilayas] = useState([]);
  const [tab, setTab] = useState('products');
  const [form, setForm] = useState({ name: '', slug: '', price: '', oldPrice: '', images: [''], description: '', color: '#000000', themeColor: '', category: '', sku: '', stock: '1', tierEnabled: false, tierQty: '', tierPrice: '', tierMessage: '', tierGift: '' });
  const [uploading, setUploadingState] = useState({});
  const [themePalette, setThemePalette] = useState([]);
  const [themeLoading, setThemeLoading] = useState(false);
  const [themeAllLoading, setThemeAllLoading] = useState(false);
  const setUploading = (i, v) => setUploadingState(u => ({ ...u, [i]: v }));
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sheetUrl, setSheetUrl] = useState('');
  const [syncResult, setSyncResult] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [deliveryForm, setDeliveryForm] = useState({});
  const [deliverySaving, setDeliverySaving] = useState({});
  const [stats, setStats] = useState(null);
  const [profit, setProfit] = useState(null);
  const [profitLoading, setProfitLoading] = useState(false);
  const [profitMsg, setProfitMsg] = useState('');
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ name: '', city: '', rating: 5, text: '', date: '', image: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderSort, setOrderSort] = useState({ key: 'createdAt', dir: 'desc' });
  const [selected, setSelected] = useState([]);
  const [settings, setSettings] = useState({});
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [blogPosts, setBlogPosts] = useState([]);
  const [blogForm, setBlogForm] = useState({ title: '', excerpt: '', icon: '📖', image: '', content: '[{"title":"","body":""}]' });
  const [blogEditId, setBlogEditId] = useState(null);
  const [blogLoading, setBlogLoading] = useState(false);
  const [ecotrackShipping, setEcotrackShipping] = useState({});
  const [ecotrackTestStatus, setEcotrackTestStatus] = useState(null);
  const [ecotrackTestLoading, setEcotrackTestLoading] = useState(false);
  const [ecotrackLabelLoading, setEcotrackLabelLoading] = useState({});
  const [ecotrack48HrShipping, setEcotrack48HrShipping] = useState({});
  const [ecotrack48HrTestStatus, setEcotrack48HrTestStatus] = useState(null);
  const [ecotrack48HrTestLoading, setEcotrack48HrTestLoading] = useState(false);
  const [ecotrack48HrLabelLoading, setEcotrack48HrLabelLoading] = useState({});
  const [syncPricesLoading, setSyncPricesLoading] = useState(false);
  const [syncPricesResult, setSyncPricesResult] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [editOrderForm, setEditOrderForm] = useState({ firstName: '', lastName: '', phone: '', wilaya: '', commune: '', address: '', total: 0, note: '' });
  const [savingOrder, setSavingOrder] = useState(false);

  const copyPhone = (phone) => {
    const done = () => {
      setCopiedPhone(phone);
      setTimeout(() => setCopiedPhone(c => (c === phone ? null : c)), 1500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(phone).then(done).catch(done);
    } else {
      const ta = document.createElement('textarea');
      ta.value = phone;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      done();
    }
  };

  const openEditOrder = (o) => {
    setEditingOrder(o);
    setEditOrderForm({
      firstName: o.firstName || '',
      lastName: o.lastName || '',
      phone: o.phone || '',
      wilaya: o.wilaya || '',
      commune: o.commune || '',
      address: o.address || '',
      total: o.total || 0,
      note: o.note || ''
    });
  };
  const saveOrderEdit = async () => {
    if (!editingOrder) return;
    setSavingOrder(true);
    try {
      const res = await fetch('/api/orders/' + editingOrder.id, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(editOrderForm)
      });
      if (res.ok) {
        setOrders(prev => prev.map(x => x.id === editingOrder.id ? { ...x, ...editOrderForm, total: Number(editOrderForm.total) } : x));
        setEditingOrder(null);
      } else {
        alert('Erreur');
      }
    } catch (e) {
      alert('Erreur');
    } finally {
      setSavingOrder(false);
    }
  };



  useEffect(() => {
    if (sessionStorage.getItem('admin_auth') === '1') {
      setPassword(sessionStorage.getItem('admin_pwd') || '');
      setLoggedIn(true);
    }
  }, []);

  const authHeaders = () => ({ 'Content-Type': 'application/json', 'x-admin-password': password });

  const autoLogout = () => { sessionStorage.clear(); setLoggedIn(false); setPassword(''); setTab('products'); };

  const handleLogin = async () => {
    setLoginLoading(true);
    setLoginError(false);
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        sessionStorage.setItem('admin_auth', '1');
        sessionStorage.setItem('admin_pwd', password);
        setLoggedIn(true);
      } else {
        setLoginError(true);
      }
    } catch { setLoginError(true); }
    setLoginLoading(false);
  };

  const load = async () => {
    const r = await fetch('/api/products?t=' + Date.now(), { headers: authHeaders() });
    setProducts(await r.json());
    const o = await fetch('/api/orders', { headers: authHeaders() });
    if (o.ok) setOrders(await o.json());
    else if (o.status === 401) { autoLogout(); return; }
    const w = await fetch('/api/wilayas');
    setWilayas(await w.json());
    const s = await fetch('/api/stats', { headers: authHeaders() });
    if (s.ok) setStats(await s.json());
    else if (s.status === 401) autoLogout();
    const setRes = await fetch('/api/settings', { headers: authHeaders() });
    if (setRes.ok) setSettings(await setRes.json());
  };

  const loadProfit = async () => {
    setProfitLoading(true); setProfitMsg('');
    try {
      const r = await fetch('/api/profit?t=' + Date.now(), { headers: authHeaders() });
      if (r.status === 401) { autoLogout(); return; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      setProfit(await r.json());
    } catch (e) { setProfitMsg('تعذر تحميل الأرقام: ' + e.message); }
    finally { setProfitLoading(false); }
  };

  const saveProfitSetting = async (key, value) => {
    setProfitMsg('⏳ حفظ…');
    try {
      const r = await fetch('/api/settings', {
        method: 'PATCH', headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value: String(value) }),
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      setProfitMsg('✅ تم الحفظ');
      await loadProfit();
    } catch (e) { setProfitMsg('❌ ' + e.message); }
  };

  const loadReviews = async (productId) => {
    const r = await fetch(`/api/reviews?productId=${productId}`);
    if (r.ok) setReviews(await r.json());
  };

  useEffect(() => { if (loggedIn) load(); }, [loggedIn]);

  const loadBlog = async () => {
    const r = await fetch('/api/blog');
    if (r.ok) setBlogPosts(await r.json());
  };

  const suggestTheme = async () => {
    const list = form.images.map(normalizeImageUrl).filter(Boolean);
    if (!list.length) { alert("Ajoute d'abord une image produit."); return; }
    setThemeLoading(true);
    try {
      const palette = await paletteFromImages(list, 3);
      if (!palette.length) {
        alert("Impossible de lire les couleurs de ces images (protection du site d'images). Choisis une couleur dans la palette.");
        return;
      }
      setThemePalette(palette);
      setForm(f => ({ ...f, themeColor: palette[0] }));
    } finally {
      setThemeLoading(false);
    }
  };

  const autoThemeAll = async () => {
    const targets = products.filter(p => !p.themeColor);
    if (!targets.length) { alert('Tous les produits ont déjà un thème défini.'); return; }
    if (!confirm(`Calculer la couleur de thème depuis l'image pour ${targets.length} produit(s) ?`)) return;
    setThemeAllLoading(true);
    let done = 0, skipped = 0;
    for (const p of targets) {
      const imgs = Array.isArray(p.images) ? p.images : (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })();
      const palette = await paletteFromImages(imgs, 2).catch(() => []);
      if (!palette.length) { skipped++; continue; }
      const r = await fetch('/api/products', {
        method: 'PATCH', headers: authHeaders(),
        body: JSON.stringify({ id: p.id, themeColor: palette[0] }),
      });
      if (r.ok) done++; else skipped++;
    }
    setThemeAllLoading(false);
    load();
    alert(`✅ ${done} thème(s) calculé(s) depuis les images` + (skipped ? ` — ${skipped} ignoré(s) (image non lisible)` : ''));
  };

  const save = async () => {
    setLoading(true);
    const images = form.images.map(normalizeImageUrl).filter(Boolean);
    const dropped = form.images.filter(i => i.trim() && !normalizeImageUrl(i)).length;
    if (dropped > 0) alert(`${dropped} image(s) ignorée(s) : l'URL n'est pas valide.`);
    const body = { ...form, slug: form.slug || undefined, images, price: Number(form.price), oldPrice: form.oldPrice ? Number(form.oldPrice) : null, color: form.color || '#000000', themeColor: form.themeColor || null, category: form.category || '', sku: form.sku || null, stock: Number(form.stock), tierEnabled: form.tierEnabled, tierQty: form.tierEnabled && form.tierQty ? Number(form.tierQty) : null, tierPrice: form.tierEnabled && form.tierPrice ? Number(form.tierPrice) : null, tierMessage: form.tierEnabled ? form.tierMessage || null : null, tierGift: form.tierEnabled ? form.tierGift || null : null };
    const res = await fetch('/api/products' + (editId ? `/${editId}` : ''), {
      method: editId ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      if (res.status === 401) { alert('Session expirée. Reconnectez-vous.'); autoLogout(); setLoading(false); return; }
      const err = await res.json().catch(() => ({}));
      alert('Erreur: ' + (err.error || err.message || res.status));
      setLoading(false);
      return;
    }
    setForm({ name: '', slug: '', price: '', oldPrice: '', images: [''], description: '', color: '#000000', themeColor: '', stock: '1', tierEnabled: false, tierQty: '', tierPrice: '', tierMessage: '', tierGift: '' });
    setEditId(null);
    setLoading(false);
    load();
  };

  const edit = (p) => {
    const imgs = (Array.isArray(p.images) ? p.images : (() => { try { return JSON.parse(p.images || '[]'); } catch { return []; } })()).map(normalizeImageUrl).filter(Boolean);
    setForm({ name: p.name, slug: p.slug || '', price: String(p.price), oldPrice: p.oldPrice ? String(p.oldPrice) : '', images: imgs.length ? imgs : [''], description: p.description, color: p.color || '#000000', themeColor: p.themeColor || '', category: p.category || '', sku: p.sku || '', stock: String(p.stock), tierEnabled: p.tierEnabled || false, tierQty: p.tierQty ? String(p.tierQty) : '', tierPrice: p.tierPrice ? String(p.tierPrice) : '', tierMessage: p.tierMessage || '', tierGift: p.tierGift || '' });
    setEditId(p.id);
    setReviewForm({ name: '', city: '', rating: 5, text: '', date: '', image: '' });
      setEditingReviewId(null);
    loadReviews(p.id);
  };

  const saveBlog = async () => {
    setBlogLoading(true);
    try {
      let content;
      try { content = JSON.parse(blogForm.content); } catch { content = [{ title: '', body: '' }]; }
      const body = {
        title: blogForm.title,
        excerpt: blogForm.excerpt,
        icon: blogForm.icon,
        image: blogForm.image,
        content: JSON.stringify(content.filter(s => s.title || s.body)),
        visible: blogForm.visible !== false,
      };
      if (blogEditId) body.id = blogEditId;
      const res = await fetch('/api/blog', {
        method: blogEditId ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      if (!res.ok) { alert('Erreur'); setBlogLoading(false); return; }
      setBlogForm({ title: '', excerpt: '', icon: '📖', image: '', content: '[{"title":"","body":""}]' });
      setBlogEditId(null);
      setBlogLoading(false);
      loadBlog();
    } catch (e) { alert(e.message); setBlogLoading(false); }
  };

  const editBlog = (p) => {
    setBlogForm({
      title: p.title,
      excerpt: p.excerpt || '',
      icon: p.icon || '📖',
      image: p.image || '',
      content: p.content || '[{"title":"","body":""}]',
      visible: p.visible !== false,
    });
    setBlogEditId(p.id);
    setTab('blog-add');
  };

  const remove = async (id) => {
    if (!confirm('Supprimer ce produit ?')) return;
    const r = await fetch(`/api/products/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (r.status === 401) { alert('Session expirée. Reconnectez-vous.'); autoLogout(); return; }
    if (!r.ok) return alert('Erreur : ' + (await r.json()).error);
    const data = await r.json();
    if (data.inactive) alert(data.message);
    load();
  };

  const toggleStatus = async (id, active) => {
    const r = await fetch(`/api/products/${id}`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ active: !active }) });
    if (r.status === 401) { alert('Session expirée. Reconnectez-vous.'); autoLogout(); return; }
    if (!r.ok) return alert('Erreur');
    load();
  };

  const addReview = async () => {
    if (!reviewForm.name || !reviewForm.text) return;
    setReviewLoading(true);
    const isEdit = !!editingReviewId;
    const url = isEdit ? `/api/reviews/${editingReviewId}` : '/api/reviews';
    const method = isEdit ? 'PUT' : 'POST';
    const r = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify({ ...reviewForm, productId: editId, rating: Number(reviewForm.rating) }),
    });
    if (r.status === 401) { alert('Session expirée.'); autoLogout(); setReviewLoading(false); return; }
    if (!r.ok) { alert(isEdit ? 'Erreur modification avis' : 'Erreur ajout avis'); setReviewLoading(false); return; }
    setReviewForm({ name: '', city: '', rating: 5, text: '', date: '', image: '' });
    setEditingReviewId(null);
    setReviewLoading(false);
    setReviewMsg(isEdit ? '✅ Avis modifié' : '✅ Avis ajouté');
    setTimeout(() => setReviewMsg(''), 4000);
    loadReviews(editId);
  };

  const editReview = (r) => {
    setReviewForm({ name: r.name, city: r.city, rating: r.rating, text: r.text, date: r.date, image: r.image || '' });
    setEditingReviewId(r.id);
    setReviewMsg('');
    setTimeout(() => document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };

  const cancelEditReview = () => {
    setReviewForm({ name: '', city: '', rating: 5, text: '', date: '', image: '' });
    setEditingReviewId(null);
  };

  const deleteReview = async (id) => {
    if (!confirm('Supprimer cet avis ?')) return;
    const r = await fetch(`/api/reviews/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (r.status === 401) { alert('Session expirée.'); autoLogout(); return; }
    if (editingReviewId === id) cancelEditReview();
    loadReviews(editId);
  };

  const selectAll = (checked) => {
    if (checked) setSelected(products.map(p => p.id));
    else setSelected([]);
  };

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const moveProduct = async (id, direction) => {
    const res = await fetch('/api/products', { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ id, direction }) });
    if (!res.ok) { const e = await res.json(); return alert(e.error || 'Erreur'); }
    const data = await res.json();
    setProducts(data.products);
  };

  const bulkDelete = async () => {
    if (!selected.length) return;
    if (!confirm(`Supprimer ${selected.length} produit(s) ?`)) return;
    const results = await Promise.all(selected.map(id => fetch(`/api/products/${id}`, { method: 'DELETE', headers: authHeaders() })));
    const errors = results.filter(r => !r.ok);
    if (errors.length) return alert(`${errors.length} erreur(s) lors de la suppression`);
    setSelected([]);
    load();
  };

  const bulkToggleStatus = async (active) => {
    if (!selected.length) return;
    const results = await Promise.all(selected.map(id => fetch(`/api/products/${id}`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ active }) })));
    const errors = results.filter(r => !r.ok);
    if (errors.length) return alert(`${errors.length} erreur(s)`);
    setSelected([]);
    load();
  };

  const setStatus = async (id, status) => {
    await fetch(`/api/orders/${id}`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ status }) });
    load();
  };

  const deleteOrder = async (id) => {
    if (!confirm('Supprimer cette commande ?')) return;
    await fetch(`/api/orders/${id}`, { method: 'DELETE', headers: authHeaders() });
    load();
  };

  const saveWilaya = async (id, price, priceOffice) => {
    await fetch('/api/wilayas', { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ id, price, priceOffice }) });
    load();
  };

  if (!loggedIn) {
    return (
      <div style={{ maxWidth: 360, margin: '60px auto', padding: 20 }}>
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 8px 40px rgba(0,0,0,0.08)' }}>
          <h1 style={{ fontSize: 22, fontWeight: 900, textAlign: 'center', marginBottom: 20 }}>Admin</h1>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                 onKeyDown={e => e.key === 'Enter' && handleLogin()}
                 placeholder="Mot de passe"
                 style={{ width: '100%', padding: '14px 16px', border: '1.5px solid #d2d2d7', borderRadius: 12, fontSize: 16, marginBottom: 12 }} />
          {loginError && <p style={{ color: '#dc2626', fontSize: 14, marginBottom: 12, textAlign: 'center' }}>Mot de passe incorrect</p>}
          <button onClick={handleLogin} disabled={loginLoading || !password}
                  style={{ width: '100%', padding: '14px', background: loginLoading ? '#666' : '#000', color: '#fff', fontSize: 16, fontWeight: 800, borderRadius: 12, border: 'none', cursor: 'pointer' }}>
            {loginLoading ? '...' : 'Connexion'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`btn ${tab === 'products' ? 'btn-primary' : ''}`} onClick={() => setTab('products')}>📦 Produits ({products.length})</button>
          <button className={`btn ${tab === 'orders' ? 'btn-primary' : ''}`} onClick={() => setTab('orders')}>📋 Commandes ({orders.length})</button>
          <button className={`btn ${tab === 'ordertable' ? 'btn-primary' : ''}`} onClick={() => setTab('ordertable')}>📊 Tableau</button>
          <button className={`btn ${tab === 'add' ? 'btn-primary' : ''}`} onClick={() => { setTab('add'); setForm({ name: '', price: '', oldPrice: '', images: [''], description: '', color: '#000000', themeColor: '', category: '', sku: '', stock: '1', tierEnabled: false, tierQty: '', tierPrice: '', tierMessage: '', tierGift: '' }); setEditId(null); }}>
            {editId ? '✏️ Modifier' : '➕ Ajouter'}
          </button>
          <button className={`btn ${tab === 'sync' ? 'btn-primary' : ''}`} onClick={() => setTab('sync')}>📊 Google Sheets</button>
          <button className={`btn ${tab === 'stats' ? 'btn-primary' : ''}`} onClick={() => { setTab('stats'); if (!stats) load(); }}>📊 Stats</button>
          <button className={`btn ${tab === 'profit' ? 'btn-primary' : ''}`} onClick={() => { setTab('profit'); if (!profit) loadProfit(); }}>💰 الربحية</button>
          <button className={`btn ${tab === 'delivery' ? 'btn-primary' : ''}`} onClick={() => setTab('delivery')}>🚚 Livraison</button>
          <button className={`btn ${tab === 'blog' || tab === 'blog-add' ? 'btn-primary' : ''}`} onClick={() => { setTab('blog'); loadBlog(); }}>📝 Blog ({blogPosts.length})</button>
          <button className={`btn ${tab === 'settings' ? 'btn-primary' : ''}`} onClick={() => setTab('settings')}>⚙️ Paramètres</button>
        </div>
        <button className="btn btn-ghost" style={{ border: '1px solid #ddd' }} onClick={() => { sessionStorage.clear(); setLoggedIn(false); setPassword(''); }}>
          🚪 Déconnexion
        </button>
      </div>
      {tab === 'products' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button className="btn btn-ghost" style={{ border: '1px solid #A0C4E8', color: '#17131A', fontSize: 13 }}
                    onClick={autoThemeAll} disabled={themeAllLoading}>
              {themeAllLoading ? '⏳ Analyse des images…' : '🎨 Thèmes auto depuis les images'}
            </button>
          </div>
          {selected.length > 0 && (
            <div className="flex" style={{ gap: 8, marginBottom: 12, padding: '8px 12px', background: '#fef2f2', borderRadius: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#991b1b', fontWeight: 600 }}>{selected.length} sélectionné(s)</span>
              <button className="btn btn-danger" style={{ padding: '6px 16px', fontSize: 13 }} onClick={bulkDelete}>🗑️ Tout supprimer</button>
              <button className="btn btn-ghost" style={{ padding: '6px 16px', fontSize: 13, border: '1px solid #ddd' }} onClick={() => bulkToggleStatus(true)}>👀 Activer</button>
              <button className="btn btn-ghost" style={{ padding: '6px 16px', fontSize: 13, border: '1px solid #ddd' }} onClick={() => bulkToggleStatus(false)}>🙈 Désactiver</button>
            </div>
          )}
          <table>
            <thead>
              <tr>
                <th><input type="checkbox" checked={selected.length === products.length && products.length > 0} onChange={e => selectAll(e.target.checked)} style={{ width: 18, height: 18, cursor: 'pointer' }} /></th>
                <th>Image</th>
                <th>Nom</th>
                <th>Prix</th>
                <th>SKU</th>
                <th>Couleur</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Ordre</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => {
                const imgs = Array.isArray(p.images) ? p.images : JSON.parse(p.images || '[]');
                return (
                  <tr key={p.id} style={{ background: selected.includes(p.id) ? '#fef2f2' : undefined }}>
                    <td><input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggleSelect(p.id)} style={{ width: 18, height: 18, cursor: 'pointer' }} /></td>
                    <td><img src={imgs[0] || 'https://placehold.co/40x40/eee/999?text=N'} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover' }} /></td>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td>{p.price.toLocaleString('fr-FR')} DA</td>
                    <td style={{ fontSize: 15, color: '#666' }}>{p.sku || '-'}</td>
                    <td><span style={{ display: 'inline-block', width: 20, height: 20, borderRadius: 6, background: p.color || '#000', verticalAlign: 'middle' }}></span></td>
                    <td>{p.stock}</td>
                    <td><span className="badge" style={{ background: p.active ? '#16a34a' : '#888' }}>{p.active ? 'Actif' : 'Inactif'}</span></td>
                    <td>
                      <input type="number" min="1" max={products.length}
                             defaultValue={i + 1}
                             onKeyDown={async (e) => {
                               if (e.key !== 'Enter') return;
                               const val = parseInt(e.target.value);
                               if (!val || val < 1 || val > products.length) return;
                               const r = await fetch('/api/products', {
                                 method: 'PATCH', headers: authHeaders(),
                                 body: JSON.stringify({ id: p.id, position: val }),
                               });
                               if (r.status === 401) { alert('Session expirée.'); autoLogout(); return; }
                               const d = await r.json();
                               if (d.success) setProducts(d.products);
                             }}
                             onBlur={async (e) => {
                               const val = parseInt(e.target.value);
                               if (!val || val < 1 || val > products.length || val === i + 1) return;
                               const r = await fetch('/api/products', {
                                 method: 'PATCH', headers: authHeaders(),
                                 body: JSON.stringify({ id: p.id, position: val }),
                               });
                               if (r.status === 401) { alert('Session expirée.'); autoLogout(); return; }
                               const d = await r.json();
                               if (d.success) setProducts(d.products);
                             }}
                             style={{ width: 58, padding: '6px 8px', borderRadius: 8, border: '1.5px solid #d2d2d7', fontSize: 14, fontWeight: 700, textAlign: 'center', background: '#fff' }} />
                    </td>
                    <td>
                      <div className="flex" style={{ gap: 4 }}>
                        <button className="btn btn-ghost" style={{ padding: '8px 14px' }} onClick={() => { edit(p); setTab('add'); }}>✏️</button>
                        <button className="btn btn-danger" style={{ padding: '8px 14px' }} onClick={() => remove(p.id)}>🗑️</button>
                        <button className="btn btn-ghost" style={{ padding: '8px 14px' }} onClick={() => toggleStatus(p.id, p.active)}>{p.active ? '🙈' : '👀'}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 20 }}>📋 Commandes ({orders.length})</h3>
            <button className="btn btn-ghost" style={{ padding: '6px 16px', fontSize: 13 }} onClick={load}>🔄 Actualiser</button>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['all','pending','confirmed','shipped','delivered','cancelled'].map(s => (
                <button key={s} onClick={() => setOrderFilter(s)} style={{
                  padding: '6px 16px', borderRadius: 20, fontSize: 13, fontWeight: 700, border: 'none',
                  cursor: 'pointer', transition: 'all .15s',
                  background: orderFilter === s ? '#1d1d1f' : '#e8e8ed',
                  color: orderFilter === s ? '#fff' : '#1d1d1f',
                }}>
                  {s === 'all' ? 'Toutes' : s === 'pending' ? '⏳ En attente' : s === 'confirmed' ? '✅ Confirmée' : s === 'shipped' ? '📦 Expédiée' : s === 'delivered' ? '🎉 Livrée' : '❌ Annulée'}
                </button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={() => {
              const filtered = orderFilter === 'all' ? orders : orders.filter(o => o.status === orderFilter);
              const headers = ['N°','Client','Téléphone','Wilaya','Commune','Produit','Prix unitaire','Quantité','Type livraison','Frais livraison','Total','Statut','Date'];
              const rows = filtered.map(o => [
                o.number, o.customer, o.phone, o.wilayaName, o.communeName,
                o.items?.[0]?.name || '', o.items?.[0]?.price || 0,
                o.items?.reduce((a,i) => a + i.quantity, 0) || 0,
                o.deliveryType === 'office' ? 'Stopdesk' : 'Domicile',
                o.delivery || 0, o.total, o.status,
                new Date(o.createdAt).toLocaleDateString()
              ]);
              const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
              const blob = new Blob([csv], { type: 'text/csv' });
              const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'commandes.csv'; a.click();
            }}>⬇️ CSV</button>
          </div>

          {(() => {
            const filtered = orderFilter === 'all' ? orders : orders.filter(o => o.status === orderFilter);
            const statusConfig = {
              pending: { label: 'En attente', icon: '⏳', color: '#f59e0b', bg: '#fef3c7' },
              confirmed: { label: 'Confirmée', icon: '✅', color: '#e11d48', bg: '#fce7f3' },
              shipped: { label: 'Expédiée', icon: '📦', color: '#e11d48', bg: '#fce7f3' },
              delivered: { label: 'Livrée', icon: '🎉', color: '#16a34a', bg: '#dcfce7' },
              cancelled: { label: 'Annulée', icon: '❌', color: '#dc2626', bg: '#fee2e2' },
            };
            const item = o => o.items?.[0] || {};
            const qty = o => o.items?.reduce((a,i) => a + i.quantity, 0) || 0;

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filtered.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 60, color: '#8e8e93', fontSize: 15 }}>
                    Aucune commande trouvée
                  </div>
                )}
                {filtered.map(o => {
                  const isPink = o.status === 'confirmed' || o.status === 'shipped';
                  return (
                  <div key={o.id} style={{
                    background: isPink ? '#fff5f5' : o.status === 'cancelled' ? '#fef2f2' : o.confirmed === 'yes' ? '#f0fdf4' : '#fff',
                    borderRadius: 12, padding: 14,
                    boxShadow: isPink ? '0 0 0 1px #fecaca, 0 1px 4px rgba(225,29,72,0.06)' : o.confirmed === 'yes' ? '0 0 0 1px #86efac, 0 1px 4px rgba(22,163,74,0.06)' : '0 1px 4px rgba(0,0,0,0.04)',
                    border: isPink ? '1px solid #fecaca' : o.status === 'cancelled' ? '1px solid #fecaca' : o.confirmed === 'yes' ? '1px solid #86efac' : '1px solid #f0f0f0',
                    opacity: o.status === 'cancelled' ? 0.6 : 1,
                    borderRight: isPink ? '4px solid #fb7185' : o.confirmed === 'yes' ? '4px solid #16a34a' : o.status === 'cancelled' ? '1px solid #fecaca' : '1px solid #f0f0f0',
                    transition: 'all 0.15s',
                  }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      {/* Left: order info */}
                      <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontSize: 13, fontWeight: 800, color: '#1d1d1f' }}>#{o.number}</span>
                          <span style={{ fontSize: 11, color: '#8e8e93' }}>
                            {new Date(o.createdAt).toLocaleDateString('fr', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Téléphone : pleine largeur, très gros, cliquable pour copier */}
                        <div style={{ marginBottom: 10 }}>
                          <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Téléphone</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <a
                              href={'tel:+213' + String(o.phone || '').replace(/^(\+?213|0)/, '').replace(/[\s\-]/g, '')}
                              onClick={() => copyPhone(o.phone)}
                              title="Cliquer pour copier le numéro"
                              style={{
                                fontSize: 'clamp(19px, 4.6vw, 26px)',
                                fontWeight: 900,
                                color: '#2563eb',
                                direction: 'ltr',
                                textAlign: 'left',
                                letterSpacing: 1,
                                lineHeight: 1.15,
                                cursor: 'pointer',
                                textDecoration: 'none',
                              }}
                            >
                              {o.phone}
                            </a>
                            <button
                              onClick={() => copyPhone(o.phone)}
                              style={{
                                padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
                                border: '1px solid #2563eb',
                                background: copiedPhone === o.phone ? '#2563eb' : '#fff',
                                color: copiedPhone === o.phone ? '#fff' : '#2563eb',
                                fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap',
                              }}
                            >
                              {copiedPhone === o.phone ? '✓ Copié' : 'Copier'}
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px', fontSize: 13 }}>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Client</span>
                            <div style={{ fontWeight: 700, color: '#1d1d1f' }}>{o.customer}</div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Wilaya</span>
                            <div style={{ fontWeight: 600, color: '#1d1d1f' }}>{o.wilayaName}</div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Commune</span>
                            <div style={{ fontWeight: 600, color: '#1d1d1f' }}>{o.communeName}</div>
                          </div>
                          {o.address && (
                            <div style={{ gridColumn: '1 / -1' }}>
                              <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Adresse</span>
                              <div style={{ fontWeight: 600, color: '#1d1d1f', fontSize: 12 }}>{o.address}</div>
                            </div>
                          )}
                        </div>

                        <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed #e8e8ed', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px 12px', fontSize: 13 }}>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Produit</span>
                            <div style={{ fontWeight: 600, color: '#1d1d1f', fontSize: 12 }}>{item(o).name}</div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Prix unitaire</span>
                            <div style={{ fontWeight: 700, color: '#1d1d1f' }}>{item(o).price?.toLocaleString('fr-FR')} DA</div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Quantité</span>
                            <div style={{ fontWeight: 800, color: '#1d1d1f', fontSize: 14 }}>x{qty(o)}</div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Livraison</span>
                            <div style={{ fontWeight: 600, color: '#1d1d1f' }}>
                              <span style={{
                                display: 'inline-block', padding: '2px 6px', borderRadius: 6,
                                fontSize: 11, fontWeight: 700,
                                background: o.deliveryType === 'office' ? '#f0fdf4' : '#eff6ff',
                                color: o.deliveryType === 'office' ? '#16a34a' : '#2563eb',
                              }}>
                                {o.deliveryType === 'office' ? '📮 Stopdesk' : '🏠 Domicile'}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Frais livraison</span>
                            <div style={{ fontWeight: 600, color: '#1d1d1f' }}>{o.delivery?.toLocaleString('fr-FR')} DA</div>
                          </div>
                          <div>
                            <span style={{ color: '#8e8e93', fontSize: 11, fontWeight: 600 }}>Total</span>
                            <div style={{ fontWeight: 900, fontSize: 16, color: '#f59e0b' }}>{o.total?.toLocaleString('fr-FR')} DA</div>
                          </div>
                        </div>
                      </div>

                      {/* Right: status + actions */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center', minWidth: 120 }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '6px 16px', borderRadius: 100,
                          fontSize: 13, fontWeight: 800,
                          background: (statusConfig[o.status] || statusConfig.pending).bg,
                          color: (statusConfig[o.status] || statusConfig.pending).color,
                        }}>
                          {(statusConfig[o.status] || statusConfig.pending).icon}
                          {(statusConfig[o.status] || statusConfig.pending).label}
                        </span>

                        {/* WhatsApp confirmation badge */}
                        {o.token && o.confirmed !== 'pending' && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '4px 12px', borderRadius: 100,
                            fontSize: 12, fontWeight: 700,
                            background: o.confirmed === 'yes' ? '#f0fdf4' : '#fef2f2',
                            color: o.confirmed === 'yes' ? '#16a34a' : '#dc2626',
                          }}>
                            {o.confirmed === 'yes' ? '✅ WhatsApp Confirmé' : '❌ WhatsApp Annulé'}
                          </span>
                        )}

                        {/* À appeler badge for pending > 24h */}
                        {o.status === 'pending' && o.confirmed === 'pending' &&
                          (Date.now() - new Date(o.createdAt).getTime()) / 3600000 >= 24 && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            padding: '4px 12px', borderRadius: 100,
                            fontSize: 12, fontWeight: 700,
                            background: '#fef2f2', color: '#dc2626',
                            border: '1px solid #fecaca',
                          }}>
                            📞 À appeler
                          </span>
                        )}

                        {/* WhatsApp button */}
                        {o.status !== 'delivered' && o.status !== 'cancelled' && (
                          o.token ? (
                            <button style={{
                              padding: '8px 12px', borderRadius: 10, border: 'none',
                              background: '#25D366', color: '#fff',
                              fontSize: 13, fontWeight: 700, cursor: 'pointer',
                              width: '100%',
                            }} onClick={() => {
                              const phone = '213' + o.phone.replace(/^(\+?213|0)/, '').replace(/[\s\-]/g, '');
                              const origin = window.location.origin;
                              const link = origin + '/c/' + o.token;
                              const msg = 'مرحبا ' + o.customer + ' 👋\n'
                                + 'تم استلام طلبك ' + o.number + '\n'
                                + 'المنتج: ' + (item(o).name || '') + '\n'
                                + 'المبلغ: ' + (o.total?.toLocaleString('fr-FR') || '') + ' دج\n\n'
                                + 'لتأكيد طلبك، اضغط على الرابط أدناه 👇\n'
                                + link;
                              window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(msg), '_blank');
                            }}>
                              💬 WhatsApp
                            </button>
                          ) : (
                            <button style={{
                              padding: '8px 12px', borderRadius: 10, border: '1px dashed #d2d2d7',
                              background: '#fff', color: '#6e6e73',
                              fontSize: 12, fontWeight: 700, cursor: 'pointer',
                              width: '100%',
                            }} onClick={async () => {
                              await fetch('/api/orders/' + o.id, {
                                method: 'PATCH', headers: authHeaders(),
                                body: JSON.stringify({ generateToken: true }),
                              });
                              load();
                            }}>
                              🔗 Générer le lien WhatsApp
                            </button>
                          )
                        )}

                        {/* EcoTrack / Packers info */}
                        {o.ecoTrackData && (
                          <div style={{
                            width: '100%', padding: '10px 12px', borderRadius: 10,
                            background: '#f0fdf4', border: '1px solid #86efac',
                            fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4,
                          }}>
                            <div style={{ fontWeight: 700, color: '#16a34a', marginBottom: 2 }}>📦 Packers</div>
                            {o.ecoTrackData.trackingNumber && (
                              <div style={{ fontWeight: 600 }}>
                                Tracking: <span style={{ direction: 'ltr', display: 'inline-block' }}>{o.ecoTrackData.trackingNumber}</span>
                              </div>
                            )}
                            {o.ecoTrackData.shipmentId && (
                              <div style={{ color: '#6e6e73' }}>ID: {o.ecoTrackData.shipmentId}</div>
                            )}
                            {o.ecoTrackData.fellBackToHome && (
                              <div style={{ color: '#d97706', fontSize: 11, fontWeight: 600 }}>
                                ⚠️ Stopdesk indisponible, basculé en domicile
                              </div>
                            )}
                            <button style={{
                              padding: '6px 10px', borderRadius: 8, border: '1px solid #86efac',
                              background: '#fff', color: '#16a34a',
                              fontSize: 12, fontWeight: 700, cursor: ecotrackLabelLoading[o.id] ? 'wait' : 'pointer',
                              width: '100%', marginTop: 4,
                            }} disabled={ecotrackLabelLoading[o.id]}
                            onClick={async () => {
                              setEcotrackLabelLoading(s => ({ ...s, [o.id]: true }));
                              try {
                                const r = await fetch('/api/orders/' + o.id + '/ecotrack/label');
                                const d = await r.json();
                                if (d.ok && d.url) {
                                  window.open(d.url, '_blank');
                                  load();
                                } else {
                                  alert(d.error || 'Étiquette non disponible');
                                }
                              } catch (e) {
                                alert('Erreur: ' + e.message);
                              }
                              setEcotrackLabelLoading(s => ({ ...s, [o.id]: false }));
                            }}>
                              {ecotrackLabelLoading[o.id] ? '⏳...' : o.ecoTrackData.labelUrl ? '🖨️ Bordereau' : '🖨️ Obtenir le bordereau'}
                            </button>
                          </div>
                        )}

                        {/* 48Hr info */}
                        {o.ecoTrack48HrData && (
                          <div style={{
                            width: '100%', padding: '10px 12px', borderRadius: 10,
                            background: '#fefce8', border: '1px solid #fde68a',
                            fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4,
                          }}>
                            <div style={{ fontWeight: 700, color: '#d97706', marginBottom: 2 }}>📦 48Hr</div>
                            {o.ecoTrack48HrData.trackingNumber && (
                              <div style={{ fontWeight: 600 }}>
                                Tracking: <span style={{ direction: 'ltr', display: 'inline-block' }}>{o.ecoTrack48HrData.trackingNumber}</span>
                              </div>
                            )}
                            {o.ecoTrack48HrData.shipmentId && (
                              <div style={{ color: '#6e6e73' }}>ID: {o.ecoTrack48HrData.shipmentId}</div>
                            )}
                            {o.ecoTrack48HrData.fellBackToHome && (
                              <div style={{ color: '#d97706', fontSize: 11, fontWeight: 600 }}>
                                ⚠️ Stopdesk indisponible, basculé en domicile
                              </div>
                            )}
                            <button style={{
                              padding: '6px 10px', borderRadius: 8, border: '1px solid #fde68a',
                              background: '#fff', color: '#d97706',
                              fontSize: 12, fontWeight: 700, cursor: ecotrack48HrLabelLoading[o.id] ? 'wait' : 'pointer',
                              width: '100%', marginTop: 4,
                            }} disabled={ecotrack48HrLabelLoading[o.id]}
                            onClick={async () => {
                              setEcotrack48HrLabelLoading(s => ({ ...s, [o.id]: true }));
                              try {
                                const r = await fetch('/api/orders/' + o.id + '/ecotrack-48hr/label');
                                const d = await r.json();
                                if (d.ok && d.url) {
                                  window.open(d.url, '_blank');
                                  load();
                                } else {
                                  alert(d.error || 'Étiquette non disponible');
                                }
                              } catch (e) {
                                alert('Erreur: ' + e.message);
                              }
                              setEcotrack48HrLabelLoading(s => ({ ...s, [o.id]: false }));
                            }}>
                              {ecotrack48HrLabelLoading[o.id] ? '⏳...' : o.ecoTrack48HrData.labelUrl ? '🖨️ Bordereau' : '🖨️ Obtenir le bordereau'}
                            </button>
                          </div>
                        )}

                        {/* EcoTrack send button */}
                        {(o.status === 'confirmed' || o.status === 'shipped') && !o.ecoTrackData && (
                          <button style={{
                            padding: '8px 12px', borderRadius: 10, border: 'none',
                            background: ecotrackShipping[o.id] ? '#a3a3a3' : '#16a34a',
                            color: '#fff', fontSize: 13, fontWeight: 700, cursor: ecotrackShipping[o.id] ? 'wait' : 'pointer',
                            width: '100%',
                          }} disabled={ecotrackShipping[o.id]} onClick={async () => {
                            setEcotrackShipping(s => ({ ...s, [o.id]: true }));
                            try {
                              const r = await fetch('/api/orders/' + o.id + '/ecotrack', {
                                method: 'POST', headers: authHeaders(),
                              });
                              const d = await r.json();
                              if (!d.ok) {
                                alert('Erreur Packers: ' + (d.error || 'inconnue'));
                              } else if (d.fellBackToHome) {
                                alert('⚠️ Stopdesk non disponible pour cette commune. La livraison a été basculée en domicile automatiquement.');
                              }
                              load();
                            } catch (e) {
                              alert('Erreur réseau: ' + e.message);
                            } finally {
                              setEcotrackShipping(s => ({ ...s, [o.id]: false }));
                            }
                          }}>
                            {ecotrackShipping[o.id] ? '⏳ Envoi...' : '📦 Envoyer à Packers'}
                          </button>
                        )}

                        {/* 48Hr send button */}
                        {(o.status === 'confirmed' || o.status === 'shipped') && !o.ecoTrack48HrData && (
                          <button style={{
                            padding: '8px 12px', borderRadius: 10, border: 'none',
                            background: ecotrack48HrShipping[o.id] ? '#a3a3a3' : '#d97706',
                            color: '#fff', fontSize: 13, fontWeight: 700, cursor: ecotrack48HrShipping[o.id] ? 'wait' : 'pointer',
                            width: '100%',
                          }} disabled={ecotrack48HrShipping[o.id]} onClick={async () => {
                            setEcotrack48HrShipping(s => ({ ...s, [o.id]: true }));
                            try {
                              const r = await fetch('/api/orders/' + o.id + '/ecotrack-48hr', {
                                method: 'POST', headers: authHeaders(),
                              });
                              const d = await r.json();
                              if (!d.ok) {
                                alert('Erreur 48Hr: ' + (d.error || 'inconnue'));
                              } else if (d.fellBackToHome) {
                                alert('⚠️ Stopdesk non disponible pour cette commune. La livraison a été basculée en domicile automatiquement.');
                              }
                              load();
                            } catch (e) {
                              alert('Erreur réseau: ' + e.message);
                            } finally {
                              setEcotrack48HrShipping(s => ({ ...s, [o.id]: false }));
                            }
                          }}>
                            {ecotrack48HrShipping[o.id] ? '⏳ Envoi...' : '📦 Envoyer à 48Hr'}
                          </button>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', marginTop: 4 }}>
                          {o.status === 'pending' && (
                            <>
                              <button style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }} onClick={() => setStatus(o.id, 'confirmed')}>✅ Confirmer</button>
                              <button style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#f59e0b', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }} onClick={() => setStatus(o.id, 'shipped')}>📦 Expédier</button>
                              <button style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#fee2e2', color: '#dc2626', fontSize: 13, fontWeight: 700, cursor: 'pointer' }} onClick={() => setStatus(o.id, 'cancelled')}>❌ Annuler</button>
                            </>
                          )}
                          {o.status === 'confirmed' && (
                            <>
                              <button style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#7c3aed', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }} onClick={() => setStatus(o.id, 'shipped')}>📦 Expédier</button>
                              <button style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#fee2e2', color: '#dc2626', fontSize: 13, fontWeight: 700, cursor: 'pointer' }} onClick={() => setStatus(o.id, 'cancelled')}>❌ Annuler</button>
                            </>
                          )}
                          {o.status === 'shipped' && (
                            <button style={{ padding: '8px 12px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }} onClick={() => setStatus(o.id, 'delivered')}>🎉 Marquer livrée</button>
                          )}
                          {o.status === 'delivered' && (
                            <span style={{ padding: '8px 12px', borderRadius: 10, background: '#f0fdf4', color: '#16a34a', fontSize: 13, fontWeight: 800, textAlign: 'center' }}>✅ Terminée</span>
                          )}
                          <button style={{ padding: '6px 12px', borderRadius: 10, border: '1px solid #d1d5db', background: '#fff', color: '#111', fontSize: 12, fontWeight: 700, cursor: 'pointer' }} onClick={() => openEditOrder(o)}>✏️ Modifier</button>
                          {o.status !== 'delivered' && (
                            <button style={{ padding: '6px 12px', borderRadius: 10, border: '1px solid #fecaca', background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 700, cursor: 'pointer' }} onClick={() => deleteOrder(o.id)}>🗑️ Supprimer</button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            );
          })()}
        </div>
      )}

      {tab === 'ordertable' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <h3 style={{ marginBottom: 16 }}>📊 Tableau des commandes</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f5f5f7', borderBottom: '2px solid #e8e8ed' }}>
                {[
                  { key: 'number', label: 'N°', align: 'left' },
                  { key: 'customer', label: 'Client', align: 'left' },
                  { key: 'phone', label: 'Téléphone', align: 'left' },
                  { key: 'wilayaName', label: 'Wilaya', align: 'left' },
                  { key: 'communeName', label: 'Commune', align: 'left' },
                  { key: 'product', label: 'Produit', align: 'left' },
                  { key: 'total', label: 'Total', align: 'right' },
                  { key: 'status', label: 'Statut', align: 'center' },
                  { key: 'whatsapp', label: 'WhatsApp', align: 'center' },
                  { key: 'createdAt', label: 'Date', align: 'right' },
                ].map(col => (
                  <th key={col.key} style={{
                    padding: '10px 12px', textAlign: col.align, cursor: 'pointer',
                    userSelect: 'none', whiteSpace: 'nowrap',
                    color: orderSort.key === col.key ? '#e11d48' : '#1d1d1f',
                  }} onClick={() => setOrderSort(prev => ({
                    key: col.key,
                    dir: prev.key === col.key && prev.dir === 'asc' ? 'desc' : 'asc',
                  }))}>
                    {col.label} {orderSort.key === col.key ? (orderSort.dir === 'asc' ? '▲' : '▼') : '▽'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(() => {
                const sorted = [...orders].sort((a, b) => {
                  const dir = orderSort.dir === 'asc' ? 1 : -1;
                  const key = orderSort.key;
                  if (key === 'status') {
                    const orderVal = { pending: 0, confirmed: 1, shipped: 2, delivered: 3, cancelled: 4 };
                    return (orderVal[a.status] - orderVal[b.status]) * dir;
                  }
                  if (key === 'number') {
                    const na = parseInt(a.number) || 0;
                    const nb = parseInt(b.number) || 0;
                    return (na - nb) * dir;
                  }
                  if (key === 'total') return ((a.total || 0) - (b.total || 0)) * dir;
                  if (key === 'product') {
                    const na = (a.items?.[0]?.name || '').toLowerCase();
                    const nb = (b.items?.[0]?.name || '').toLowerCase();
                    return na < nb ? -1 * dir : na > nb ? 1 * dir : 0;
                  }
                  if (key === 'whatsapp') {
                    const wa = a.confirmed === 'yes' ? 2 : a.confirmed === 'no' ? 1 : 0;
                    const wb = b.confirmed === 'yes' ? 2 : b.confirmed === 'no' ? 1 : 0;
                    return (wa - wb) * dir;
                  }
                  if (key === 'createdAt') return (new Date(a.createdAt) - new Date(b.createdAt)) * dir;
                  const va = (a[key] || '').toLowerCase();
                  const vb = (b[key] || '').toLowerCase();
                  return va < vb ? -1 * dir : va > vb ? 1 * dir : 0;
                });
                const statusColors = { pending: '#fef3c7', confirmed: '#fce7f3', shipped: '#fce7f3', delivered: '#dcfce7', cancelled: '#fee2e2' };
                return sorted.map(o => {
                  const isPink = o.status === 'confirmed' || o.status === 'shipped';
                  const isWhatsApp = o.confirmed === 'yes';
                  const isDelivered = o.status === 'delivered';
                  const isPending = o.status === 'pending';
                  return (
                    <tr key={o.id} style={{
                      background: isWhatsApp ? '#eff6ff' : isDelivered ? '#f0fdf4' : isPink ? '#fff5f5' : isPending ? '#fafafa' : '#fff',
                      borderBottom: '1px solid #f0f0f0',
                    }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700 }}>#{o.number}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{o.customer}</td>
                      <td
                        onClick={() => copyPhone(o.phone)}
                        title="Cliquer pour copier"
                        style={{
                          padding: '10px 12px', direction: 'ltr', color: '#2563eb',
                          fontSize: 17, fontWeight: 900, cursor: 'pointer',
                          whiteSpace: 'nowrap', letterSpacing: 0.5,
                        }}
                      >{o.phone}</td>
                      <td style={{ padding: '10px 12px' }}>{o.wilayaName}</td>
                      <td style={{ padding: '10px 12px' }}>{o.communeName}</td>
                      <td style={{ padding: '10px 12px', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.items?.[0]?.name || '-'}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#f59e0b' }}>{o.total?.toLocaleString('fr-FR')} DA</td>
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block', padding: '3px 10px', borderRadius: 100,
                          fontSize: 12, fontWeight: 700,
                          background: statusColors[o.status] || '#f5f5f7',
                          color: isPink ? '#e11d48' : o.status === 'delivered' ? '#16a34a' : o.status === 'cancelled' ? '#dc2626' : '#92400e',
                        }}>
                          {o.status === 'pending' ? '⏳ En attente' : o.status === 'confirmed' ? '✅ Confirmée' : o.status === 'shipped' ? '📦 Expédiée' : o.status === 'delivered' ? '🎉 Livrée' : '❌ Annulée'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                        {o.token ? (
                          <span style={{
                            display: 'inline-block', padding: '3px 10px', borderRadius: 100,
                            fontSize: 12, fontWeight: 700,
                            background: o.confirmed === 'yes' ? '#f0fdf4' : '#fef3c7',
                            color: o.confirmed === 'yes' ? '#16a34a' : '#92400e',
                          }}>
                            {o.confirmed === 'yes' ? '✅ Confirmé' : o.confirmed === 'no' ? '❌ Annulé' : '⏳ En attente'}
                          </span>
                        ) : <span style={{ color: '#d2d2d7' }}>-</span>}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', color: '#8e8e93', fontSize: 12, whiteSpace: 'nowrap' }}>
                        {new Date(o.createdAt).toLocaleDateString('fr', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sync' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ marginBottom: 12 }}>📊 Synchronisation Google Sheets</h3>
          <p style={{ fontSize: 14, color: '#6e6e73', marginBottom: 16 }}>
            1. Crée un Google Sheet avec les colonnes : <code>name, price, oldPrice, images, description, color, sku, stock, active</code><br />
            2. Va dans Fichier → Partager → Publier sur le Web → CSV<br />
            3. Copie le lien et colle-le ci-dessous
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input value={sheetUrl} onChange={e => setSheetUrl(e.target.value)}
                   placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                   style={{ fontFamily: 'monospace', fontSize: 12, padding: '10px 12px' }} />
            <button className="btn btn-primary w-full" onClick={async () => {
              setSyncing(true); setSyncResult(null);
              try {
                const r = await fetch('/api/sync-sheet', {
                  method: 'POST', headers: authHeaders(),
                  body: JSON.stringify({ url: sheetUrl }),
                });
                const d = await r.json();
                setSyncResult(d);
                if (d.ok) load();
              } catch (e) { setSyncResult({ error: e.message }); }
              setSyncing(false);
            }} disabled={syncing || !sheetUrl}>
              {syncing ? '⏳ Synchronisation...' : '🔄 Lancer la synchronisation'}
            </button>
            {syncResult && (
              <div style={{ marginTop: 12, padding: 12, background: syncResult.error ? '#fef2f2' : '#f0fdf4', borderRadius: 10, fontSize: 14 }}>
                {syncResult.error ? (
                  <p style={{ color: '#dc2626' }}>Erreur : {syncResult.error}</p>
                ) : (
                  <div>
                    <p style={{ color: '#16a34a', fontWeight: 700, marginBottom: 8 }}>✅ {syncResult.total} produit(s) synchronisé(s)</p>
                    {syncResult.results?.map((r, i) => (
                      <p key={i} style={{ fontSize: 13, color: '#333' }}>• {r.name} — <span style={{ color: r.action === 'créé' ? '#2563eb' : '#d97706' }}>{r.action}</span></p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'delivery' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>🚚 Tarifs de livraison par wilaya</h3>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn btn-primary" disabled={syncPricesLoading}
                      onClick={async () => {
                        setSyncPricesLoading(true);
                        setSyncPricesResult(null);
                        try {
                          const r = await fetch('/api/wilayas/sync-prices', { method: 'POST', headers: authHeaders() });
                          const d = await r.json();
                          setSyncPricesResult(d);
                          if (d.ok && d.wilayas) setWilayas(d.wilayas);
                        } catch (e) {
                          setSyncPricesResult({ ok: false, error: e.message });
                        }
                        setSyncPricesLoading(false);
                      }}>
                {syncPricesLoading ? '⏳ Synchronisation...' : '🔄 Sync Packers'}
              </button>
            </div>
          </div>
          {syncPricesResult && (
            <div style={{
              padding: '10px 14px', borderRadius: 10, marginBottom: 12, fontSize: 13, fontWeight: 600,
              background: syncPricesResult.ok ? '#f0fdf4' : '#fef2f2',
              color: syncPricesResult.ok ? '#16a34a' : '#dc2626',
            }}>
              {syncPricesResult.ok
                ? `✅ ${syncPricesResult.updated} wilayas mises à jour, ${syncPricesResult.skipped} ignorées`
                : `❌ ${syncPricesResult.error}`}
            </div>
          )}
          <table>
            <thead>
              <tr><th>Wilaya</th><th>Prix Domicile (DA)</th><th>Prix Bureau (DA)</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {wilayas.map(w => {
                const df = deliveryForm[w.id] || {};
                const price = df.price ?? w.price;
                const priceOffice = df.priceOffice ?? w.priceOffice;
                const saving = deliverySaving[w.id];
                return (
                  <tr key={w.id}>
                    <td style={{ fontWeight: 600 }}>{w.name}</td>
                    <td><input type="number" value={price}
                               onChange={e => setDeliveryForm(f => ({ ...f, [w.id]: { ...f[w.id], price: e.target.value } }))}
                               style={{ width: 100, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 14 }} /></td>
                    <td><input type="number" value={priceOffice}
                               onChange={e => setDeliveryForm(f => ({ ...f, [w.id]: { ...f[w.id], priceOffice: e.target.value } }))}
                               style={{ width: 100, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 14 }} /></td>
                    <td>
                      <button className="btn btn-primary" style={{ padding: '8px 16px' }}
                              disabled={saving}
                              onClick={async () => {
                                setDeliverySaving(f => ({ ...f, [w.id]: true }));
                                await saveWilaya(w.id, price, priceOffice);
                                setDeliveryForm(f => { const r = { ...f }; delete r[w.id]; return r; });
                                setDeliverySaving(f => ({ ...f, [w.id]: false }));
                              }}>
                        {saving ? '⏳' : '💾'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'stats' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ marginBottom: 16 }}>📊 Statistiques</h3>
          {stats ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: '#f0fdf4', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#16a34a' }}>{stats.todayViews}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Vues aujourd'hui</div>
                </div>
                <div style={{ background: '#f0f9ff', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#2563eb' }}>{stats.totalViews}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Vues totales</div>
                </div>
                <div style={{ background: '#fefce8', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#eab308' }}>{stats.totalOrders}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Commandes</div>
                </div>
                <div style={{ background: '#f5f3ff', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#8b5cf6' }}>{stats.totalProducts}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Produits actifs</div>
                </div>
                <div style={{ background: '#fff7ed', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#c2410c' }}>{stats.todayProductViews || 0}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Fiches produit vues aujourd'hui</div>
                </div>
                <div style={{ background: '#fdf2f8', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#be185d' }}>{stats.todayOrderStarts || 0}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Formulaires commencés</div>
                </div>
                <div style={{ background: '#ecfdf5', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, fontWeight: 900, color: '#047857' }}>{stats.todayOrders || 0}</div>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>Commandes enregistrées aujourd'hui</div>
                </div>
              </div>
              {stats.weeklyViews?.length > 0 && (
                <div>
                  <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Vues cette semaine</h4>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 60 }}>
                    {stats.weeklyViews.map((d, i) => (
                      <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <div style={{
                          width: '100%', background: '#2563eb', borderRadius: '4px 4px 0 0',
                          height: Math.max(8, (d.count / Math.max(...stats.weeklyViews.map(x => x.count)) * 50)),
                        }} />
                        <span style={{ fontSize: 9, color: '#8e8e93' }}>{new Date(d.date).toLocaleDateString('fr', { weekday: 'short' })}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p style={{ color: '#8e8e93', fontSize: 14 }}>Chargement...</p>
          )}
        </div>
      )}

      {tab === 'profit' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
            <div>
              <h3 style={{ margin: 0 }}>💰 لوحة الربحية <span style={{ fontSize: 12, fontWeight: 600, color: '#8e8e93' }}>(تقديري)</span></h3>
              <p style={{ fontSize: 12, color: '#6e6e73', margin: '4px 0 0', lineHeight: 1.6 }}>
                الطلبات والإيراد من قاعدة البيانات. التكلفة ونسبة الرفض ومصاريف الإعلان تدخلها أنت، لذلك الرقم تقديري وليس محاسبة نهائية.
              </p>
            </div>
            <button className="btn btn-ghost" style={{ border: '1px solid #A0C4E8' }} onClick={loadProfit} disabled={profitLoading}>
              {profitLoading ? '⏳…' : '🔄 Actualiser'}
            </button>
          </div>
          {profitMsg && <p style={{ fontSize: 12, fontWeight: 700, color: profitMsg.startsWith('❌') ? '#b91c1c' : '#166534' }}>{profitMsg}</p>}

          {!profit ? (
            <p style={{ color: '#8e8e93', fontSize: 14 }}>Chargement...</p>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, margin: '12px 0 18px' }}>
                {[
                  { l: 'طلبات 30 يوم', v: profit.totals.current.orders, c: '#2563eb' },
                  { l: 'إيراد 30 يوم', v: profit.totals.current.revenue.toLocaleString('fr-FR') + ' د.ج', c: '#17131A' },
                  { l: 'تكلفة تقديرية', v: profit.totals.current.cost.toLocaleString('fr-FR') + ' د.ج', c: '#b91c1c' },
                  { l: 'ربح تقديري', v: profit.totals.current.profit.toLocaleString('fr-FR') + ' د.ج', c: profit.totals.current.profit >= 0 ? '#15803d' : '#b91c1c' },
                  { l: 'هامش', v: profit.totals.current.margin + '%', c: '#7c3aed' },
                ].map((x, i) => (
                  <div key={i} style={{ background: '#f8f9fa', borderRadius: 12, padding: 12 }}>
                    <div style={{ fontSize: 11, color: '#6e6e73', fontWeight: 700 }}>{x.l}</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: x.c, marginTop: 4 }}>{x.v}</div>
                  </div>
                ))}
              </div>

              <h4 style={{ fontSize: 14, margin: '0 0 8px' }}>⚙️ المعطيات المستخدمة في الحساب</h4>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                {[
                  { key: 'profit.packaging', label: 'تغليف / قطعة', val: profit.params.packaging },
                  { key: 'profit.delivery', label: 'تكلفة توصيل / طلب', val: profit.params.delivery },
                  { key: 'profit.adsPerOrder', label: 'إعلان / طلب', val: profit.params.adsPerOrder },
                  { key: 'profit.refusalRate', label: 'نسبة الرفض %', val: profit.params.refusalRate },
                ].map(p => (
                  <label key={p.key} style={{ fontSize: 12, fontWeight: 700, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {p.label}
                    <span style={{ display: 'flex', gap: 4 }}>
                      <input type="number" min="0" defaultValue={p.val} id={p.key}
                             style={{ width: 90, padding: '6px 8px', border: '1px solid #d2d2d7', borderRadius: 8 }} />
                      <button className="btn btn-primary" style={{ padding: '6px 10px', fontSize: 12 }}
                              onClick={() => saveProfitSetting(p.key, document.getElementById(p.key).value)}>💾</button>
                    </span>
                  </label>
                ))}
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: 'right', background: '#f1f8fd' }}>
                    <th style={{ padding: 8 }}>المنتج</th>
                    <th style={{ padding: 8 }}>تكلفة القطعة</th>
                    <th style={{ padding: 8 }}>طلبات</th>
                    <th style={{ padding: 8 }}>وحدات</th>
                    <th style={{ padding: 8 }}>الإيراد</th>
                    <th style={{ padding: 8 }}>الربح</th>
                    <th style={{ padding: 8 }}>الهامش</th>
                    <th style={{ padding: 8 }}>قبل 30 يوم</th>
                  </tr>
                </thead>
                <tbody>
                  {profit.products.map(p => {
                    const key = 'profit.cost.' + p.id;
                    return (
                      <tr key={p.id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: 8, fontWeight: 700, minWidth: 160 }}>{p.name}</td>
                        <td style={{ padding: 8 }}>
                          <span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                            <input type="number" min="0" defaultValue={p.cost} id={key}
                                   style={{ width: 80, padding: '5px 7px', border: '1px solid #d2d2d7', borderRadius: 7 }} />
                            <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 12, border: '1px solid #A0C4E8' }}
                                    onClick={() => saveProfitSetting(key, document.getElementById(key).value)}>💾</button>
                          </span>
                        </td>
                        <td style={{ padding: 8 }}>{p.current.orders}</td>
                        <td style={{ padding: 8 }}>{p.current.units}</td>
                        <td style={{ padding: 8 }}>{p.current.revenue.toLocaleString('fr-FR')}</td>
                        <td style={{ padding: 8, fontWeight: 900, color: p.current.profit >= 0 ? '#15803d' : '#b91c1c' }}>
                          {p.current.profit.toLocaleString('fr-FR')}
                        </td>
                        <td style={{ padding: 8 }}>{p.current.margin}%</td>
                        <td style={{ padding: 8, color: p.previous.profit >= 0 ? '#166534' : '#b91c1c' }}>
                          {p.previous.profit.toLocaleString('fr-FR')} ({p.previous.orders} طلب)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p style={{ fontSize: 11, color: '#8e8e93', marginTop: 12, lineHeight: 1.7 }}>
                المعادلة: ربح القطعة = سعر البيع − التكلفة − التغليف − (التوصيل + الإعلان لكل طلب). الإيراد يُخفَّض بنسبة الرفض، وكل التكاليف تُحتسب على الطلبات حتى المرفوضة منها. لهذا الرقم تحفّظي.
              </p>
            </>
          )}
        </div>
      )}

      {tab === 'blog' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>📝 Articles du blog</h3>
            <button className="btn btn-primary" onClick={() => { setBlogForm({ title: '', excerpt: '', icon: '📖', image: '', category: '', readingTime: '5 دقائق', content: '[{"title":"","body":""}]', visible: true }); setBlogEditId(null); setTab('blog-add'); }}>
              ➕ Nouvel article
            </button>
          </div>
          {blogPosts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: '#8e8e93' }}>
              <p style={{ fontSize: 32, marginBottom: 8 }}>📝</p>
              <p>Aucun article pour le moment.</p>
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => { setBlogForm({ title: '', excerpt: '', icon: '📖', image: '', category: '', readingTime: '5 دقائق', content: '[{"title":"","body":""}]', visible: true }); setBlogEditId(null); setTab('blog-add'); }}>
                ✍️ Créer le premier article
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {blogPosts.map(p => (
                <div key={p.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px' }}>
                  <span style={{ fontSize: 28 }}>{p.icon || '📖'}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{p.title}</div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#8e8e93' }}>
                      <span>{p.category || 'Non classé'}</span>
                      <span>{p.readingTime || '5 دقائق'}</span>
                      {!p.visible && <span style={{ color: '#dc2626' }}>مخفي</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={async () => {
                      const r = await fetch('/api/blog', { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ id: p.id, visible: !p.visible }) });
                      if (r.ok) loadBlog();
                    }} style={{ background: '#f0f0f0', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 14 }}>
                      {p.visible ? '🙈' : '👀'}
                    </button>
                    <button onClick={() => editBlog(p)} style={{ background: '#e8e8ed', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 14 }}>
                      ✏️
                    </button>
                    <button onClick={async () => {
                      if (!confirm('Supprimer cet article ?')) return;
                      const r = await fetch('/api/blog', { method: 'DELETE', headers: authHeaders(), body: JSON.stringify({ id: p.id }) });
                      if (r.ok) loadBlog();
                    }} style={{ background: '#fee2e2', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 14, color: '#dc2626' }}>
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'blog-add' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ marginBottom: 12 }}>{blogEditId ? '✏️ Modifier l\'article' : '➕ Nouvel article'}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div><label style={{ fontWeight: 700 }}>Titre *</label><input value={blogForm.title} onChange={e => setBlogForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div><label style={{ fontWeight: 700 }}>Extrait</label><textarea value={blogForm.excerpt} onChange={e => setBlogForm(f => ({ ...f, excerpt: e.target.value }))} placeholder="Brève description" rows={2} /></div>
            <div><label style={{ fontWeight: 700 }}>Catégorie</label>
              <select value={blogForm.category} onChange={e => setBlogForm(f => ({ ...f, category: e.target.value }))} style={{ width: '100%', padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 14 }}>
                <option value="">اختر فئة</option>
                <option value="تعلم الحروف">تعلم الحروف</option>
                <option value="الأرقام والحساب">الأرقام والحساب</option>
                <option value="الإبداع واليدوي">الإبداع واليدوي</option>
                <option value="الألعاب المنطقية">الألعاب المنطقية</option>
                <option value="النطق واللغة">النطق واللغة</option>
                <option value="التربية والقيم">التربية والقيم</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}><label style={{ fontWeight: 700 }}>Icône (emoji)</label><input value={blogForm.icon} onChange={e => setBlogForm(f => ({ ...f, icon: e.target.value }))} placeholder="📖" /></div>
              <div style={{ flex: 1 }}><label style={{ fontWeight: 700 }}>Temps de lecture</label><input value={blogForm.readingTime} onChange={e => setBlogForm(f => ({ ...f, readingTime: e.target.value }))} placeholder="5 دقائق" /></div>
            </div>
            <div><label style={{ fontWeight: 700 }}>Image URL (optionnel)</label><input value={blogForm.image} onChange={e => setBlogForm(f => ({ ...f, image: e.target.value }))} placeholder="https://..." /></div>
            <div><label style={{ fontWeight: 700 }}>Contenu (JSON)</label><textarea value={blogForm.content} onChange={e => setBlogForm(f => ({ ...f, content: e.target.value }))} rows={4} style={{ fontFamily: 'monospace', fontSize: 12 }} /></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" checked={blogForm.visible !== false} onChange={e => setBlogForm(f => ({ ...f, visible: e.target.checked }))} style={{ width: 18, height: 18 }} />
              <label style={{ fontWeight: 700 }}>Visible sur le site</label>
            </div>
            <button className="btn btn-primary w-full" style={{ marginTop: 8 }} onClick={saveBlog} disabled={blogLoading || !blogForm.title}>
              {blogLoading ? '⏳...' : blogEditId ? '💾 Enregistrer' : '✅ Publier'}
            </button>
            <button className="btn btn-ghost w-full" style={{ border: '1px solid #ddd' }} onClick={() => setTab('blog')}>
              ← Retour à la liste
            </button>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ marginBottom: 16 }}>⚙️ Paramètres</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '16px 20px', background: '#f8f9fa', borderRadius: 12,
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>صفحة "من نحن"</div>
                <div style={{ fontSize: 13, color: '#6e6e73' }}>Afficher ou masquer la page À Propos</div>
              </div>
              <label style={{ position: 'relative', display: 'inline-block', width: 50, height: 28, cursor: 'pointer' }}>
                <input type="checkbox" checked={settings.about_visible !== 'false'}
                       onChange={async e => {
                         const v = e.target.checked ? 'true' : 'false';
                         setSettings(s => ({ ...s, about_visible: v }));
                         setSettingsSaving(true);
                         await fetch('/api/settings', {
                           method: 'PATCH', headers: authHeaders(),
                           body: JSON.stringify({ key: 'about_visible', value: v }),
                         });
                         setSettingsSaving(false);
                       }}
                       style={{ opacity: 0, width: 0, height: 0 }} />
                <span style={{
                  position: 'absolute', cursor: 'pointer', inset: 0,
                  background: settings.about_visible === 'false' ? '#ccc' : '#16a34a',
                  borderRadius: 28, transition: 'all 0.2s',
                  pointerEvents: settingsSaving ? 'none' : undefined,
                  opacity: settingsSaving ? 0.6 : 1,
                }}>
                  <span style={{
                    position: 'absolute', left: settings.about_visible === 'false' ? 4 : 26, top: 4,
                    width: 20, height: 20, background: '#fff', borderRadius: '50%',
                    transition: 'all 0.2s',
                  }} />
                </span>
              </label>
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '16px 20px', background: '#f8f9fa', borderRadius: 12,
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>صفحة المدونة</div>
                <div style={{ fontSize: 13, color: '#6e6e73' }}>Afficher ou masquer la page Blog</div>
              </div>
              <label style={{ position: 'relative', display: 'inline-block', width: 50, height: 28, cursor: 'pointer' }}>
                <input type="checkbox" checked={settings.blog_visible !== 'false'}
                       onChange={async e => {
                         const v = e.target.checked ? 'true' : 'false';
                         setSettings(s => ({ ...s, blog_visible: v }));
                         setSettingsSaving(true);
                         await fetch('/api/settings', {
                           method: 'PATCH', headers: authHeaders(),
                           body: JSON.stringify({ key: 'blog_visible', value: v }),
                         });
                         setSettingsSaving(false);
                       }}
                       style={{ opacity: 0, width: 0, height: 0 }} />
                <span style={{
                  position: 'absolute', cursor: 'pointer', inset: 0,
                  background: settings.blog_visible === 'false' ? '#ccc' : '#16a34a',
                  borderRadius: 28, transition: 'all 0.2s',
                  pointerEvents: settingsSaving ? 'none' : undefined,
                  opacity: settingsSaving ? 0.6 : 1,
                }}>
                  <span style={{
                    position: 'absolute', left: settings.blog_visible === 'false' ? 4 : 26, top: 4,
                    width: 20, height: 20, background: '#fff', borderRadius: '50%',
                    transition: 'all 0.2s',
                  }} />
                </span>
              </label>
            </div>

            <div style={{ borderTop: '1px solid #e5e5ea', margin: '8px 0' }} />

            <div style={{ padding: '16px 20px', background: '#f8f9fa', borderRadius: 12 }}>
              <h4 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>📦 Connexion Packers (EcoTrack)</h4>
              <p style={{ fontSize: 13, color: '#6e6e73', marginBottom: 12 }}>
                Teste la connexion avec l'API de Packers. 
                Le token doit être configuré dans <code style={{ fontSize: 12, background: '#e5e5ea', padding: '2px 6px', borderRadius: 4 }}>.env.local</code> via <code style={{ fontSize: 12, background: '#e5e5ea', padding: '2px 6px', borderRadius: 4 }}>ECOTRACK_API_TOKEN</code>.
              </p>
              <button className="btn btn-primary" disabled={ecotrackTestLoading}
                      onClick={async () => {
                        setEcotrackTestLoading(true);
                        setEcotrackTestStatus(null);
                        try {
                          const r = await fetch('/api/ecotrack/test', { headers: authHeaders() });
                          const d = await r.json();
                          setEcotrackTestStatus(d);
                        } catch (e) {
                          setEcotrackTestStatus({ ok: false, message: e.message });
                        }
                        setEcotrackTestLoading(false);
                      }}>
                {ecotrackTestLoading ? '⏳ Test en cours...' : '🔌 Tester la connexion'}
              </button>
              {ecotrackTestStatus && (
                <div style={{
                  marginTop: 12, padding: '10px 14px', borderRadius: 10,
                  fontSize: 13, fontWeight: 600,
                  background: ecotrackTestStatus.ok ? '#f0fdf4' : '#fef2f2',
                  color: ecotrackTestStatus.ok ? '#16a34a' : '#dc2626',
                }}>
                  {ecotrackTestStatus.message}
                </div>
              )}
            </div>

            <div style={{ borderTop: '1px solid #e5e5ea', margin: '8px 0' }} />

            <div style={{ padding: '16px 20px', background: '#f8f9fa', borderRadius: 12 }}>
              <h4 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>📦 Connexion 48Hr (EcoTrack)</h4>
              <p style={{ fontSize: 13, color: '#6e6e73', marginBottom: 12 }}>
                Teste la connexion avec l'API de 48Hr.
                Le token doit être configuré dans <code style={{ fontSize: 12, background: '#e5e5ea', padding: '2px 6px', borderRadius: 4 }}>.env.local</code> via <code style={{ fontSize: 12, background: '#e5e5ea', padding: '2px 6px', borderRadius: 4 }}>ECOTRACK_48HR_API_TOKEN</code>.
              </p>
              <button className="btn btn-primary" disabled={ecotrack48HrTestLoading}
                      onClick={async () => {
                        setEcotrack48HrTestLoading(true);
                        setEcotrack48HrTestStatus(null);
                        try {
                          const r = await fetch('/api/ecotrack-48hr/test', { headers: authHeaders() });
                          const d = await r.json();
                          setEcotrack48HrTestStatus(d);
                        } catch (e) {
                          setEcotrack48HrTestStatus({ ok: false, message: e.message });
                        }
                        setEcotrack48HrTestLoading(false);
                      }}>
                {ecotrack48HrTestLoading ? '⏳ Test en cours...' : '🔌 Tester la connexion 48Hr'}
              </button>
              {ecotrack48HrTestStatus && (
                <div style={{
                  marginTop: 12, padding: '10px 14px', borderRadius: 10,
                  fontSize: 13, fontWeight: 600,
                  background: ecotrack48HrTestStatus.ok ? '#fefce8' : '#fef2f2',
                  color: ecotrack48HrTestStatus.ok ? '#d97706' : '#dc2626',
                }}>
                  {ecotrack48HrTestStatus.message}
                </div>
              )}
            </div>

            <div style={{ borderTop: '1px solid #e5e5ea', margin: '8px 0' }} />

            <div style={{ padding: '16px 20px', background: '#f8f9fa', borderRadius: 12 }}>
              <h4 style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>🎨 Thème</h4>

              <p style={{ fontSize: 12, color: '#6e6e73', marginBottom: 16 }}>
                Personnalise les couleurs du thème. Format: <code style={{ fontSize: 12, background: '#e5e5ea', padding: '2px 6px', borderRadius: 4 }}>rgba(r,g,b,a)</code> ou <code style={{ fontSize: 12, background: '#e5e5ea', padding: '2px 6px', borderRadius: 4 }}>#hex</code>.
              </p>
              {[
                { key: 'primary', label: 'Couleur primaire', def: '#17131A' },
                { key: 'primary_hover', label: 'Survol bouton', def: '#0B0B0E' },
                { key: 'gold_bg', label: 'Fond icônes', def: 'rgba(23,19,26,0.08)' },
                { key: 'text', label: 'Texte', def: '#17131A' },
                { key: 'border', label: 'Bordure', def: '#D6ECFC' },
                { key: 'secondary', label: 'Bouton principal', def: '#A0C4E8' },
              ].map(({ key, label, def }) => {
                const val = settings[key] ?? def;
                return (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: val, border: '1px solid #d2d2d7', flexShrink: 0 }} />
                    <span style={{ fontSize: 13, fontWeight: 600, minWidth: 160, flexShrink: 0 }}>{label}</span>
                    <input value={val}
                           onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                           style={{ flex: 1, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13, fontFamily: 'monospace' }} />
                    <button className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 13 }}
                            onClick={async () => {
                              await fetch('/api/settings', {
                                method: 'PATCH', headers: authHeaders(),
                                body: JSON.stringify({ key, value: settings[key] ?? def }),
                              });
                            }}>
                      💾
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'add' && (
        <div className="card" style={{ maxWidth: 500 }}>
          <h3 style={{ marginBottom: 12 }}>{editId ? '✏️ Modifier le produit' : '➕ Ajouter un produit'}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div><label style={{ fontWeight: 700 }}>Nom du produit *</label><input value={form.name} onChange={e => {
              const name = e.target.value;
              setForm(f => ({ ...f, name, slug: f.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') }));
            }} /></div>
            <div><label style={{ fontWeight: 700 }}>Slug (URL)</label><input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="Auto-généré depuis le nom" dir="ltr" style={{ fontFamily: 'monospace', fontSize: 13 }} /></div>
            <div><label style={{ fontWeight: 700 }}>Prix (DA) *</label><input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} /></div>
            <div><label style={{ fontWeight: 700 }}>Ancien prix (optionnel)</label><input type="number" value={form.oldPrice} onChange={e => setForm(f => ({ ...f, oldPrice: e.target.value }))} /></div>
            {form.images.map((url, i) => (
                <div key={i}>
                  <label style={{ fontWeight: 700 }}>Image {i + 1}</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input value={form.images[i]} onChange={e => setForm(f => { const im = [...f.images]; im[i] = e.target.value; return { ...f, images: im }; })} placeholder="URL ou upload" style={{ flex: 1 }} />
                  <label style={{ background: uploading[i] ? '#ffd60a' : '#e8e8ed', padding: '8px 12px', borderRadius: 8, cursor: uploading[i] ? 'progress' : 'pointer', fontSize: 13, whiteSpace: 'nowrap' }}>
                    {uploading[i] ? '⏳ Envoi…' : '📁 Upload'}
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => {
                      const file = e.target.files?.[0]; if (!file) return; e.target.value = '';
                      setUploading(i, true);
                      try {
                        const payload = (await compressImageFile(file)) || file;
                        const fd = new FormData(); fd.append('file', payload);
                        const r = await fetch('/api/upload-image', { method: 'POST', headers: { 'x-admin-password': password }, body: fd });
                        const d = await r.json();
                        if (d.url) {
                          setForm(f => { const im = [...f.images]; im[i] = d.url; return { ...f, images: im }; });
                        } else {
                          alert('Erreur upload: ' + (d.imgbb ? `${d.error} — ${d.imgbb}` : d.error || 'inconnue'));
                        }
                      } catch (err) {
                        alert('Erreur upload: ' + (err.message || 'inconnue'));
                      } finally {
                        setUploading(i, false);
                      }
                    }} />
                  </label>
                  {form.images[i] && <img src={normalizeImageUrl(form.images[i])} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: 'cover' }} onError={e => e.target.style.display = 'none'} />}
                  <button onClick={() => setForm(f => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))} style={{ background: '#fee2e2', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 16, lineHeight: 1 }} title="Supprimer">✕</button>
                </div>
              </div>
            ))}
            {form.images.length < 10 && (
              <button onClick={() => setForm(f => ({ ...f, images: [...f.images, ''] }))} style={{ background: '#e8e8ed', border: 'none', borderRadius: 8, padding: '10px', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: '#6e6e73' }}>
                + Ajouter une image
              </button>
            )}
            <div><label style={{ fontWeight: 700 }}>Description</label><textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div>
              <label style={{ fontWeight: 700 }}>Couleur du produit (pastille)</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} style={{ width: 50, height: 40, padding: 2, borderRadius: 8 }} />
                <input value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} placeholder="#000000" style={{ flex: 1 }} />
              </div>
            </div>

            <div style={{ border: '2px dashed #e5e5ea', borderRadius: 12, padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <label style={{ fontWeight: 700, margin: 0 }}>🎨 Thème de la page produit</label>
                <button type="button" onClick={() => { setForm(f => ({ ...f, themeColor: '' })); setThemePalette([]); }}
                        style={{ background: form.themeColor ? '#e8e8ed' : '#dcfce7', border: 'none', borderRadius: 8, padding: '5px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#17131A' }}>
                  ♻️ Auto (image)
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={form.themeColor || '#A0C4E8'} onChange={e => setForm(f => ({ ...f, themeColor: e.target.value }))} style={{ width: 50, height: 40, padding: 2, borderRadius: 8 }} />
                <input value={form.themeColor} onChange={e => setForm(f => ({ ...f, themeColor: e.target.value }))} placeholder="Vide = couleur dominante de l'image" dir="ltr" style={{ flex: 1, fontFamily: 'monospace', fontSize: 13 }} />
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {['#60C1E5', '#2373F4', '#578EF5', '#65D0F4', ...themePalette].map((hex, i) => (
                  <button key={hex + i} type="button" onClick={() => setForm(f => ({ ...f, themeColor: hex }))} title={hex}
                          style={{ width: 28, height: 28, borderRadius: 8, border: (form.themeColor || '').toLowerCase() === hex.toLowerCase() ? '3px solid #1d1d1f' : '1px solid #d2d2d7', background: hex, cursor: 'pointer', padding: 0 }} />
                ))}
              </div>
              <button type="button" onClick={suggestTheme} disabled={themeLoading}
                      style={{ marginTop: 10, width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #A0C4E8', background: '#F1F8FD', color: '#17131A', fontSize: 13, fontWeight: 800, cursor: themeLoading ? 'progress' : 'pointer' }}>
                {themeLoading ? '⏳ Analyse des images…' : "🖼️ Prendre les couleurs de l'image"}
              </button>
              {(() => {
                const t = themeTokens(form.themeColor || '#A0C4E8');
                return (
                  <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: t.soft, border: `1px solid ${t.border}` }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: t.text, marginBottom: 6 }}>
                      Aperçu {form.themeColor ? '(couleur choisie)' : '(automatique depuis l\'image)'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 900, color: t.text }}>2 500 د.ج</span>
                      <span style={{ padding: '6px 12px', borderRadius: 8, background: t.cta, color: '#fff', fontSize: 12, fontWeight: 800 }}>أضف إلى السلة</span>
                    </div>
                  </div>
                );
              })()}
              <div style={{ fontSize: 12, color: '#6e6e73', marginTop: 6 }}>
                Laisse vide pour que la couleur soit calculée depuis l'image du produit (homogène avec le visuel).
              </div>
            </div>
            <div><label style={{ fontWeight: 700 }}>SKU (optionnel)</label><input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="ex: DBJ-CAD-2020" /></div>
            <div><label style={{ fontWeight: 700 }}>Stock</label><input type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} /></div>

            <div style={{ borderTop: '2px dashed #e5e5ea', margin: '12px 0', paddingTop: 16 }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>📊 Prix dégressif</h4>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 12 }}>
                <input type="checkbox" checked={form.tierEnabled} onChange={e => setForm(f => ({ ...f, tierEnabled: e.target.checked }))} style={{ width: 18, height: 18 }} />
                <span style={{ fontSize: 14 }}>Activer le prix dégressif</span>
              </label>
              {form.tierEnabled && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div><label style={{ fontWeight: 700 }}>Quantité minimum (palier 2)</label><input type="number" value={form.tierQty} onChange={e => setForm(f => ({ ...f, tierQty: e.target.value }))} placeholder="ex: 10" /></div>
                  <div><label style={{ fontWeight: 700 }}>Prix palier 2 (DA)</label><input type="number" value={form.tierPrice} onChange={e => setForm(f => ({ ...f, tierPrice: e.target.value }))} placeholder="ex: 550" /></div>
                  <div><label style={{ fontWeight: 700 }}>Message personnalisé</label><input value={form.tierMessage} onChange={e => setForm(f => ({ ...f, tierMessage: e.target.value }))} placeholder="ex: أضف 3 فقط ووفر 50 دج لكل قطعة" /></div>
                  <div><label style={{ fontWeight: 700 }}>Cadeau</label><input value={form.tierGift} onChange={e => setForm(f => ({ ...f, tierGift: e.target.value }))} placeholder="ex: قلم فاخر مجانا" /></div>
                </div>
              )}
            </div>

            <button className="btn btn-primary w-full" style={{ marginTop: 8 }} onClick={save} disabled={loading || !form.name || !form.price}>
              {loading ? '⏳...' : editId ? '💾 Enregistrer' : '✅ Ajouter le produit'}
            </button>

            {editId && (
              <div style={{ borderTop: '2px dashed #e5e5ea', marginTop: 24, paddingTop: 16 }}>
                <h4 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>⭐ Avis clients ({reviews.length})</h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                  {reviews.map(r => (
                    <div key={r.id} style={{
                      display: 'flex', gap: 10, padding: '10px 12px', borderRadius: 10,
                      background: editingReviewId === r.id ? '#fefce8' : '#f8f9fa',
                      border: editingReviewId === r.id ? '2px solid #f59e0b' : '1px solid #f0f0f0',
                      alignItems: 'flex-start',
                    }}>
                      <div style={{ flex: 1, fontSize: 13 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          {r.image && (
                            <img src={r.image} alt="" style={{ width: 44, height: 56, objectFit: 'cover', borderRadius: 6, border: '1px solid #e5e5ea', flexShrink: 0 }} />
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700 }}>{r.name} <span style={{ color: '#8e8e93', fontWeight: 400 }}>📍 {r.city}</span></div>
                            <div style={{ color: '#f59e0b', fontSize: 12 }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                            <div style={{ color: '#444', marginTop: 2 }}>{r.text}</div>
                            <div style={{ color: '#8e8e93', fontSize: 11, marginTop: 2 }}>
                              {r.date}{r.image ? ' · 📷 photo' : ' · sans photo'}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button onClick={() => editReview(r)}
                                style={{ background: '#e8e8ed', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                          ✏️ Modifier
                        </button>
                        <button onClick={() => deleteReview(r.id)}
                                style={{ background: '#fee2e2', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 13, color: '#dc2626', fontWeight: 700 }}>
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                  {reviews.length === 0 && (
                    <p style={{ fontSize: 13, color: '#8e8e93' }}>Aucun avis pour ce produit.</p>
                  )}
                </div>

                <div id="review-form" style={{ display: 'flex', flexDirection: 'column', gap: 8, scrollMarginTop: 120, padding: editingReviewId ? 12 : 0, borderRadius: 12, background: editingReviewId ? '#fffbeb' : 'transparent', border: editingReviewId ? '2px solid #f59e0b' : 'none' }}>
                  {editingReviewId && (
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#92400e' }}>
                      ✏️ Modification de l'avis de {reviewForm.name}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={reviewForm.name} onChange={e => setReviewForm(f => ({ ...f, name: e.target.value }))}
                           placeholder="Nom" style={{ flex: 1, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13 }} />
                    <input value={reviewForm.city} onChange={e => setReviewForm(f => ({ ...f, city: e.target.value }))}
                           placeholder="Ville" style={{ flex: 1, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13 }} />
                    <select value={reviewForm.rating} onChange={e => setReviewForm(f => ({ ...f, rating: e.target.value }))}
                            style={{ padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13 }}>
                      {[5,4,3,2,1].map(n => <option key={n} value={n}>{n}★</option>)}
                    </select>
                  </div>
                  <textarea value={reviewForm.text} onChange={e => setReviewForm(f => ({ ...f, text: e.target.value }))}
                            placeholder="Texte de l'avis" rows={2}
                            style={{ width: '100%', padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13 }} />
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input value={reviewForm.image || ''} onChange={e => setReviewForm(f => ({ ...f, image: e.target.value }))}
                           placeholder="Photo de l'avis (URL ou upload)" style={{ flex: 1, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13 }} />
                    <label style={{ padding: '8px 12px', background: '#eef2ff', color: '#184391', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      📷 Photo
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => {
                        const file = e.target.files?.[0]; if (!file) return; e.target.value = '';
                        try {
                          const payload = (await compressImageFile(file)) || file;
                          const fd = new FormData(); fd.append('file', payload);
                          const r = await fetch('/api/upload-image', { method: 'POST', headers: { 'x-admin-password': password }, body: fd });
                          const d = await r.json();
                          if (d.url) setReviewForm(f => ({ ...f, image: d.url }));
                          else alert('Erreur upload: ' + (d.imgbb ? `${d.error} — ${d.imgbb}` : d.error || 'inconnue'));
                        } catch (err) {
                          alert('Erreur upload: ' + (err.message || 'inconnue'));
                        }
                      }} />
                    </label>
                    {reviewForm.image && (
                      <button onClick={() => setReviewForm(f => ({ ...f, image: '' }))}
                              style={{ padding: '8px 10px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                        ✕
                      </button>
                    )}
                  </div>
                  {reviewForm.image && (
                    <img src={reviewForm.image} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid #e5e5ea' }} />
                  )}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={reviewForm.date} onChange={e => setReviewForm(f => ({ ...f, date: e.target.value }))}
                           placeholder="Date (ex: منذ 3 أيام)" style={{ flex: 1, padding: '8px 10px', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13 }} />
                    {editingReviewId && (
                      <button onClick={cancelEditReview}
                              style={{ padding: '8px 14px', background: '#fff', color: '#666', border: '1px solid #d2d2d7', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                        ✕ Annuler
                      </button>
                    )}
                    <button onClick={addReview} disabled={reviewLoading || !reviewForm.name || !reviewForm.text}
                            style={{ padding: '8px 20px', background: reviewLoading ? '#666' : '#000', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      {reviewLoading ? '...' : editingReviewId ? '💾 Sauvegarder' : '➕ Ajouter'}
                    </button>
                  </div>
                  {reviewMsg && (
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#15803d' }}>{reviewMsg}</div>
                  )}
                  <p style={{ fontSize: 11, color: '#8e8e93', margin: 0 }}>
                    Les modifications faites ici ne sont jamais écrasées au déploiement.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {editingOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Modifier la commande</h3>
              <button onClick={() => setEditingOrder(null)} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer' }}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input placeholder="Prénom" value={editOrderForm.firstName} onChange={e => setEditOrderForm(f => ({ ...f, firstName: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb' }} />
              <input placeholder="Nom" value={editOrderForm.lastName} onChange={e => setEditOrderForm(f => ({ ...f, lastName: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb' }} />
              <input placeholder="Téléphone" value={editOrderForm.phone} onChange={e => setEditOrderForm(f => ({ ...f, phone: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb', gridColumn: '1 / -1' }} />
              <input placeholder="Wilaya" value={editOrderForm.wilaya} onChange={e => setEditOrderForm(f => ({ ...f, wilaya: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb' }} />
              <input placeholder="Commune" value={editOrderForm.commune} onChange={e => setEditOrderForm(f => ({ ...f, commune: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb' }} />
              <input placeholder="Adresse" value={editOrderForm.address} onChange={e => setEditOrderForm(f => ({ ...f, address: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb', gridColumn: '1 / -1' }} />
              <input type="number" placeholder="Total (DA)" value={editOrderForm.total} onChange={e => setEditOrderForm(f => ({ ...f, total: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb', gridColumn: '1 / -1' }} />
              <textarea placeholder="Note" value={editOrderForm.note} onChange={e => setEditOrderForm(f => ({ ...f, note: e.target.value }))} style={{ padding: 10, borderRadius: 10, border: '1px solid #e5e7eb', gridColumn: '1 / -1', minHeight: 60, fontFamily: 'inherit' }} />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button onClick={() => setEditingOrder(null)} style={{ flex: 1, padding: 12, borderRadius: 10, border: '1px solid #e5e7eb', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>Annuler</button>
              <button onClick={saveOrderEdit} disabled={savingOrder} style={{ flex: 1, padding: 12, borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: savingOrder ? 'not-allowed' : 'pointer' }}>{savingOrder ? 'Enregistrement...' : 'Enregistrer'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
