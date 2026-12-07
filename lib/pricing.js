// Offre spéciale « Cadre dessin enfant A4 ».
// Source unique de vérité pour éviter les écarts entre la page produit,
// la galerie d'accueil et l'enregistrement des commandes.
export const CADRE_SLUG = 'cadre-dessin-enfant-a4';

// Une seule façade proposée : le plexiglas (بلاستيك شفاف), la plus sûre pour
// les dessins d'enfants. Les anciennes options ne sont plus commercialisées.
export const CADRE_PLEXI_LABEL = 'بلكسي (بلاستيك شفاف)';

export const CADRE_BASE_PRICE = 2500;  // plexi, 1 article
export const CADRE_OFFER_PRICE = 2250; // plexi, par article dès 2 (toutes couleurs)
export const CADRE_OFFER_QTY = 2;

// Libellé public : 1 اطار بـ 2500 / 2 اطارات بـ 4500 / اشتري 2 و اربح 500 د.ج.
export const CADRE_OFFER_TOTAL = CADRE_OFFER_PRICE * CADRE_OFFER_QTY; // 4500
export const CADRE_SAVE_TOTAL = (CADRE_BASE_PRICE * CADRE_OFFER_QTY) - CADRE_OFFER_TOTAL; // 500

export function cadrePriceForQty(qty = 0) {
  return Number(qty) >= CADRE_OFFER_QTY ? CADRE_OFFER_PRICE : CADRE_BASE_PRICE;
}

export function cadreTotalForQty(qty = 0) {
  const n = Math.max(0, Number(qty) || 0);
  return cadrePriceForQty(n) * n;
}
