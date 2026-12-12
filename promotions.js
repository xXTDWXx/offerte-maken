(function () {
  'use strict';
  const CAMPAIGN_END = Date.parse('2027-01-01T00:00:00+01:00');
  const french = () => window.SunspaI18n?.isFrench?.() === true;
  const normalize = value => String(value || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  function getOffer(product, now = Date.now()) {
    if (!product || product.showroomOffer || product.hidden || product.visible === false) return null;
    if (product.sale_campaign === 'zorgeloos-2026' && now >= CAMPAIGN_END) return null;
    const originalPrice = product.price;
    const actionPrice = product.sale_price;
    if (!(actionPrice > 0 && actionPrice < originalPrice)) return null;
    return {
      originalPrice,
      actionPrice,
      stockOnly: product.sale_stock_only === true,
      preconfirmedStock: product.sale_stock_check === 'manual' || product.sale_stock_check === 'tr400-30mm',
      kind: product.sale_kind || 'sale',
      endsAt: product.sale_campaign === 'zorgeloos-2026' ? CAMPAIGN_END : null,
      discount: Math.round((originalPrice - actionPrice) * 100) / 100
    };
  }

  function stockEligibility(product, { stockData, selectExact = false, inner, cabinet } = {}) {
    const offer = getOffer(product);
    if (!offer) return false;
    if (!offer.stockOnly) return true;
    // Already verified for this campaign. No per-quote confirmation is required.
    if (offer.preconfirmedStock) return true;
    const stock = window.SunspaStockStatus;
    if (!stock?.isFresh?.(stockData)) return null;

    if (product.sale_stock_code) {
      const items = stockData.saunas?.items;
      if (!Array.isArray(items)) return null;
      const matching = items.filter(item => normalize(item.code) === normalize(product.sale_stock_code));
      return matching.length === 1 ? Number(matching[0].currentTotal) > 0 : null;
    }

    const model = stock.findModel(product, stockData);
    if (!Array.isArray(model?.cabinets)) return null;
    if (!selectExact) return model.cabinets.some(item => Number(item.currentTotal) > 0 &&
      Array.isArray(item.innerColors) && item.innerColors.some(color => Number(color.count) > 0));

    if (!normalize(inner) || !normalize(cabinet)) return null;
    const exterior = model.cabinets.find(item => normalize(item.color || item.key) === normalize(cabinet));
    return Number(exterior?.currentTotal) > 0 && Array.isArray(exterior.innerColors) &&
      exterior.innerColors.some(color => normalize(color.color) === normalize(inner) && Number(color.count) > 0);
  }

  function getAction(product, options) {
    const offer = getOffer(product);
    return offer && (!offer.stockOnly || stockEligibility(product, options) === true) ? offer : null;
  }

  function getCatalogAction(product, stockData) {
    return getAction(product, { stockData });
  }

  function price(product, stockData) {
    return Number(product?.showroomOffer?.total ?? getCatalogAction(product, stockData)?.actionPrice ?? product?.price ?? 0);
  }

  function label(product) {
    const kind = getOffer(product)?.kind;
    if (kind === 'vat') return french() ? 'Avantage TVA de 21 %' : '21% btw-voordeel';
    if (kind === 'half') return french() ? 'Réduction de 50 %' : '50% korting';
    return french() ? 'Prix promo' : 'Actieprijs';
  }

  function conditions(product) {
    const offer = getOffer(product);
    if (!offer?.stockOnly) return '';
    const base = product.sale_stock_check === 'tr400-30mm'
      ? (french() ? 'Uniquement sur le modèle TR400 (30 mm) en stock.' : 'Alleen geldig op het TR400-voorraadmodel (30 mm).')
      : (french() ? 'Uniquement sur les modèles en stock.' : 'Alleen geldig op voorraadmodellen.');
    if (!offer.endsAt) return base;
    return base + (french() ? ' Jusqu’au 31 décembre 2026 inclus.' : ' T/m 31 december 2026.');
  }

  const paths = {
    vat: '<path d="M3 11V4a1 1 0 0 1 1-1h7l9.1 9.1a2 2 0 0 1 0 2.8l-5.3 5.3a2 2 0 0 1-2.8 0Z"/><path d="m9 15 6-6"/><path d="M8.8 9h.01m6.4 6.4h.01"/>',
    half: '<circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 19 19 5"/>',
    sale: '<path d="M3 11V4a1 1 0 0 1 1-1h7l9.1 9.1a2 2 0 0 1 0 2.8l-5.3 5.3a2 2 0 0 1-2.8 0Z"/><circle cx="7" cy="7" r="1"/><path d="m10 14 2 2 4-4"/>',
    showroom: '<path d="M4 10v10h16V10M2 9l2-5h16l2 5M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6"/>'
  };

  function renderBadge(node, product, action) {
    if (!node) return;
    const showroom = product?.showroomOffer;
    const kind = showroom ? (!showroom.sold ? 'showroom' : '') : action?.kind;
    node.hidden = !kind;
    if (!kind) {
      node.removeAttribute('data-promo-kind');
      node.removeAttribute('aria-label');
      node.removeAttribute('title');
      node.innerHTML = '';
      return;
    }
    const description = showroom ? (french() ? 'Offre sur un modèle d’exposition' : 'Showroomactie') :
      [label(product), conditions(product)].filter(Boolean).join(' · ');
    node.dataset.promoKind = kind;
    node.setAttribute('aria-label', description);
    node.title = description;
    node.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' + paths[kind] + '</svg>';
  }

  window.SunspaPromotions = { getOffer, getAction, getCatalogAction, stockEligibility, price, label, conditions, renderBadge };
})();
