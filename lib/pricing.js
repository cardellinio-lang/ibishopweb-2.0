// Offre spéciale « Cadre dessin enfant A4 ».
// Source unique de vérité pour éviter les écarts entre la page produit,
// la galerie d'accueil et l'enregistrement des commandes.
export const CADRE_SLUG = 'cadre-dessin-enfant-a4';

// Une seule façade proposée : le plexiglas (بلاستيك شفاف), la plus sûre pour
// les dessins d'enfants. Les anciennes options ne sont plus commercialisées.
export const CADRE_PLEXI_LABEL = 'بلكسي (بلاستيك شفاف)';

export const CADRE_BASE_PRICE = 2500;  // 1 cadre
export const CADRE_OFFER_QTY = 2;

// Tarifs dégressifs (total).
export const CADRE_PRICE_2 = 4400; // 2 اطارات
export const CADRE_PRICE_3 = 6000; // 3 اطارات
export const CADRE_PRICE_4 = 7000; // 4 اطارات

// Compat (offre mise en avant = pack de 2)
export const CADRE_OFFER_PRICE = 2200; // par article dès 2 (référence pack 2)
export const CADRE_OFFER_TOTAL = CADRE_PRICE_2; // 4400
export const CADRE_SAVE_TOTAL = (CADRE_BASE_PRICE * 2) - CADRE_PRICE_2; // 600

export function cadreTotalForQty(qty = 0) {
  const n = Math.max(0, Number(qty) || 0);
  if (n <= 0) return 0;
  if (n === 1) return CADRE_BASE_PRICE;
  if (n === 2) return CADRE_PRICE_2;
  if (n === 3) return CADRE_PRICE_3;
  if (n === 4) return CADRE_PRICE_4;
  // 5+ : tarif du pack 4 (1750 دج/ cadre)
  return n * 1750;
}

export function cadrePriceForQty(qty = 0) {
  const n = Math.max(0, Number(qty) || 0);
  if (n <= 0) return CADRE_BASE_PRICE;
  return Math.round(cadreTotalForQty(n) / n);
}
