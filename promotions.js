// Published prices on the Dutch product pages, checked on 3 December 2026.
(function () {
  'use strict';
  function getAction(product) {
    if (!product || product.showroomOffer || product.hidden) return null;
    const originalPrice = product.price;
    const actionPrice = product.sale_price;
    if (!(actionPrice > 0 && actionPrice < originalPrice)) return null;
    return {
      originalPrice,
      actionPrice,
      stockOnly: product.sale_stock_only === true,
      discount: Math.round((originalPrice - actionPrice) * 100) / 100
    };
  }

  function price(product) {
    return Number(product?.showroomOffer?.total ?? getAction(product)?.actionPrice ?? product?.price ?? 0);
  }

  function label() {
    return window.SunspaI18n?.isFrench?.()
      ? 'Prix promo'
      : 'Actieprijs';
  }

  function conditions(product) {
    if (!getAction(product)?.stockOnly) return '';
    return window.SunspaI18n?.isFrench?.()
      ? 'Uniquement sur les modèles en stock.'
      : 'Alleen geldig op voorraadmodellen.';
  }

  window.SunspaPromotions = { getAction, price, label, conditions };
})();
