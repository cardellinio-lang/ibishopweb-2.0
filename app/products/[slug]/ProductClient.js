'use client';

import { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react';
import { CADRE_SLUG, CADRE_BASE_PRICE, CADRE_OFFER_QTY, CADRE_OFFER_TOTAL, CADRE_SAVE_TOTAL, CADRE_PRICE_2, CADRE_PRICE_3, CADRE_PRICE_4, CADRE_PLEXI_LABEL, cadrePriceForQty, cadreTotalForQty } from '@/lib/pricing';
import { themeTokens, normalizeHex, autoThemeFromImages } from '@/lib/theme';

const PIXEL_ID = process.env.NEXT_PUBLIC_FB_PIXEL_ID;

const WILAYA_AR = {
  1:'أدرار',2:'الشلف',3:'الأغواط',4:'أم البواقي',5:'باتنة',6:'بجاية',7:'بسكرة',8:'بشار',
  9:'البليدة',10:'البويرة',11:'تمنراست',12:'تبسة',13:'تلمسان',14:'تيارت',15:'تيزي وزو',
  16:'الجزائر',17:'الجلفة',18:'جيجل',19:'سطيف',20:'سعيدة',21:'سكيكدة',22:'سيدي بلعباس',
  23:'عنابة',24:'قالمة',25:'قسنطينة',26:'المدية',27:'مستغانم',28:'المسيلة',29:'معسكر',
  30:'ورقلة',31:'وهران',32:'البيض',33:'إيليزي',34:'برج بوعريريج',35:'بومرداس',
  36:'الطارف',37:'تندوف',38:'تسمسيلت',39:'الوادي',40:'خنشلة',41:'سوق أهراس',
  42:'تيبازة',43:'ميلة',44:'عين الدفلى',45:'النعامة',46:'عين تموشنت',47:'غرداية',
  48:'غليزان',49:'تيميمون',50:'برج باجي مختار',51:'أولاد جلال',52:'بني عباس',
  53:'عين صالح',54:'عين قزام',55:'تقرت',56:'جانت',57:'المغير',58:'المنيعة',
};

// Téléphone algérien : 10 chiffres commençant par 0 (mobile 05/06/07, fixe 02/03/04).
// On ne garde que les chiffres en état, et on affiche des groupes lisibles.
function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 10);
}

function formatPhone(value) {
  const d = phoneDigits(value);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)} ${d.slice(4)}`;
  if (d.length <= 8) return `${d.slice(0, 4)} ${d.slice(4, 6)} ${d.slice(6)}`;
  return `${d.slice(0, 4)} ${d.slice(4, 6)} ${d.slice(6, 8)} ${d.slice(8)}`;
}

function isValidPhone(value) {
  return /^0[2-7]\d{8}$/.test(phoneDigits(value));
}

// Compteur d'offre : HH:MM:SS en chiffres latins, lisible dans les deux sens.
function offerCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

function hexToRgba(hex, alpha = 1) {
  if (!hex) return `rgba(0,0,0,${alpha})`;
  hex = hex.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const FOMO_CITIES = ['وهران', 'الجزائر', 'سطيف', 'عنابة', 'قسنطينة', 'الشلف', 'تيزي وزو', 'بومرداس'];

// Message affiché dès le clic sur le bouton WhatsApp quand le formulaire ou
// le choix du produit n'est pas encore complet (sinon le clic semble « ne rien faire »).
const WHATSAPP_HINT = 'املأ المعلومات و اختر نوع المنتج قبل التأكيد عبر واتساب';

export default function ProductClient({ product, wilayas, communes}) {
  // Thème de la page produit : couleur choisie dans l'admin, sinon couleur
  // dominante de l'image principale (calculée dans le navigateur).
  const [autoTheme, setAutoTheme] = useState(null);
  // Affichage seulement : le cadre est fabriqué à la commande. Le stock réel
  // en base reste intact (il sert à accepter les commandes), on ne fait que
  // montrer « 7 » au client.
  const displayStock = product.slug === CADRE_SLUG ? 7 : product.slug === 'word-box' ? 5 : product.stock;
  // Seuil du message « il ne reste que X » : 7 pour le cadre, 5 pour word-box.
  const lowStockLimit = product.slug === 'word-box' ? 5 : 7;
  const isFomoProduct = product.slug === CADRE_SLUG || product.slug === 'word-box';
  const lotSize = 50;
  const tk = themeTokens(normalizeHex(product.themeColor) || autoTheme || '#A0C4E8');
  const c = tk.text;
  const lightBg = hexToRgba(c, 0.04);
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  // Le cadre n'est plus proposé qu'avec la façade plexiglas (بلاستيك شفاف).
  const isCadre = product.slug === CADRE_SLUG;
  const plexiLabel = CADRE_PLEXI_LABEL;
  const plexiOfferTotal = CADRE_OFFER_TOTAL;
  const plexiSaveTotal = CADRE_SAVE_TOTAL;
  // Sur le cadre, le bouton classique s'adresse à ceux qui n'ont pas WhatsApp.
  const orderNowLabel = isCadre
    ? <><span style={{ display: 'block' }}>ليس لدي واتساب</span><span style={{ display: 'block' }}>اطلب الآن</span></>
    : 'اطلب الآن';
  const whatsAppLabel = '📱 واتساب = توصيل أسرع';
  const wordColors = ['أحمر', 'وردي'];
  const [colorQtys, setColorQtys] = useState({ 'أحمر': 1, 'وردي': 0 });
  const [frameQtys, setFrameQtys] = useState({ 'أسود': 1, 'بني': 0, 'أبيض': 0 });
  const realQty = product.slug === 'wordrope' ? colorQtys['أحمر'] + colorQtys['وردي'] : product.slug === 'cadre-dessin-enfant-a4' ? Object.values(frameQtys).reduce((a,b) => a + (Number(b)||0), 0) : qty;
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [wilayaId, setWilayaId] = useState('');
  const [communeId, setCommuneId] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryType, setDeliveryType] = useState('home');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [celebration, setCelebration] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const orderStartTrackedRef = useRef(false);

  const [reviews, setReviews] = useState([]);

  const reviewSummary = useMemo(() => {
    // Affiché immédiatement, puis remplacé par la vraie note calculée
    // dès que les avis arrivent de l'API.
    if (!reviews.length) return { average: 4.8, count: 8 };
    const average = reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length;
    return { average, count: reviews.length };
  }, [reviews]);

  useEffect(() => {
    fetch('/api/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'product_view' }),
    }).catch(() => {});
  }, [product.id]);

  const trackOrderStart = useCallback(() => {
    if (orderStartTrackedRef.current) return;
    orderStartTrackedRef.current = true;
    fetch('/api/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'order_start' }),
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0) => {
      try {
        const res = await fetch(`/api/reviews?productId=${product.id}`);
        const data = await res.json();
        if (cancelled) return;
        if (Array.isArray(data)) { setReviews(data); return; }
      } catch {
        if (cancelled) return;
      }
      // Base momentanément saturée : on retente plutôt que de laisser
      // la section avis vide.
      if (!cancelled && attempt < 2) setTimeout(() => load(attempt + 1), 1200);
    };
    load();
    return () => { cancelled = true; };
  }, [product.id]);

  const formRef = useRef(null);
  const prevTierRef = useRef(false);
  const audioCtxRef = useRef(null);
  const submittedRef = useRef(false);
  const submittingOrderRef = useRef(false);

  // produits dont les variantes s'affichent en liste texte (bouton a cocher, sans image)
  const textVariantSlugs = ['silsilat-hadaf', 'baqat-obaqera-badr'];
  // produits avec sélecteur de pointures (chips horizontaux)
  const sizeVariantSlugs = ['chaussure-cuir-marron'];

  const variants = product.slug === 'cahier-magique' ? [
    { label: 'A5', price: 1700, desc: 'صغير' },
    { label: 'A4', price: 2400, desc: 'كبير' },
  ] : product.slug === 'sijada-salat' ? [
    { label: 'سجادة ابنتي', price: 2400, desc: 'وردي', color: '#e91e63' },
    { label: 'سجادة ابني', price: 2400, desc: 'أزرق', color: '#1565c0' },
  ] : product.slug === 'wordrope' ? [
    { label: 'أحمر', price: 2900, desc: 'Rouge', color: '#dc2626' },
    { label: 'وردي', price: 2900, desc: 'Rose', color: '#e91e63' },
  ] : product.slug === 'tbl-disjon' ? [
    { label: 'موديل 1', shortLabel: 'موديل 1', price: 2900, imgUrl: 'https://i.ibb.co/20bmXr2k/e5f26502d015.jpg' },
    { label: 'موديل 2', shortLabel: 'موديل 2', price: 2900, imgUrl: 'https://i.ibb.co/v4qWvZv8/984104a48e3d.jpg' },
    { label: 'موديل 3', shortLabel: 'موديل 3', price: 2900, imgUrl: 'https://i.ibb.co/JFCpSvBJ/aca7e436ac2b.jpg' },
    { label: 'موديل 4', shortLabel: 'موديل 4', price: 2900, imgUrl: 'https://i.ibb.co/x8DQL97W/34a3bf837736.jpg' },
    { label: 'موديل 5', shortLabel: 'موديل 5', price: 2900, imgUrl: 'https://i.ibb.co/LdZHXz4j/917bf4c0382a.jpg' },
    { label: 'موديل 6', shortLabel: 'موديل 6', price: 2900, imgUrl: 'https://i.ibb.co/1fK8Dqyt/028bf139f7f1.png' },
  ] : product.slug === 'silsilat-hadaf' ? [
    { label: 'سلسلة الهدف السنة 1 متوسط', price: 2600 },
    { label: 'سلسلة الهدف السنة 2 متوسط', price: 2600 },
    { label: 'سلسلة الهدف السنة 3 متوسط', price: 2600 },
    { label: 'سلسلة الهدف السنة 4 متوسط', price: 2600 },
  ] : product.slug === 'baqat-obaqera-badr' ? [
    { label: 'عباقرة البدر السنة 1 متوسط', price: 2900 },
    { label: 'عباقرة البدر السنة 2 متوسط', price: 2900 },
    { label: 'عباقرة البدر السنة 3 متوسط', price: 2900 },
    { label: 'عباقرة البدر السنة 4 متوسط', price: 2900 },
    { label: 'اريد سنتين مع بعض(سجل طلبيتك وعند الاتصال أخبرنا بالسنوات التي تريدها وشكرا', shortLabel: 'سنتين مع بعض', price: 5600 },
  ] : product.slug === 'chaussure-cuir-marron' ? [
    { label: '40', price: 3900 },
    { label: '41', price: 3900 },
    { label: '42', price: 3900 },
    { label: '43', price: 3900 },
    { label: '44', price: 3900 },
  ] : product.slug === 'ghilaf-lagna-tathbeet' ? [
    { label: 'غلاف وردي', price: 3950, color: '#ec4899', img: 0 },
    { label: 'غلاف بنفسجي', price: 3950, color: '#7c3aed', img: 1 },
    { label: 'غلاف أزرق', price: 3950, color: '#2563eb', img: 2 },
    { label: 'غلاف ذهبي', price: 3950, color: '#b45309', img: 3 },
    { label: 'غلاف أخضر', price: 3950, color: '#697327', img: 4 },
    { label: 'باك كامل بنفسجي', price: 3950, color: '#7c3aed', img: 5 },
    { label: 'باك كامل وردي', price: 3950, color: '#ec4899', img: 6 },
    { label: 'باك كامل أزرق', price: 3950, color: '#2563eb', img: 7 },
    { label: 'باك كامل ذهبي', price: 3950, color: '#b45309', img: 8 },
    { label: 'باك كامل أخضر', price: 3950, color: '#697327', img: 9 },
  ] : product.slug === 'cadre-dessin-enfant-a4' ? [
    { label: 'أسود', price: CADRE_BASE_PRICE, color: '#000000' },
    { label: 'بني', price: CADRE_BASE_PRICE, color: '#B9A07E' },
    { label: 'أبيض', price: CADRE_BASE_PRICE, color: '#E5E5E5' },
  ] : null;
  const [variant, setVariant] = useState(variants ? variants[0].label : null);

  const wordBoxPacks = useMemo(() => product.slug === 'word-box' ? [
    { label: 'باقة اكتشاف', subtitle: '1 لوحة + لغة واحدة', price: 3500, originalPrice: 3500, icon: '📖', emoji: '🌟', saving: 0, desc: 'اختر لغتك' },
    { label: 'باقة ثنائية', subtitle: '1 لوحة + اللغتين (عربية + فرنسية)', price: 4500, originalPrice: 7000, icon: '📚', emoji: '🔥', saving: 2500, desc: 'وفّر 2500 د.ج' },
    { label: 'باقة ثلاثية', subtitle: '1 لوحة + 3 لغات (عربية + فرنسية + إنجليزية)', price: 4900, originalPrice: 10500, icon: '🏆', emoji: '💥', saving: 5600, desc: 'وفّر 5600 د.ج' },
  ] : null, [product.slug]);
  const [pack, setPack] = useState(wordBoxPacks ? wordBoxPacks[0].label : null);
  const prevPackRef = useRef(null);
  const wordBoxLangs = ['عربية', 'فرنسية', 'إنجليزية'];
  const [packLang, setPackLang] = useState(wordBoxLangs[0]);
  const [wowAnim, setWowAnim] = useState(false);
  // Valeur initiale fixe (24:00:00) pour que le serveur et le navigateur
  // rendent la même chose : pas d'erreur d'hydratation. La vraie échéance
  // est posée après le montage et repart de 24 h à chaque expiration.
  const [timeLeft, setTimeLeft] = useState(24 * 60 * 60);
  // Valeurs initiales fixes pour que le rendu serveur soit identique au client.
  const [viewers, setViewers] = useState(14);
  const [recentMinutes, setRecentMinutes] = useState(4);
  const [recentCityIdx, setRecentCityIdx] = useState(0);
  const isWhatsAppProduct = product.slug === 'word-box' || product.slug === 'scenarios-anglais' || product.slug === CADRE_SLUG;
  const isWordBox = product.slug === 'word-box';
  // Le cadre : confirmation WhatsApp sans remise supplémentaire, juste une expédition plus rapide.
  const isCadreWhatsApp = product.slug === CADRE_SLUG;
  const whatsAppFreeDelivery = product.slug === 'scenarios-anglais';
  const whatsAppDiscount = isWordBox ? 200 : 0;

  useEffect(() => {
    if (!isWordBox && product.slug !== CADRE_SLUG) return;
    let end = Date.now() + 24 * 60 * 60 * 1000;
    const id = setInterval(() => {
      if (Date.now() >= end) end = Date.now() + 24 * 60 * 60 * 1000;
      setTimeLeft(Math.ceil((end - Date.now()) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [isWordBox, product.slug]);

  // Compteurs « gens qui regardent » / « dernière commande » : affichage seul.
  useEffect(() => {
    const id = setInterval(() => {
      setViewers(8 + Math.floor(Math.random() * 16));
      setRecentMinutes(1 + Math.floor(Math.random() * 9));
      setRecentCityIdx(i => (i + 1) % FOMO_CITIES.length);
    }, 8000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 400);
    const onResize = () => setIsMobile(window.innerWidth < 1024);
    onScroll();
    onResize();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const basePrice = wordBoxPacks ? (wordBoxPacks.find(p => p.label === pack)?.price || product.price) : (isCadre ? CADRE_BASE_PRICE : (variants ? (variants.find(v => v.label === variant)?.price ?? product.price) : product.price));

  // ViewContent : valeur en dinars entiers (les prix sont en DZD, pas en centimes)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.fbq && PIXEL_ID) {
      window.fbq('track', 'ViewContent', {
        content_name: product.name, content_ids: [product.id],
        content_type: 'product', value: basePrice, currency: 'DZD',
      });
    }
  }, []);

  const cadreQty = product.slug === 'cadre-dessin-enfant-a4' ? Object.values(frameQtys).reduce((a,b) => a + (Number(b)||0), 0) : 0;
  // Offre cadre : tarifs dégressifs (2=4400, 3=6000, 4=7000).
  const cadreUnitPrice = cadrePriceForQty(cadreQty);
  const cadreTotalPrice = product.slug === 'cadre-dessin-enfant-a4' ? cadreTotalForQty(cadreQty) : 0;
  const cadreAvgPrice = product.slug === 'cadre-dessin-enfant-a4' ? cadreTotalPrice : 0;
  const tierActive = product.slug === 'cadre-dessin-enfant-a4' ? false : (product.tierEnabled && product.tierQty && product.tierPrice && realQty >= product.tierQty);
  const effectivePrice = tierActive ? product.tierPrice : basePrice;
  const finalPrice = product.slug === 'cadre-dessin-enfant-a4' ? cadreUnitPrice : effectivePrice;
  const selectedPack = wordBoxPacks?.find(p => p.label === pack);
  const packWow = selectedPack?.saving > 0;
  const selectedWilaya = wilayas.find(w => w.id === Number(wilayaId));
  const isTblDisjon = product.slug === 'tbl-disjon';
  // produits ou chaque modele doit etre note dans la commande, meme le premier
  const alwaysRecordVariant = isTblDisjon || textVariantSlugs.includes(product.slug) || sizeVariantSlugs.includes(product.slug) || product.slug === 'ghilaf-lagna-tathbeet' || product.slug === 'cadre-dessin-enfant-a4';
  // livraison gratuite au bureau de retrait (tarif normal a domicile)
  const freeOfficeDelivery = product.slug === 'silsilat-hadaf';
  // tarif normal par wilaya (bureau ou domicile) pour tous les produits sauf silsilat-hadaf
  const delivery = selectedWilaya
    ? (deliveryType === 'office' ? (freeOfficeDelivery ? 0 : selectedWilaya.priceOffice) : selectedWilaya.price)
    : 0;
  const subtotal = product.slug === 'cadre-dessin-enfant-a4' ? cadreAvgPrice : finalPrice * realQty;
  const total = subtotal + delivery;
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const savings = (product.slug === 'cadre-dessin-enfant-a4') ? 0 : (product.tierEnabled && product.tierPrice ? product.price - product.tierPrice : 0);
  const imgs = Array.isArray(product.images) ? product.images : [];

  // Si l'admin n'a pas fixé de couleur de thème, on prend la dominante de l'image.
  useEffect(() => {
    if (normalizeHex(product.themeColor) || !imgs[0]) return;
    const cacheKey = 'ibi-theme:' + imgs[0];
    try {
      const cached = normalizeHex(window.localStorage.getItem(cacheKey));
      if (cached) { setAutoTheme(cached); return; }
    } catch {}
    let cancelled = false;
    autoThemeFromImages(imgs.slice(0, 2))
      .then((hex) => {
        if (cancelled || !hex) return;
        setAutoTheme(hex);
        try { window.localStorage.setItem(cacheKey, hex); } catch {}
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [product.themeColor, imgs[0]]);

  const filteredCommunes = wilayaId ? communes.filter(c => c.wilayaId === Number(wilayaId)) : [];

  // Vérifier si ce téléphone est bloqué pour ce produit
  useEffect(() => {
    if (isValidPhone(phone)) {
      fetch('/api/check-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.replace(/\s/g, ''), productId: product.id }),
      })
        .then(r => r.json())
        .then(data => {
          setBlocked(data.blocked);
        })
        .catch(() => {});
    } else {
      setBlocked(false);
    }
  }, [phone, product.id, product.name]);

  // Celebration overlay — palier atteint ou pack Duo/Trio sélectionné
  useEffect(() => {
    if (product.slug === 'cadre-dessin-enfant-a4') return;
    if (product.tierEnabled && tierActive && !prevTierRef.current) {
      prevTierRef.current = true;
      setCelebration({ savings, qty: realQty, tierQty: product.tierQty, tierPrice: product.tierPrice, price: product.price });
      const timer = setTimeout(() => setCelebration(null), 3500);
      return () => clearTimeout(timer);
    } else if (!tierActive) {
      prevTierRef.current = false;
    }
  }, [tierActive, product.tierEnabled, savings, product.tierQty, product.tierPrice, product.price, product.slug]);

  // Wow effect when upgrading to Duo/Trio pack
  useEffect(() => {
    if (wordBoxPacks && pack !== prevPackRef.current && selectedPack?.saving > 0) {
      prevPackRef.current = pack;
      setWowAnim(true);
      setCelebration({
        savings: selectedPack.saving,
        tierQty: 1,
        tierPrice: selectedPack.price,
        price: selectedPack.originalPrice,
        title: selectedPack.emoji + ' ' + selectedPack.label,
        subtitle: selectedPack.subtitle,
      });
      const timer = setTimeout(() => { setCelebration(null); setWowAnim(false); }, 3000);
      return () => clearTimeout(timer);
    } else if (wordBoxPacks) {
      prevPackRef.current = pack;
      setWowAnim(false);
    }
  }, [pack, wordBoxPacks, selectedPack?.saving, selectedPack?.label, selectedPack?.subtitle, selectedPack?.originalPrice, selectedPack?.price, selectedPack?.emoji]);

  const handleWilayaChange = (id) => {
    setWilayaId(id);
    setCommuneId('');
  };

  const submitOrder = async () => {
    if (submittedRef.current) return;
    if (!customer || !phone || !wilayaId || !communeId || realQty < 1) {
      setError(isCadre ? WHATSAPP_HINT : 'يرجى ملء جميع الحقول المطلوبة');
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!isValidPhone(phone)) {
      setPhoneTouched(true);
      setError('رقم الهاتف غير صحيح — 10 أرقام تبدأ بـ 0');
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    submittedRef.current = true;
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10);
    setError('');

    try {
      const packLangLabel = wordBoxPacks ? (pack === 'باقة اكتشاف' ? ` - ${packLang}` : (pack === 'باقة ثنائية' ? ' - عربية + فرنسية' : ' - عربية + فرنسية + إنجليزية')) : '';
      const variantLabel = wordBoxPacks ? ` (${pack}${packLangLabel})` : (product.slug === 'wordrope' ? ` (${colorQtys['أحمر']} أحمر + ${colorQtys['وردي']} وردي)` : isCadre ? ` (أسود: ${frameQtys['أسود']||0}, بني: ${frameQtys['بني']||0}, أبيض: ${frameQtys['أبيض']||0}) - ${plexiLabel}` : (variant && (alwaysRecordVariant || variant !== (variants?.[0]?.label || '')) ? ` (${variant})` : ''));
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id, qty: realQty, customer, phone,
          wilayaId: Number(wilayaId), communeId: Number(communeId),
          address, deliveryType, pageUrl: window.location.href,
          variantName: variantLabel ? `${product.name} ${variantLabel}`.trim() : undefined,
          variantPrice: (variants || wordBoxPacks) ? finalPrice : undefined,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطأ'); }
      const orderData = await res.json();
      if (typeof window !== 'undefined' && window.fbq && PIXEL_ID) {
        window.fbq('track', 'Purchase', {
          value: total, currency: 'DZD',
          content_name: product.name, content_ids: [product.id],
        }, { eventID: orderData.capiEventId });
      }

      submittingOrderRef.current = true;
      const merciParams = new URLSearchParams({
        order: orderData.number, name: product.name,
        qty: realQty.toString(), total: total.toString(),
        pid: product.id.toString(), capiEventId: orderData.capiEventId,
      });
      window.location.href = `/merci?${merciParams.toString()}`;
      return;
    } catch (e) {
      setError(e.message || 'حدث خطأ أثناء الطلب');
      submittedRef.current = false;
    }
  };

  const submitWhatsAppOrder = async () => {
    if (submittedRef.current) return;
    if (!customer || !phone || !wilayaId || !communeId || realQty < 1) {
      setError(WHATSAPP_HINT);
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!isValidPhone(phone)) {
      setPhoneTouched(true);
      setError('رقم الهاتف غير صحيح — 10 أرقام تبدأ بـ 0');
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    submittedRef.current = true;
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10);
    setError('');
    const packLangLabel = wordBoxPacks ? (pack === 'باقة اكتشاف' ? ` - ${packLang}` : (pack === 'باقة ثنائية' ? ' - عربية + فرنسية' : ' - عربية + فرنسية + إنجليزية')) : '';
    const variantLabel = wordBoxPacks ? ` (${pack}${packLangLabel})` : (isCadre ? ` (أسود: ${frameQtys['أسود']||0}, بني: ${frameQtys['بني']||0}, أبيض: ${frameQtys['أبيض']||0}) - ${plexiLabel}` : '');
    const waPrice = isCadre ? cadreUnitPrice : (finalPrice - (isWordBox ? whatsAppDiscount : 0));
    const waDelivery = whatsAppFreeDelivery ? 0 : delivery;
    const waTotal = waPrice * realQty + waDelivery;
    // En RTL, le séparateur de milliers de toLocaleString peut faire lire
    // « 2 600 » comme « 6002 » dans WhatsApp. On écrit donc les montants du
    // message sans espace : 2500, 4400, etc.
    const waNum = (n) => String(Math.round(Number(n) || 0));
    const waPriceLabel = isCadre && realQty >= CADRE_OFFER_QTY
      ? `${realQty} قطع بـ${waNum(waPrice * realQty)} د.ج`
      : `${waNum(waPrice)} د.ج`;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id, qty: realQty, customer, phone,
          wilayaId: Number(wilayaId), communeId: Number(communeId),
          address, deliveryType, pageUrl: window.location.href,
          variantName: variantLabel ? `${product.name} ${variantLabel}`.trim() : undefined,
          variantPrice: (variants || wordBoxPacks || (whatsAppFreeDelivery && !isWordBox) || isCadre) ? waPrice : undefined,
          source: 'whatsapp',
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطأ'); }
      const waOrderData = await res.json();
      if (typeof window !== 'undefined' && window.fbq && PIXEL_ID) {
        window.fbq('track', 'Purchase', {
          value: waTotal, currency: 'DZD',
          content_name: product.name, content_ids: [product.id],
        }, { eventID: waOrderData.capiEventId });
      }
    } catch (e) {
      setError(e.message || 'حدث خطأ أثناء الطلب');
      submittedRef.current = false;
      return;
    }
    const wilayaName = WILAYA_AR[Number(wilayaId)] || '';
    const communeName = filteredCommunes.find(c => c.id === Number(communeId))?.name || '';
    const packLabel = wordBoxPacks ? `${pack}${packLang ? ` (${packLang})` : ''}` : '';
    const deliveryTypeLabel = deliveryType === 'home' ? 'المنزل' : 'المكتب';
    const waColorLine = isCadreWhatsApp
      ? `📦 الألوان: أسود ${frameQtys['أسود'] || 0} · بني ${frameQtys['بني'] || 0} · أبيض ${frameQtys['أبيض'] || 0}`
      : `📦 ${packLabel}`;
    const waPlexiLine = isCadreWhatsApp ? `\n🛡️ الواجهة: ${plexiLabel}` : '';
    const waMsgDiscountLine = isWordBox ? '\n🎉 خصم 200 د.ج!' : (isCadreWhatsApp ? '\n⚡ توصيل أسرع!' : '\n🎉 توصيل مجاني!');
    const waMsgDeliveryLine = (isWordBox || isCadreWhatsApp) ? `\n🚚 التوصيل: ${waNum(waDelivery)} د.ج` : '';
    const waConfirmLine = isCadreWhatsApp ? '\n\n✅ ردّ بـ « تأكيد » من فضلك لتأكيد طلبك.' : '';
    const rawMsg = `\u202B🛒 تأكيد الطلبية - ${product.name}\n\n👤 الاسم: ${customer}\n📞 الهاتف: ${phone}\n📍 الولاية: ${wilayaName}\n📍 البلدية: ${communeName}\n${waColorLine}${waPlexiLine}\n🔢 الكمية: ${realQty}\n💰 السعر: ${waPriceLabel}${waMsgDiscountLine}${waMsgDeliveryLine}\n🏠 التوصيل إلى: ${deliveryTypeLabel}\n💵 المجموع: ${waNum(waTotal)} د.ج${waConfirmLine}\u202C`;
    const msg = encodeURIComponent(rawMsg);
    window.location.href = `https://wa.me/213552435702?text=${msg}`;
    submittedRef.current = false;
  };

  return (
    <div style={{
      '--p-accent': tk.accent,
      '--p-cta': tk.cta,
      '--p-text': tk.text,
      '--p-soft': tk.soft,
      '--p-soft-strong': tk.softStrong,
      '--p-border': tk.border,
      '--p-border-strong': tk.borderStrong,
    }}>
      <style dangerouslySetInnerHTML={{ __html: `
        * { user-select: none; -webkit-user-select: none; }
        input, textarea, select { user-select: auto; -webkit-user-select: auto; }
        @keyframes fadeInUp {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%,100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @keyframes giftBounce {
          0% { transform: scale(0) rotate(-15deg); opacity: 0; }
          40% { transform: scale(1.2) rotate(5deg); opacity: 1; }
          60% { transform: scale(0.95) rotate(-3deg); }
          80% { transform: scale(1.05) rotate(2deg); }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes lidOpen {
          0% { transform: translateY(0) rotate(0); }
          100% { transform: translateY(-60px) rotate(-10deg); opacity: 0; }
        }
        @keyframes particleFly {
          0% { transform: translate(0,0) scale(1); opacity: 1; }
          100% { transform: translate(var(--px),var(--py)) scale(0); opacity: 0; }
        }
        @keyframes shimmerText {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .order-btn {
          -webkit-tap-highlight-color: transparent;
        }
        .order-btn:active {
          transform: scale(0.96) !important;
          opacity: 0.85;
        }
      `}} />
      {/* COD Banner */}
        <div style={{ background: '#55C6C0', color: 'var(--wb-navy)', borderRadius: 0, padding: isCadre ? '12px 16px' : '14px 20px', textAlign: 'center', fontWeight: 900, fontSize: isCadre ? 15 : 18, lineHeight: 1.6, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 16 }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
            <path d="m7.5 4.27 9 5.15" />
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </svg>
          {isCadre
            ? 'نظرا لكثرة الطلب على المنتج، تعطى الأولوية للطلبات المؤكدة عبر الواتساب في الاسفل'
            : 'الدفع عند الاستلام'}
        </div>

      <div className="lg-flex-row" style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
        {/* Left column - Image */}
        <div style={{ flex: '1 1 50%', minWidth: 0, width: '100%' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 8, boxShadow: '0 8px 40px rgba(0,0,0,0.08)' }}>
            <div style={{ borderRadius: 12, overflow: 'hidden', background: '#f5f5f7', aspectRatio: '1' }}>
              <img src={imgs[imgIdx] || 'https://placehold.co/600x600/f5f5f7/8e8e93?text=N'} alt={product.name}
                   className="no-save-img" draggable={false} onContextMenu={(e) => e.preventDefault()}
                   style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          {imgs.length > 1 && (
            <div style={{ width: '100%', overflow: 'hidden' }}>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, scrollBehavior: 'smooth' }}>
                {imgs.slice(0, 10).map((img, i) => (
                  <button key={i} onClick={() => setImgIdx(i)}
                          style={{ minWidth: 80, width: 80, height: 80, borderRadius: 10, overflow: 'hidden', border: i === imgIdx ? '2px solid ' + c : '2px solid #e8e8ed', padding: 0, background: '#f5f5f7', cursor: 'pointer', flexShrink: 0 }}>
                    <img src={img} alt="" className="no-save-img" draggable={false} onContextMenu={(e) => e.preventDefault()} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Right column - Product info + Form */}
        <div style={{ flex: '1 1 50%', minWidth: 0, width: '100%' }}>
          <div style={{ position: 'sticky', top: 80, background: '#fff', border: '1px solid #e5e5ea', boxShadow: '0 8px 40px rgba(0,0,0,0.08)' }}>
            <div style={{ height: 4, background: 'var(--wb-teal)' }} />
            <div style={{ textAlign: 'center', padding: '16px 20px 0' }}>
            {/* Product title & price */}
            <div style={{ textAlign: 'center', position: 'relative' }}>
              <h1 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, lineHeight: 1.3, color: '#1d1d1f' }}>{product.name}</h1>
              {reviewSummary && (
                <a href="#customer-reviews" aria-label={`تقييم ${reviewSummary.average.toFixed(1)} من 5، ${reviewSummary.count} آراء العملاء`}
                   style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginBottom: 8, color: '#80613E', fontSize: 14, fontWeight: 800 }}>
                  <span style={{ color: '#C28A32', letterSpacing: 1 }}>{'★'.repeat(Math.round(reviewSummary.average))}{'☆'.repeat(5 - Math.round(reviewSummary.average))}</span>
                  <span>{reviewSummary.average.toFixed(1)} · {reviewSummary.count} آراء العملاء</span>
                </a>
              )}
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
                {product.oldPrice && <span style={{ fontSize: 16, color: '#8e8e93', textDecoration: 'line-through' }}>{product.oldPrice.toLocaleString('fr-FR')} د.ج</span>}
                <span style={{
                  fontSize: 28, fontWeight: 800, color: tierActive ? '#697327' : c,
                  transition: 'transform 0.3s, color 0.3s',
                }}>
                  {product.slug === CADRE_SLUG && cadreQty >= CADRE_OFFER_QTY ? (
                    <>{cadreTotalPrice.toLocaleString('fr-FR')} <span style={{ fontSize: 16 }}>د.ج</span>{' '}<span style={{ fontSize: 12, fontWeight: 900, color: '#be123c' }}>لـ{cadreQty} قطع</span></>
                  ) : (
                    <>{finalPrice.toLocaleString('fr-FR')} <span style={{ fontSize: 16 }}>د.ج</span></>
                  )}
                </span>
                {tierActive && product.price !== effectivePrice && (
                  <span style={{ fontSize: 14, color: '#8e8e93', textDecoration: 'line-through' }}>{product.price.toLocaleString('fr-FR')}</span>
                )}
              </div>
              {discount > 0 && !tierActive && <span style={{ display: 'inline-block', background: 'var(--p-cta)', color: '#fff', fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 800, marginTop: 8 }}>خصم {discount}%</span>}
              {tierActive && savings > 0 && (
                <span style={{ display: 'inline-block', background: 'var(--p-cta)', color: '#fff', fontSize: 13, padding: '6px 16px', borderRadius: 20, fontWeight: 900, marginTop: 8 }}>
                  ✅ توفير {savings.toLocaleString('fr-FR')} د.ج لكل قطعة!
                </span>
              )}
              {isCadre && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexWrap: 'wrap', background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 10, padding: '8px 12px', marginTop: 10, fontSize: 13, fontWeight: 800, color: '#be123c', lineHeight: 1.5 }}>
                  🎁 1 بـ {CADRE_BASE_PRICE} / 2 بـ {CADRE_PRICE_2} / 3 بـ {CADRE_PRICE_3} / 4 بـ {CADRE_PRICE_4} دج — ينتهي خلال
                  <span dir="ltr" style={{ fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}>{offerCountdown(timeLeft)}</span>
                </div>
              )}
              {product.description && <p style={{ color: '#6e6e73', marginTop: 12, fontSize: 14, lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: product.description }} />}
            </div>

            <div style={{ background: 'var(--p-soft)', borderRadius: 12, padding: '10px 16px', margin: '0 20px 16px', textAlign: 'center', border: '1px solid var(--p-border)' }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--p-text)', lineHeight: 1.6 }}>
                {displayStock > 0 && displayStock <= lowStockLimit
                  ? `متوفر — بقي ${displayStock} فقط في المخزون`
                  : displayStock > 0 ? 'متوفر للطلب — الدفع عند الاستلام' : 'غير متوفر حالياً'}
              </div>
            </div>

            {isFomoProduct && displayStock > 0 && (
              <div style={{ margin: '0 20px 16px', padding: '10px 14px', background: '#fff', border: '1px solid #fecdd3', borderRadius: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12, fontWeight: 800, color: '#1d1d1f', lineHeight: 1.6 }}>
                  <span>👀 {viewers} شخصاً يشاهدون هذا المنتج الآن</span>
                  <span>🛒 طلب قبل {recentMinutes} دقائق من {FOMO_CITIES[recentCityIdx]}</span>
                </div>
                <div style={{ marginTop: 8, fontSize: 12, fontWeight: 800, color: '#be123c' }}>
                  بقي {displayStock} من {lotSize} في الدفعة الحالية
                </div>
                <div style={{ marginTop: 5, height: 7, borderRadius: 999, background: '#ffe4e6', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(displayStock / lotSize) * 100}%`, background: '#be123c', borderRadius: 999 }} />
                </div>
              </div>
            )}

            {blocked ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
                <div style={{ fontSize: 18, fontWeight: 900, color: '#dc2626', marginBottom: 8, lineHeight: 1.6 }}>
                  عذراً، هذه الصفحة غير متاحة حالياً
                </div>
                <div style={{ fontSize: 14, color: '#6e6e73', lineHeight: 1.6 }}>
                  يرجى تحديث الصفحة أو المحاولة لاحقاً.
                </div>
              </div>
            ) : (
            <form ref={formRef} data-order-form onFocusCapture={trackOrderStart} onSubmit={e => { e.preventDefault(); submitOrder(); }} style={{ padding: '0 20px 20px' }}>
              {/* Name */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>الاسم</label>
                <input value={customer} onChange={e => setCustomer(e.target.value)}
                       placeholder="أدخل الاسم" autoComplete="name" name="name"
                       style={{ width: '100%', padding: '12px 16px', border: '1.5px solid #d2d2d7', borderRadius: 12, fontSize: 16, background: '#fff' }}
                       onFocus={e => e.target.style.borderColor = 'var(--p-accent)'}
                       onBlur={e => e.target.style.borderColor = '#d2d2d7'} />
              </div>

              {/* Phone */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>رقم الهاتف</label>
                <input value={formatPhone(phone)}
                       onChange={e => setPhone(phoneDigits(e.target.value))}
                       onBlur={e => { setPhoneTouched(true); e.target.style.borderColor = '#d2d2d7'; }}
                       type="tel" inputMode="tel" autoComplete="tel" name="tel"
                       maxLength={13}
                       placeholder="05XX XX XX XX" dir="ltr" aria-label="رقم الهاتف"
                       style={{ width: '100%', padding: '12px 16px', border: `1.5px solid ${phoneTouched && phone && !isValidPhone(phone) ? '#e5484d' : '#d2d2d7'}`, borderRadius: 12, fontSize: 16, textAlign: 'left', background: '#fff', letterSpacing: '0.5px' }}
                       onFocus={e => e.target.style.borderColor = 'var(--p-accent)'} />
                <div style={{ fontSize: 12, color: phoneTouched && phone && !isValidPhone(phone) ? '#e5484d' : '#8e8e93', marginTop: 4 }}>
                  {phoneTouched && phone && !isValidPhone(phone)
                    ? 'رقم غير صحيح — 10 أرقام تبدأ بـ 0'
                    : 'سنقوم بالاتصال بك عبر هذا الرقم لتأكيد الطلب.'}
                </div>
              </div>

              {/* Wilaya */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>الولاية</label>
                <select value={wilayaId} onChange={e => handleWilayaChange(e.target.value)}
                        style={{ width: '100%', padding: '12px 16px', border: '1.5px solid #d2d2d7', borderRadius: 12, fontSize: 16, background: '#fff', appearance: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'14\' height=\'14\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236e6e73\' stroke-width=\'2.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'left 14px center', paddingLeft: 40 }}>
                  <option value="">اختر الولاية</option>
                  {wilayas.map(w => <option key={w.id} value={w.id}>{WILAYA_AR[w.id] || w.name} / {w.name}</option>)}
                </select>
                {selectedWilaya && (
                  <div style={{ marginTop: 7, fontSize: 12, fontWeight: 700, color: 'var(--p-text)', lineHeight: 1.6 }}>
                    التوصيل للمنزل: {selectedWilaya.price.toLocaleString('fr-FR')} د.ج · إلى المكتب: {freeOfficeDelivery ? 'مجاني' : `${selectedWilaya.priceOffice.toLocaleString('fr-FR')} د.ج`}
                  </div>
                )}
              </div>

              {/* Commune */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>البلدية</label>
                <select value={communeId} onChange={e => setCommuneId(e.target.value)} disabled={!wilayaId}
                        style={{ width: '100%', padding: '12px 16px', border: '1.5px solid #d2d2d7', borderRadius: 12, fontSize: 16, background: '#fff', opacity: wilayaId ? 1 : 0.5, appearance: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'14\' height=\'14\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236e6e73\' stroke-width=\'2.5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'left 14px center', paddingLeft: 40 }}>
                  <option value="">اختر البلدية</option>
                  {filteredCommunes.map((c, i) => <option key={c.id || i} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              {/* Variant selector (non word-box) */}
              {variants && product.slug === 'wordrope' && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>اختيار الألوان</label>
                  <div style={{ display: 'flex', gap: 16 }}>
                    {variants.map(v => {
                      const cq = colorQtys[v.label] || 0;
                      return (
                        <div key={v.label} style={{ flex: 1, textAlign: 'center', background: '#f8f9fa', borderRadius: 14, padding: '12px 8px' }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: v.color, border: '3px solid rgba(0,0,0,0.15)', margin: '0 auto 8px' }} />
                          <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 8 }}>{v.label}</div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                            <button type="button" onClick={() => setColorQtys(prev => ({ ...prev, [v.label]: Math.max(0, (prev[v.label] || 0) - 1) }))}
                                    style={{ width: 32, height: 32, borderRadius: '50%', border: '1.5px solid #d2d2d7', background: '#fff', fontSize: 18, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1d1d1f' }}>−</button>
                            <div style={{ fontSize: 20, fontWeight: 900, minWidth: 28, textAlign: 'center' }}>{cq}</div>
                            <button type="button" onClick={() => setColorQtys(prev => ({ ...prev, [v.label]: (prev[v.label] || 0) + 1 }))}
                                    style={{ width: 32, height: 32, borderRadius: '50%', border: '1.5px solid #d2d2d7', background: '#fff', fontSize: 18, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1d1d1f' }}>+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {isCadre && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 4, color: '#17131A' }}>نوع الواجهة</label>
                  <div style={{ fontSize: 12, color: '#6e6e73', marginBottom: 10, lineHeight: 1.6 }}>
                    واجهة {CADRE_PLEXI_LABEL}: الأكثر أماناً لرسومات الأطفال.
                  </div>
                  <div style={{ width: '100%', padding: '12px 14px', borderRadius: 14, textAlign: 'right', border: '2px solid #17131A', background: '#f8f9fa', boxShadow: '0 4px 18px rgba(23,19,26,0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                          background: '#17131A', color: '#fff', fontSize: 12, fontWeight: 900, lineHeight: 1,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>✓</span>
                        <span style={{ fontSize: 16, fontWeight: 900, color: '#17131A' }}>واجهة {CADRE_PLEXI_LABEL}</span>
                      </span>
                      <span style={{ background: '#EDF6EF', color: '#15803d', fontSize: 12, fontWeight: 900, padding: '4px 10px', borderRadius: 12, whiteSpace: 'nowrap' }}>آمنة للأطفال</span>
                    </div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '9px 10px', borderRadius: 10, background: '#fff', border: '1px solid #e8e8ed' }}>
                        <span style={{ fontSize: 14, fontWeight: 800, color: '#17131A' }}>1 اطار</span>
                        <span style={{ fontSize: 15, fontWeight: 900, color: '#17131A' }}>{CADRE_BASE_PRICE.toLocaleString('fr-FR')} د.ج</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '9px 10px', borderRadius: 10, background: '#fff', border: '1px solid #e8e8ed' }}>
                        <span style={{ fontSize: 14, fontWeight: 800, color: '#17131A' }}>2 اطارات</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 900, color: '#15803d', background: '#EDF6EF', padding: '2px 8px', borderRadius: 999 }}>وفّر 600 دج</span>
                          <span style={{ fontSize: 15, fontWeight: 900, color: '#17131A' }}>{CADRE_PRICE_2.toLocaleString('fr-FR')} د.ج</span>
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '9px 10px', borderRadius: 10, background: '#fff', border: '1px solid #e8e8ed' }}>
                        <span style={{ fontSize: 14, fontWeight: 800, color: '#17131A' }}>3 اطارات</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 900, color: '#15803d', background: '#EDF6EF', padding: '2px 8px', borderRadius: 999 }}>وفّر 1500 دج</span>
                          <span style={{ fontSize: 15, fontWeight: 900, color: '#17131A' }}>{CADRE_PRICE_3.toLocaleString('fr-FR')} د.ج</span>
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px 10px', borderRadius: 10, background: '#fff1f2', border: '1.5px solid #fecdd3', boxShadow: '0 2px 8px rgba(190,18,60,0.08)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 14, fontWeight: 900, color: '#17131A' }}>4 اطارات</span>
                          <span style={{ fontSize: 10, fontWeight: 900, color: '#fff', background: '#be123c', padding: '2px 8px', borderRadius: 999 }}>أفضل عرض 🔥</span>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 900, color: '#be123c', background: '#fff', padding: '2px 8px', borderRadius: 999, border: '1px solid #fecdd3' }}>وفّر 3000 دج</span>
                          <span style={{ fontSize: 16, fontWeight: 900, color: '#be123c' }}>{CADRE_PRICE_4.toLocaleString('fr-FR')} د.ج</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {isCadre && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 10, color: '#1d1d1f' }}>اختر كمية كل لون إطار</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {['أسود', 'بني', 'أبيض'].map(lbl => {
                      const fq = frameQtys[lbl] || 0;
                      const v = variants?.find(x => x.label === lbl);
                      const color = v?.color || '#000';
                      const isSel = fq > 0;
                      const borderColor = lbl === 'أبيض' ? '#c7c7cc' : color;
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setFrameQtys(prev => ({ ...prev, [lbl]: (prev[lbl] || 0) + 1 }))}
                          style={{ flex: '1 1 0', minWidth: 96, textAlign: 'center', background: '#f8f9fa', borderRadius: 14, padding: '12px 4px', border: isSel ? `2px solid ${lbl === 'أبيض' ? '#17131A' : color}` : '1.5px solid #e8e8ed', cursor: 'pointer', boxShadow: isSel ? `0 0 0 2px ${color}20` : 'none' }}
                        >
                          <div style={{ width: 28, height: 38, borderRadius: 2, border: `2px solid ${borderColor}`, margin: '0 auto 10px', background: lbl === 'أبيض' ? '#fff' : 'transparent' }} />
                          <div style={{ fontSize: 14, fontWeight: 900, marginBottom: 8 }}>
                            {lbl}
                            {lbl === 'أسود' && (
                              <span style={{ display: 'block', marginTop: 4, background: '#be123c', color: '#fff', fontSize: 10, fontWeight: 900, padding: '2px 7px', borderRadius: 10 }}>الأكثر طلباً</span>
                            )}
                            {lbl === 'أبيض' && (
                              <span style={{ display: 'block', marginTop: 4, background: '#55C6C0', color: '#17131A', fontSize: 10, fontWeight: 900, padding: '2px 7px', borderRadius: 10 }}>جديد</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                            <span onClick={(e) => { e.stopPropagation(); setFrameQtys(prev => ({ ...prev, [lbl]: Math.max(0, (prev[lbl] || 0) - 1) })); }}
                                  style={{ width: 26, height: 26, borderRadius: '50%', border: '1.5px solid #d2d2d7', background: '#fff', fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#1d1d1f', flexShrink: 0, lineHeight: 1, userSelect: 'none' }}>−</span>
                            <div style={{ fontSize: 18, fontWeight: 900, minWidth: 18, textAlign: 'center', lineHeight: 1 }}>{fq}</div>
                            <span onClick={(e) => { e.stopPropagation(); setFrameQtys(prev => ({ ...prev, [lbl]: (prev[lbl] || 0) + 1 })); }}
                                  style={{ width: 26, height: 26, borderRadius: '50%', border: '1.5px solid #d2d2d7', background: '#fff', fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#1d1d1f', flexShrink: 0, lineHeight: 1, userSelect: 'none' }}>+</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {realQty < 1 && <div style={{ color: '#dc2626', fontSize: 13, marginTop: 6, fontWeight: 700 }}>يرجى إضافة كمية على الأقل</div>}
                </div>
              )}
              {product.slug !== 'cadre-dessin-enfant-a4' && variants && sizeVariantSlugs.includes(product.slug) && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 10, color: '#1d1d1f' }}>اختر المقاس / Choisir la pointure</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {variants.map(v => {
                      const on = variant === v.label;
                      return (
                        <button key={v.label} type="button" onClick={() => setVariant(v.label)}
                                style={{
                                  minWidth: 62, padding: '12px 18px', borderRadius: 12,
                                  fontSize: 17, fontWeight: 900,
                                  border: on ? '2px solid ' + c : '2px solid #d2d2d7',
                                  background: on ? c : '#fff',
                                  color: on ? '#fff' : '#1d1d1f',
                                  cursor: 'pointer', transition: 'all .2s',
                                }}>{v.label}</button>
                      );
                    })}
                  </div>
                </div>
              )}
              {product.slug !== 'cadre-dessin-enfant-a4' && variants && product.slug !== 'wordrope' && textVariantSlugs.includes(product.slug) && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 10, color: '#1d1d1f' }}>{product.slug === 'baqat-obaqera-badr' ? 'اختر الباقة' : 'اختر المستوى الدراسي'}</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {variants.map(v => {
                        const on = variant === v.label;
                        return (
                      <button key={v.label} type="button" onClick={() => setVariant(v.label)}
                              style={{
                                display: 'flex', alignItems: 'center', gap: 12, width: '100%',
                                padding: '14px 16px', borderRadius: 12, textAlign: 'right',
                                border: on ? '2px solid ' + c : '2px solid #d2d2d7',
                                background: on ? '#f6f6f8' : '#fff',
                                cursor: 'pointer', transition: 'all .2s',
                              }}>
                        <span style={{
                          width: 26, height: 26, borderRadius: '50%', flex: '0 0 26px',
                          border: on ? 'none' : '2px solid #c7c7cc', background: on ? c : '#fff',
                          color: '#fff', fontSize: 15, fontWeight: 900, lineHeight: 1,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>{on ? '✓' : ''}</span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'block', fontSize: 16, fontWeight: 900, color: '#1d1d1f', lineHeight: 1.35 }}>{v.shortLabel || v.label}</span>
                          <span style={{ display: 'block', fontSize: 14, fontWeight: 900, color: c, marginTop: 3 }}>{v.price.toLocaleString('fr-FR')} د.ج</span>
                        </span>
                      </button>
                        );
                      })}
                  </div>
                </div>
              )}
              {product.slug !== 'cadre-dessin-enfant-a4' && variants && product.slug !== 'wordrope' && !textVariantSlugs.includes(product.slug) && !sizeVariantSlugs.includes(product.slug) && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 10, color: '#1d1d1f' }}>{product.slug === 'ghilaf-lagna-tathbeet' ? 'اختر اللون / الباقة' : product.slug === 'cadre-dessin-enfant-a4' ? 'اختر لون الإطار' : 'اختر الموديل'}</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                    {variants.map(v => {
                        const photoSrc = v.imgUrl || (typeof v.img === 'number' ? imgs[v.img] : null);
                        const isPhoto = Boolean(photoSrc);
                        const longLabel = (v.shortLabel || v.label).length > 14;
                        return (
                      <button key={v.label} type="button" onClick={() => { setVariant(v.label); if (!v.imgUrl && typeof v.img === 'number' && imgs[v.img]) setImgIdx(v.img); }}
                              style={{
                                flex: '1 1 calc(50% - 6px)', padding: 0, borderRadius: 14, overflow: 'hidden',
                                border: variant === v.label ? '3px solid ' + c : '2px solid #d2d2d7',
                                background: '#fff',
                                cursor: 'pointer', textAlign: 'center', transition: 'all .2s',
                              }}>
                        {isPhoto ? (
                          <img src={photoSrc} alt={v.label} className="no-save-img" draggable={false} onContextMenu={(e) => e.preventDefault()} style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }} />
                        ) : (
                          <div style={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f7' }}>
                            {v.color && (
                              product.slug === 'cadre-dessin-enfant-a4' ? (
                                <div style={{ width: 52, height: 72, borderRadius: 0, background: 'transparent', border: variant === v.label ? '4px solid ' + v.color : '3px solid ' + v.color }} />
                              ) : (
                                <div style={{ width: 40, height: 40, borderRadius: '50%', background: v.color, border: '2px solid rgba(0,0,0,0.15)' }} />
                              )
                            )}
                          </div>
                        )}
                        <div style={{
                          padding: '10px 8px', fontSize: longLabel ? 14 : 17, lineHeight: 1.35, fontWeight: 900,
                          background: variant === v.label ? c : '#fff',
                          color: variant === v.label ? '#fff' : '#1d1d1f',
                        }}>
                          {v.shortLabel || v.label}
                          {(product.slug === 'ghilaf-lagna-tathbeet' || product.slug === 'cadre-dessin-enfant-a4') && v.price && (
                            <div style={{ fontSize: 13, fontWeight: 900, marginTop: 3, opacity: 0.75 }}>{(product.slug === 'cadre-dessin-enfant-a4' ? finalPrice : v.price).toLocaleString('fr-FR')} د.ج</div>
                          )}
                        </div>
                      </button>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Word-box pack selector */}
              {wordBoxPacks && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 10, color: '#1d1d1f' }}>اختر باقتك</label>
                  {wordBoxPacks.some(p => p.saving > 0) && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 10, padding: '8px 12px', marginBottom: 10, fontSize: 13, fontWeight: 800, color: '#be123c', lineHeight: 1.5 }}>
                      ⏳ ينتهي خصم الباقة الثنائية والثلاثية خلال
                      <span dir="ltr" style={{ fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}>{offerCountdown(timeLeft)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {wordBoxPacks.map(p => {
                      const active = pack === p.label;
                      const showWow = wowAnim && p.saving > 0 && active;
                      const packColors = { 'باقة اكتشاف': '#fefce8', 'باقة ثنائية': '#faf5ff', 'باقة ثلاثية': '#fce7f3' };
                      const bg = packColors[p.label] || '#fff';
                      return (
                        <button key={p.label} type="button" onClick={() => setPack(p.label)}
                                style={{
                                  display: 'flex', alignItems: 'center', gap: 14,
                                  padding: '14px 16px', borderRadius: 14,
                                  border: active ? '2px solid ' + c : '1.5px solid #d2d2d7',
                                  background: active ? bg : bg,
                                  cursor: 'pointer', textAlign: 'right', transition: 'all .25s',
                                  boxShadow: active ? '0 4px 20px rgba(0,0,0,0.1)' : 'none',
                                  transform: active ? 'scale(1.02)' : 'scale(1)',
                                  position: 'relative', overflow: 'hidden',
                                }}>
                          {showWow && (
                            <div style={{
                              position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                              background: `linear-gradient(90deg, ${c}, #ffd700, ${c})`,
                              backgroundSize: '200% 100%',
                              animation: 'shimmerText 1.5s linear',
                            }} />
                          )}
                          <div style={{
                            fontSize: 32, flexShrink: 0, width: 48, textAlign: 'center',
                            animation: showWow ? 'giftBounce 0.8s ease-out' : 'none',
                          }}>{p.icon}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 16, fontWeight: 900, color: '#1d1d1f' }}>{p.label}</span>
                              {p.label === 'باقة ثلاثية' && (
                                <span style={{ background: '#be123c', color: '#fff', fontSize: 10, fontWeight: 900, padding: '2px 8px', borderRadius: 10 }}>الأكثر طلباً</span>
                              )}
                              {p.saving > 0 && (
                                <span style={{ background: '#be123c', color: '#fff', fontSize: 10, fontWeight: 900, padding: '2px 8px', borderRadius: 10, fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}>
                                  ⏳ {offerCountdown(timeLeft)}
                                </span>
                              )}
                              {showWow && (
                                <span style={{
                                  background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
                                  color: '#fff', fontSize: 10, fontWeight: 900,
                                  padding: '2px 8px', borderRadius: 10,
                                  animation: 'pulse 1.5s linear',
                                }}>
                                  {p.desc}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#8e8e93', fontWeight: 600, marginTop: 2 }}>{p.subtitle}</div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                              <span style={{
                                fontSize: 18, fontWeight: 900,
                                color: active ? c : '#1d1d1f',
                                transition: 'color .2s',
                              }}>
                                {p.price.toLocaleString('fr-FR')} <span style={{ fontSize: 12 }}>د.ج</span>
                              </span>
                              {p.saving > 0 && (
                                <span style={{ fontSize: 12, color: '#8e8e93', textDecoration: 'line-through' }}>
                                  {p.originalPrice.toLocaleString('fr-FR')} د.ج
                                </span>
                              )}
                            </div>
                          </div>
                          {active && (
                            <div style={{
                              width: 24, height: 24, borderRadius: '50%', background: c,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              color: '#fff', fontSize: 13, fontWeight: 900, flexShrink: 0,
                            }}>✓</div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Language selector for Découverte pack */}
                  {pack === 'باقة اكتشاف' && (
                    <div style={{ marginTop: 12, background: '#f8f9fa', borderRadius: 12, padding: '12px 16px' }}>
                      <label style={{ fontSize: 13, fontWeight: 800, display: 'block', marginBottom: 8, color: '#555' }}>اختر اللغة</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {wordBoxLangs.map(lang => (
                          <button key={lang} type="button" onClick={() => setPackLang(lang)}
                                  style={{
                                    flex: 1, padding: '10px 8px', borderRadius: 10,
                                    border: packLang === lang ? '2px solid ' + c : '1.5px solid #d2d2d7',
                                    background: packLang === lang ? c : '#fff',
                                    color: packLang === lang ? '#fff' : '#1d1d1f',
                                    fontSize: 14, fontWeight: 800, cursor: 'pointer',
                                    textAlign: 'center', transition: 'all .2s',
                                  }}>
                            {lang}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity - + */}
              {product.slug !== 'wordrope' && product.slug !== 'cadre-dessin-enfant-a4' && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>الكمية</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button type="button" onClick={() => setQty(Math.max(1, qty - 1))}
                          style={{ width: 44, height: 44, borderRadius: 12, border: '1.5px solid var(--p-border)', background: 'var(--p-soft)', fontSize: 22, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--p-text)' }}>
                    −
                  </button>
                  <div style={{ fontSize: 22, fontWeight: 900, minWidth: 40, textAlign: 'center', color: '#1d1d1f' }}>{qty}</div>
                  <button type="button" onClick={() => setQty(qty + 1)}
                          style={{ width: 44, height: 44, borderRadius: 12, border: '1.5px solid var(--p-border)', background: 'var(--p-soft)', fontSize: 22, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--p-text)' }}>
                    +
                  </button>
                  <div style={{ fontSize: 16, fontWeight: 700, color: tierActive ? '#697327' : c }}>× {finalPrice.toLocaleString('fr-FR')} د.ج</div>
                </div>
              </div>
              )}
              {(product.slug === 'wordrope' || product.slug === 'cadre-dessin-enfant-a4') && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>المجموع: {realQty} قطعة</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'center', padding: '8px 0' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, minWidth: 40, textAlign: 'center', color: '#1d1d1f' }}>{realQty}</div>
                  {product.slug === 'cadre-dessin-enfant-a4' ? (
                    <div style={{ fontSize: 16, fontWeight: 700, color: c }}>{cadreAvgPrice.toLocaleString('fr-FR')} د.ج</div>
                  ) : (
                    <div style={{ fontSize: 16, fontWeight: 700, color: tierActive ? '#697327' : c }}>× {finalPrice.toLocaleString('fr-FR')} د.ج = {(finalPrice * realQty).toLocaleString('fr-FR')} د.ج</div>
                  )}
                </div>
              </div>
              )}

              {/* Tier message + Gift */}
              {product.slug === 'cadre-dessin-enfant-a4' && realQty > 0 && realQty < 4 && (
                <div style={{ background: '#fefce8', borderRadius: 12, padding: '12px 16px', marginBottom: 16, textAlign: 'center' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#92400e' }}>
                    {realQty === 1 && `➕ أضف 1 فقط وخُذ 2 اطارات بـ ${CADRE_PRICE_2.toLocaleString('fr-FR')} د.ج!`}
                    {realQty === 2 && `➕ أضف 1 فقط وخُذ 3 اطارات بـ ${CADRE_PRICE_3.toLocaleString('fr-FR')} د.ج!`}
                    {realQty === 3 && `➕ أضف 1 فقط وخُذ 4 اطارات بـ ${CADRE_PRICE_4.toLocaleString('fr-FR')} د.ج!`}
                  </span>
                </div>
              )}
              {product.slug !== 'cadre-dessin-enfant-a4' && product.tierEnabled && product.tierQty && realQty < product.tierQty && (
                <div style={{ background: '#fefce8', borderRadius: 12, padding: '12px 16px', marginBottom: 16, textAlign: 'center' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#92400e' }}>
                    {(product.tierMessage || `➕ أضف {remaining} فقط ووفر ${savings.toLocaleString('fr-FR')} د.ج لكل قطعة!`).replace(/\{remaining\}/g, product.tierQty - realQty)}
                  </span>
                </div>
              )}
              {/* Delivery type */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 800, display: 'block', marginBottom: 6, color: '#1d1d1f' }}>نوع التوصيل</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" onClick={() => setDeliveryType('home')}
                          style={{ flex: 1, padding: '15px 8px', borderRadius: 14, border: deliveryType === 'home' ? '2px solid var(--p-accent)' : '2px solid #e8e8ed', background: deliveryType === 'home' ? 'var(--p-soft-strong)' : '#fff', color: 'var(--p-text)', cursor: 'pointer', transition: 'all .2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 17, fontWeight: 900 }}>التوصيل إلى المنزل</span>
                  </button>
                  <button type="button" onClick={() => setDeliveryType('office')}
                          style={{ flex: 1, padding: '15px 8px', borderRadius: 14, border: deliveryType === 'office' ? '2px solid var(--p-accent)' : '2px solid #e8e8ed', background: deliveryType === 'office' ? 'var(--p-soft-strong)' : '#fff', color: 'var(--p-text)', cursor: 'pointer', transition: 'all .2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: 17, fontWeight: 900 }}>التوصيل إلى المكتب</span>
                  </button>
                </div>
              </div>

              {/* Order Summary: displayed before the order actions */}
              <div style={{ marginTop: 20, background: 'var(--p-soft)', borderRadius: 14, padding: 16, border: '1px solid var(--p-border)' }}>
                <h3 style={{ fontSize: 16, fontWeight: 900, marginBottom: 4, color: '#1d1d1f' }}>ملخص الطلبية</h3>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px dashed #d2d2d7' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#1d1d1f' }}>سعر المنتج</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: tierActive ? '#697327' : '#6e6e73' }}>
                      {product.slug === CADRE_SLUG && cadreQty >= CADRE_OFFER_QTY ? <>{cadreTotalPrice.toLocaleString('fr-FR')} د.ج <span style={{ fontSize: 12, color: '#8e8e93' }}>({cadreQty} قطع)</span></> : <>{finalPrice.toLocaleString('fr-FR')} د.ج</>}
                      {tierActive && <span style={{ fontSize: 12, color: '#8e8e93', textDecoration: 'line-through', marginLeft: 6 }}>{product.price.toLocaleString('fr-FR')}</span>}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px dashed #d2d2d7' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#1d1d1f' }}>الكمية</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#6e6e73' }}>{realQty}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px dashed #d2d2d7' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#1d1d1f' }}>{deliveryType === 'home' ? 'سعر التوصيل للمنزل' : 'سعر التوصيل للمكتب'}</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: freeOfficeDelivery && deliveryType === 'office' ? '#697327' : '#6e6e73' }}>
                      {freeOfficeDelivery && deliveryType === 'office'
                        ? 'مجاني'
                        : (delivery > 0 ? `${delivery.toLocaleString('fr-FR')} د.ج` : 'اختر الولاية')}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
                    <span style={{ fontSize: 16, fontWeight: 900, color: '#1d1d1f' }}>{selectedWilaya ? 'السعر الإجمالي' : 'الإجمالي قبل التوصيل'}</span>
                    <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--p-text)' }}>{total.toLocaleString('fr-FR')} د.ج</span>
                  </div>
                </div>
              </div>

              {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '12px 16px', borderRadius: 12, fontSize: 14, marginTop: 16 }}>{error}</div>}

              <button type="submit" className="order-btn"
                      style={{ width: '100%', padding: isCadre ? '12px 20px' : '16px 20px', marginTop: 16, background: '#55C6C0', color: '#fff', fontSize: 20, fontWeight: 900, lineHeight: isCadre ? 1.25 : 1.3, borderRadius: 14, border: 'none', cursor: 'pointer', transition: 'transform .15s, opacity .15s' }}>
                {orderNowLabel}
              </button>

              {isWhatsAppProduct && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, justifyContent: 'center' }}>
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#697327', background: '#EDF6EF', padding: '6px 14px', borderRadius: 20 }}>
                      {isCadreWhatsApp ? '🎉 توصيل أسرع عند التأكيد عبر واتساب' : (isWordBox ? '🎉 خصم 200 د.ج عند التأكيد عبر واتساب' : '🎉 توصيل مجاني عند التأكيد عبر واتساب')}
                    </span>
                  </div>
                  <button type="button" onClick={submitWhatsAppOrder}
                          style={{ width: '100%', padding: '16px 24px', background: '#25D366', color: '#fff', fontSize: 20, fontWeight: 900, borderRadius: 14, border: 'none', cursor: 'pointer', transition: 'transform .15s, opacity .15s' }}
                          className="order-btn">
                    {isCadreWhatsApp ? whatsAppLabel : (isWordBox ? '📱 تأكيد عبر واتساب - خصم 200 د.ج' : '📱 تأكيد عبر واتساب - توصيل مجاني')}
                  </button>
                </div>
              )}
            </form>
            )}
          </div>
        </div>
      </div>
    </div>

      {/* Landing page gallery - product images */}
      {imgs.length > 0 && (
        <div style={{ marginTop: 24, background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 8px 40px rgba(0,0,0,0.08)' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: imgs.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 0,
          }}>
            {imgs.slice(0, 10).map((img, i) => (
              <div key={i}>
                <img src={img} alt={`${product.name} ${i + 1}`} className="no-save-img" draggable={false} onContextMenu={(e) => e.preventDefault()}
                     style={{ width: '100%', height: 'auto', display: 'block' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews / Avis */}
      <div id="customer-reviews" style={{ marginTop: 24, background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 8px 40px rgba(0,0,0,0.08)', scrollMarginTop: 90 }}>
        <h3 style={{ fontSize: 20, fontWeight: 900, textAlign: 'center', marginBottom: 20, color: '#1d1d1f' }}>⭐ آراء العملاء</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {reviews.map((review, i) => (
            <div key={i} style={{
              display: 'flex', gap: 14, padding: 16, borderRadius: 14,
              background: '#f8f9fa', border: '1px solid #f0f0f0',
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%', background: c,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontWeight: 900, fontSize: 18, flexShrink: 0,
              }}>
                {review.name[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div>
                    <span style={{ fontWeight: 800, fontSize: 15, color: '#1d1d1f' }}>{review.name}</span>
                    {review.city && <span style={{ fontSize: 12, color: '#8e8e93', marginLeft: 8 }}>📍 {review.city}</span>}
                  </div>
                  <span style={{ fontSize: 12, color: '#8e8e93' }}>{review.date}</span>
                </div>
                <div style={{ color: '#f59e0b', fontSize: 14, marginBottom: 4 }}>
                  {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                </div>
                <p style={{ fontSize: 14, color: '#444', lineHeight: 1.6, margin: 0 }}>{review.text}</p>
                {review.image && (
                  <div
                    onContextMenu={(e) => e.preventDefault()}
                    style={{
                      position: 'relative', marginTop: 10, width: '100%', maxWidth: 120,
                      aspectRatio: '3 / 4', background: '#fff', border: '1px solid #eee', borderRadius: 12,
                      overflow: 'hidden', WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none',
                    }}
                  >
                    <img src={review.image} alt={`صورة من العميل ${review.name}`} loading="lazy" decoding="async" draggable={false}
                         onContextMenu={(e) => e.preventDefault()}
                         style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none', WebkitUserDrag: 'none' }} />
                    {/* Calque transparent : sur mobile, l'appui long tombe sur ce calque
                        et non sur l'image, donc pas de menu « Enregistrer l'image ». */}
                    <span aria-hidden="true" onContextMenu={(e) => e.preventDefault()}
                          style={{ position: 'absolute', inset: 0, display: 'block', background: 'transparent', WebkitTouchCallout: 'none' }} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky bottom button — visible dès le premier écran sur mobile,
          puis après scroll sur desktop. Soumet si le formulaire est complet,
          sinon fait défiler jusqu'au formulaire. */}
      {(scrolled || isMobile) && <div aria-hidden="true" style={{ height: 84 }} />}
      {(scrolled || isMobile) && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '10px 16px', paddingBottom: 'calc(10px + env(safe-area-inset-bottom))', background: '#fff', borderTop: `1px solid ${hexToRgba(c, 0.15)}`, zIndex: 100, boxShadow: '0 -4px 20px rgba(0,0,0,0.08)' }}>
          {isFomoProduct && displayStock > 0 && (
            <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 900, color: '#be123c', marginBottom: 6 }}>
              بقي {displayStock} فقط · {product.slug === CADRE_SLUG && cadreQty >= CADRE_OFFER_QTY ? cadreTotalPrice.toLocaleString('fr-FR') : finalPrice.toLocaleString('fr-FR')} د.ج
            </div>
          )}
          {isWhatsAppProduct ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {error && (
                <div role="alert" style={{ background: '#fff1f2', color: '#b91c1c', border: '1px solid #fecdd3', borderRadius: 10, padding: '9px 12px', fontSize: 13, fontWeight: 800, lineHeight: 1.5, textAlign: 'center' }}>
                  {error}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => {
                  const allFilled = customer && phone && wilayaId && communeId;
                  if (allFilled) { submitOrder(); }
                  else {
                    setError(isCadre ? WHATSAPP_HINT : 'يرجى ملء جميع الحقول المطلوبة');
                    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                        style={{ flex: 1, padding: isCadre ? '10px 8px' : '14px 10px', background: '#55C6C0', color: '#fff', fontSize: 16, fontWeight: 900, lineHeight: isCadre ? 1.25 : 1.3, borderRadius: 12, border: 'none', cursor: 'pointer' }}
                        className="order-btn">
                  {orderNowLabel}
                </button>
                <button onClick={() => {
                  const allFilled = customer && phone && wilayaId && communeId;
                  if (allFilled) { submitWhatsAppOrder(); }
                  else {
                    setError(WHATSAPP_HINT);
                    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                        style={{ flex: 1, padding: '14px 16px', background: '#25D366', color: '#fff', fontSize: 16, fontWeight: 900, borderRadius: 12, border: 'none', cursor: 'pointer' }}
                        className="order-btn">
                  {isCadreWhatsApp ? whatsAppLabel : (isWordBox ? '📱 واتساب - خصم 200 د.ج' : '📱 واتساب - توصيل مجاني')}
                </button>
              </div>
            </div>
          ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flexShrink: 0, lineHeight: 1.15, textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#6e6e73' }}>المجموع</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: c, whiteSpace: 'nowrap' }}>
                {total.toLocaleString('fr-FR')} <span style={{ fontSize: 11 }}>د.ج</span>
              </div>
            </div>
            <button onClick={() => {
              const allFilled = customer && phone && wilayaId && communeId;
              if (allFilled) { submitOrder(); }
              else { formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            }}
                    style={{ flex: 1, padding: '15px 20px', background: '#55C6C0', color: '#fff', fontSize: 18, fontWeight: 900, borderRadius: 14, border: 'none', cursor: 'pointer', transition: 'transform .15s, opacity .15s' }}
                    className="order-btn">
              {orderNowLabel}
            </button>
          </div>
          )}
        </div>
      )}


      {/* Celebration overlay */}
      {celebration && <CelebrationOverlay data={celebration} onClose={() => setCelebration(null)} />}
    </div>
  );
}

function CelebrationOverlay({ data, onClose }) {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const isPack = !!data.title;
  const savingAmt = isPack ? data.savings : (data.price - data.tierPrice) * (data.qty || 1);

  useEffect(() => {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtxRef.current;
    ctx.resume().then(() => {
      const now = ctx.currentTime;
      const fanfare = [
        { notes: [261.63, 329.63, 392.00], time: 0, dur: 0.5 },
        { notes: [329.63, 415.30, 493.88], time: 0.3, dur: 0.5 },
        { notes: [392.00, 493.88, 587.33], time: 0.6, dur: 0.5 },
        { notes: [523.25, 659.25, 783.99], time: 0.9, dur: 0.8 },
        { notes: [659.25, 830.61, 987.77], time: 1.2, dur: 0.8 },
        { notes: [783.99, 987.77, 1174.66], time: 1.5, dur: 1.0 },
      ];
      fanfare.forEach(({ notes, time, dur }) => {
        notes.forEach(freq => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.15, now + time);
          gain.gain.linearRampToValueAtTime(0.25, now + time + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + time + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + time);
          osc.stop(now + time + dur);
        });
      });
      [1318.5, 1568.0, 1760.0, 1975.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, now + 1.0 + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0 + i * 0.12 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + 1.0 + i * 0.12);
        osc.stop(now + 1.0 + i * 0.12 + 0.4);
      });
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(65.41, now);
      bass.frequency.exponentialRampToValueAtTime(32.70, now + 0.5);
      bassGain.gain.setValueAtTime(0.4, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      bass.connect(bassGain);
      bassGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.6);
    }).catch(() => {});
  }, []);

  // Canvas confetti
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    canvas.width = parent.offsetWidth;
    canvas.height = parent.offsetHeight;

    const colors = ['#17131A','#A0C4E8','#B4E0D3','#D7E06D','#F178AD','#CF97C4','#FFCF63'];
    let pieces = [];

    for (let i = 0; i < 100; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -10 - Math.random() * 60,
        w: 4 + Math.random() * 8,
        h: 4 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 5,
        vy: 2 + Math.random() * 4,
        rot: Math.random() * 360,
        rotV: (Math.random() - 0.5) * 10,
        gravity: 0.06 + Math.random() * 0.04,
        opacity: 1,
      });
    }

    const ctx2d = canvas.getContext('2d');
    let animId;

    function draw() {
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      pieces = pieces.filter(p => {
        p.x += p.vx;
        p.vy += p.gravity;
        p.y += p.vy;
        p.rot += p.rotV;
        p.opacity -= 0.004;
        ctx2d.save();
        ctx2d.translate(p.x, p.y);
        ctx2d.rotate((p.rot * Math.PI) / 180);
        ctx2d.globalAlpha = Math.max(0, p.opacity);
        ctx2d.fillStyle = p.color;
        ctx2d.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx2d.restore();
        return p.opacity > 0 && p.y < canvas.height + 20;
      });
      if (pieces.length > 0) animId = requestAnimationFrame(draw);
    }
    draw();
    return () => { if (animId) cancelAnimationFrame(animId); };
  }, []);

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      cursor: 'pointer',
    }}>
      <style>{`
        @keyframes wowBadgePop {
          0% { transform: scale(0) rotate(-10deg); opacity: 0; }
          60% { transform: scale(1.18) rotate(3deg); opacity: 1; }
          80% { transform: scale(0.95) rotate(-2deg); }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes wowFloatUp {
          0% { opacity: 0; transform: translateY(30px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes wowShimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes wowSpark {
          0% { transform: translate(0,0) scale(1); opacity: 1; }
          100% { transform: translate(var(--dx),var(--dy)) scale(0); opacity: 0; }
        }
      `}</style>

      <canvas ref={canvasRef} style={{
        position: 'absolute', inset: 0, width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: 1,
      }} />

      {/* Sparks */}
      {[...Array(30)].map((_, i) => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * 120;
        const size = 3 + Math.random() * 6;
        const colors = ['#17131A','#A0C4E8','#B4E0D3','#D7E06D','#F178AD','#CF97C4','#FFCF63'];
        return (
          <div key={i} style={{
            position: 'absolute', left: '50%', top: '50%',
            width: size, height: size,
            borderRadius: '50%',
            background: colors[i % colors.length],
            animation: `wowSpark ${0.6 + Math.random() * 0.6}s ease-out forwards`,
            animationDelay: `${0.1 + Math.random() * 0.3}s`,
            opacity: 0,
            zIndex: 2,
            '--dx': `${Math.cos(angle) * dist}px`,
            '--dy': `${Math.sin(angle) * dist}px`,
            pointerEvents: 'none',
          }} />
        );
      })}

      <div onClick={e => e.stopPropagation()} style={{
        position: 'relative', zIndex: 3, textAlign: 'center',
        animation: 'wowBadgePop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
      }}>
        {/* Badge */}
        <div style={{
          display: 'inline-block',
          background: 'linear-gradient(135deg, #ff6b35, #f50)',
          color: '#fff',
          borderRadius: 100,
          padding: '20px 40px',
          boxShadow: '0 8px 40px rgba(255,85,0,0.5)',
          marginBottom: 16,
        }}>
          <div style={{
            fontSize: 24, fontWeight: 900, lineHeight: 1.2,
            background: 'linear-gradient(90deg, #ffd700, #fff, #ffd700)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            animation: 'wowShimmer 1.5s linear infinite',
          }}>
            {isPack ? data.title : '🎉 تم فتح العرض!'}
          </div>
          {!isPack && (
            <div style={{ fontSize: 16, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
              {data.tierQty}+ بكمية
            </div>
          )}
          {isPack && data.subtitle && (
            <div style={{ fontSize: 15, fontWeight: 600, opacity: 0.8, marginTop: 4 }}>
              {data.subtitle}
            </div>
          )}
        </div>

        {/* Price info */}
        <div style={{ animation: 'wowFloatUp 0.5s ease-out 0.3s both' }}>
          <div style={{ color: '#ffd700', fontSize: 36, fontWeight: 900, marginBottom: 4 }}>
            {data.tierPrice.toLocaleString('fr-FR')} <span style={{ fontSize: 18 }}>د.ج</span>
            <span style={{ fontSize: 18, color: '#aaa', textDecoration: 'line-through', marginLeft: 10, fontWeight: 600 }}>
              {data.price.toLocaleString('fr-FR')} د.ج
            </span>
          </div>
          <div style={{ color: '#86efac', fontSize: 18, fontWeight: 700 }}>
            وفر {savingAmt.toLocaleString('fr-FR')} د.ج
          </div>
          <div style={{ marginTop: 16 }}>
            <span style={{
              display: 'inline-block',
              background: 'rgba(255,255,255,0.15)',
              color: '#fff',
              padding: '8px 24px',
              borderRadius: 999,
              fontSize: 14,
              fontWeight: 700,
              backdropFilter: 'blur(4px)',
              border: '1px solid rgba(255,255,255,0.2)',
            }}>
              ✅ تم تخفيض السعر
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
