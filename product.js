const PRODUCTS_URL = new URL('products.json?v=prijsweergave-20270102', document.baseURI).toString();
const OVERKAPPING_URL = new URL('overkapping.json?v=20261018', document.baseURI).toString();
const ELECTRICAL_SCHEMA_URL = new URL('stroom.html', document.baseURI).toString();

/*
  Zet hier het pad naar jullie logo.
  Voorbeeld:
  const COMPANY_LOGO_URL = 'logo.png';
*/
const COMPANY_LOGO_URL = 'logo.svg';
const COMPANY_NAME = 'Sunspa Benelux';
const COMPANY_EMAIL = 'sunspabrugge@gmail.com';
const COMPANY_PHONE = '0483399967';
const COMPANY_WEBSITE = 'www.sunspabenelux.be';

const errorBox = document.getElementById('errorBox');
const errorText = document.getElementById('errorText');
const productPage = document.getElementById('productPage');

const productImg = document.getElementById('productImg');
const productImageThumbs = document.getElementById('productImageThumbs');
const productTitle = document.getElementById('productTitle');
const productPrice = document.getElementById('productPrice');
const productType = document.getElementById('productType');
const productSpecs = document.getElementById('productSpecs');
const productPrint = document.getElementById('productPrint');
const offerPreview = document.getElementById('offerPreview');
const offerPrint = document.getElementById('offerPrint');
const sixPercentPrint = document.getElementById('sixPercentPrint');
const backToOverview = document.getElementById('backToOverview');

const customerName = document.getElementById('customerName');
const customerStreet = document.getElementById('customerStreet');
const customerCity = document.getElementById('customerCity');
const customerPhone = document.getElementById('customerPhone');

let currentProduct = null;
let productPromoStock = null;
let selectedVariant = null;
let currentOverkappingScreenOptions = [];
let optionHandlersWired = false;
let customerHandlersWired = false;
let productLayoutResizeWired = false;
let productImageCarouselWired = false;
let spaColorSwatchesWired = false;
let productImages = [];
let activeProductImageIndex = 0;

const OVERKAPPING_HIDDEN_SPEC_LABELS = new Set(['levering', 'levertermijn']);
const OVERKAPPING_HIGH_INSTALL_DIMENSIONS = new Set(['3x6', '3.6x5.3', '3.6x7.2', '4x6']);
const SPA_CRANE_DELIVERY_LIMIT_CM = 236;
const SPA_PASSAGE_WIDTH_MARGIN_CM = 5;
const SPA_PASSAGE_HEIGHT_MARGIN_CM = 20;
const SPA_MIN_PASSAGE_WIDTH_CM = 88;

function $(id) {
  return document.getElementById(id);
}

function getSpecValue(product, label) {
  const specs = product?.specs;

  if (!specs) return '';

  if (Array.isArray(specs)) {
    const found = specs.find(s => String(s?.label || '').toLowerCase() === String(label || '').toLowerCase());
    return found?.value || '';
  }

  if (typeof specs === 'object') {
    const key = Object.keys(specs).find(k => String(k || '').toLowerCase() === String(label || '').toLowerCase());
    return key ? specs[key] : '';
  }

  return '';
}

function getMerk(product) {
  return String(
    product?.merk ||
    product?.brand ||
    getSpecValue(product, 'Merk') ||
    ''
  ).trim();
}

function isBullfrogProduct(product) {
  return getMerk(product).toLowerCase() === 'bullfrog';
}

function toggleBullfrogUi(product) {
  document.querySelectorAll('.options, .totals').forEach(el => {
    el.style.display = '';
  });
}

function euro(n) {
  const x = Number(n || 0);
  try {
    return new Intl.NumberFormat('nl-BE', {
      style: 'currency',
      currency: 'EUR'
    }).format(x);
  } catch {
    return '€' + x.toFixed(2);
  }
}

function roundCurrency(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

function syncProductConfiguratorHeight() {
  const options = document.querySelector('.product-configurator .options');
  const showcase = document.querySelector('.product-showcase');
  if (!options || !showcase) return;

  if (window.matchMedia('(max-width: 640px)').matches) {
    options.style.removeProperty('--product-options-height');
    return;
  }

  const showcaseHeight = Math.round(showcase.getBoundingClientRect().height);
  if (showcaseHeight > 0) {
    options.style.setProperty('--product-options-height', `${showcaseHeight}px`);
  }
}

function scheduleProductConfiguratorHeightSync() {
  window.requestAnimationFrame(syncProductConfiguratorHeight);
}

function wireProductLayoutResize() {
  if (productLayoutResizeWired) return;
  productLayoutResizeWired = true;
  window.addEventListener('resize', scheduleProductConfiguratorHeightSync);
}

function getProductAction(product, basePrice = Number(product?.price || 0)) {
  if (!product || product.showroomOffer?.pickupOnly || product.showroomOffer?.fixedPackage || product.showroomOffer?.configurableHeater || Number(product.price) !== Number(basePrice)) return null;
  return window.SunspaPromotions?.getAction(product, {
    stockData: productPromoStock,
    selectExact: hasSpaColorOptions(product.type),
    inner: $('spaInnerColor')?.value,
    cabinet: $('spaCabinetColor')?.value
  }) || null;
}

function productActionLabel(product) {
  return window.SunspaPromotions?.label(product) || 'Actieprijs';
}

function syncPromotionStockControl(product, basePrice) {
  const box = $('promoStockControl');
  const offer = window.SunspaPromotions?.getOffer(product);
  const action = getProductAction(product, basePrice);
  window.SunspaPromotions?.renderBadge(document.querySelector('.product-image-frame [data-promo-badge]'), product, action);
  if (!box) return;
  box.hidden = !offer?.stockOnly || Boolean(action);
  const text = $('promoStockText');
  const isFr = window.SunspaI18n?.isFrench?.() === true;
  if (text) text.textContent = box.hidden ? '' : [
    productActionLabel(product),
    productActionConditions(product),
    isFr ? 'Le devis affiche le tarif normal si cette version n’est pas indiquée en stock.'
      : 'De offerte toont de gewone prijs als deze uitvoering niet op voorraad staat.'
  ].join(' ');
}

function productActionConditions(product) {
  return window.SunspaPromotions?.conditions(product) || '';
}

function discountLabel() {
  return window.SunspaI18n?.isFrench?.() ? 'Réduction' : 'korting';
}

function showroomPricing(product = currentProduct) {
  const heaterPrice = product === currentProduct && product?.showroomOffer?.configurableHeater
    ? getSelectedSaunaHeater(product)?.price : undefined;
  return window.SunspaShowroomModels?.getPricing(product, heaterPrice) || null;
}

function enforceShowroomPackage() {
  const offer = currentProduct?.showroomOffer;
  if (!offer || offer.fixedPackage || offer.pickupOnly || offer.configurableHeater) return;
  ['optInstall', 'optCoverTrap', 'optCoverlift', 'optSpaBalancer'].forEach(id => {
    const input = $(id);
    if (!input) return;
    input.checked = true;
    input.disabled = true;
    input.closest('label')?.classList.add('opt-disabled');
  });
  // Spa Balancer replaces the alternative maintenance package.
  if ($('optMaint')) {
    $('optMaint').checked = false;
    $('optMaint').disabled = true;
  }
  $('optMaintRow')?.classList.add('opt-disabled');
  [['spaInnerColor', offer.innerColor], ['spaCabinetColor', offer.cabinetColor]].forEach(([id, color]) => {
    const select = $(id);
    if (!select) return;
    select.innerHTML = `<option value="${escapeHtml(color)}">${escapeHtml(color)}</option>`;
    select.disabled = true;
  });
}

function displayPrice(product) {
  const showroom = showroomPricing(product);
  if (showroom && product.showroomOffer.pickupOnly) {
    return `${euro(showroom.total)} · ${window.SunspaShowroomModels.getPickupLabel(product)}`;
  }
  if (showroom && product.showroomOffer.fixedPackage) {
    return `Showroommodel: ${euro(showroom.total)} · ${discountLabel()} ${euro(showroom.discount)}`;
  }
  if (showroom) return `Showroommodel: ${euro(showroom.total)} (van ${euro(showroom.originalTotal)}, korting ${euro(showroom.discount)})`;

  const action = getProductAction(product);

  if (!action) {
    return product?.price_display || euro(product?.price || 0);
  }

  const fromLabel = window.SunspaI18n?.isFrench?.() ? 'au lieu de' : 'van';
  return `${productActionLabel(product)}: ${euro(action.actionPrice)} (${fromLabel} ${euro(action.originalPrice)}, ${discountLabel()} ${euro(action.discount)}) ${productActionConditions(product)}`;
}

function productPriceHtml(product, price = Number(product?.price || 0)) {
  const showroom = showroomPricing(product);
  if (showroom) {
    if (product.showroomOffer.pickupOnly) return escapeHtml(euro(showroom.total));
    return `<span class="price-action-label">Showroommodel · pakketprijs</span>
      ${product.showroomOffer.fixedPackage ? '' : `<span class="price-old">${escapeHtml(euro(showroom.originalTotal))}</span>`}
      <span class="price-current">${escapeHtml(euro(showroom.total))}</span>
      <span class="price-action-note">${escapeHtml(discountLabel())} ${escapeHtml(euro(showroom.discount))}</span>`;
  }

  const action = getProductAction(product, price);

  if (!action) {
    // Comparison prices are visual only; all quotes use the actual product price.
    if (Number(product?.compare_at_price) > price && price > 0 && Number(product.price) === price) {
      return `<del class="price-old">${escapeHtml(euro(product.compare_at_price))}</del>
        <span class="price-current">${escapeHtml(euro(price))}</span>`;
    }
    return escapeHtml(product?.price_display || euro(price || 0));
  }

  return `
    <span class="price-action-label">${escapeHtml(productActionLabel(product))}</span>
    <span class="price-old">${escapeHtml(euro(action.originalPrice))}</span>
    <span class="price-current">${escapeHtml(euro(action.actionPrice))}</span>
    <span class="price-action-note">${escapeHtml(discountLabel())} ${escapeHtml(euro(action.discount))}</span>
    <span class="price-action-note">${escapeHtml(productActionConditions(product))}</span>
  `;
}

function isProductVisible(product) {
  return product?.hidden !== true && product?.visible !== false;
}

const OVERKAPPING_SCREEN_OPTIONS = [
  { id: 'lamellenwand-100', label: '100 cm', price: 495 },
  { id: 'lamellenwand-120', label: '120 cm', price: 545 },
  { id: 'lamellenwand-133', label: '133 cm', price: 595 }
];

const OVERKAPPING_WPC_OPTIONS = [
  { id: 'wpc-3m', sizeKey: '3', label: '3 m', offerLabel: 'WPC Wand 3 m', price: 945 },
  { id: 'wpc-36m', sizeKey: '3.6', label: '3.6 m', offerLabel: 'WPC Wand 3.6 m', price: 1045 },
  { id: 'wpc-4m', sizeKey: '4', label: '4 m', offerLabel: 'WPC Wand 4 m', price: 1145 },
  { id: 'wpc-53m', sizeKey: '5.3', label: '5.3 m', offerLabel: 'WPC Wand 5.3 m', price: 1245 }
];

const OVERKAPPING_MANUAL_SCREEN_OPTIONS = [
  { id: 'manual-screen-265m', sizeKey: '2.65', label: '2,65 m', offerLabel: 'Screen Antraciet 2,65 m', price: 595 },
  { id: 'manual-screen-3m', sizeKey: '3', label: '3 m', offerLabel: 'Screen Antraciet 3 m', price: 645 },
  { id: 'manual-screen-36m', sizeKey: '3.6', label: '3,6 m', offerLabel: 'Screen Antraciet 3,6 m', price: 695 },
  { id: 'manual-screen-4m', sizeKey: '4', label: '4 m', offerLabel: 'Screen Antraciet 4 m', price: 745 }
];

const OVERKAPPING_ACCESSORY_IMAGES = [
  {
    label: 'Lamellenwand',
    image: 'images/overkappingen/alusense-27796-horizontale-lamellenwand.png'
  },
  {
    label: 'WPC Wand',
    image: 'images/overkappingen/alusense-27843-afscheidingswand-wpc.png'
  },
  {
    label: 'Screen Antraciet',
    image: 'images/overkappingen/alusense-27825-screen-antraciet.png'
  }
];

function getProductVariants(product) {
  if (!Array.isArray(product?.variants)) return [];
  return product.variants.filter(variant => Number.isFinite(Number(variant?.price)));
}

function getVariantLabel(product) {
  return product?.variant_label || 'Afmeting';
}

function getVariantKey(variant, index = 0) {
  return String(variant?.id || `${variant?.label || 'variant'}-${index}`);
}

function getCurrentProductBasePriceValue() {
  if (isQuantityVariantProduct(currentProduct)) {
    return getOverkappingScreenTotal();
  }

  return Number(selectedVariant?.price ?? currentProduct?.price ?? 0);
}

function getCurrentProductPriceValue() {
  const basePrice = getCurrentProductBasePriceValue();
  return getProductAction(currentProduct, basePrice)?.actionPrice ?? basePrice;
}

function getCurrentProductPriceText() {
  if (isQuantityVariantProduct(currentProduct)) {
    const total = getOverkappingScreenTotal();
    return total > 0 ? euro(total) : displayPrice(currentProduct);
  }

  const basePrice = getCurrentProductBasePriceValue();
  return getProductAction(currentProduct, basePrice)?.actionPrice
    ? displayPrice(currentProduct)
    : (selectedVariant ? euro(selectedVariant.price) : displayPrice(currentProduct));
}

function getCurrentProductPriceHtml() {
  if (isQuantityVariantProduct(currentProduct)) {
    const total = getOverkappingScreenTotal();
    return escapeHtml(total > 0 ? euro(total) : displayPrice(currentProduct));
  }

  const basePrice = getCurrentProductBasePriceValue();
  const pricedProduct = selectedVariant ? { ...currentProduct, price_display: euro(basePrice) } : currentProduct;
  return productPriceHtml(pricedProduct, basePrice);
}

function syncProductPriceDisplay() {
  if (productPrice) {
    productPrice.innerHTML = `<span class="price-prefix">Prijs:</span> ${getCurrentProductPriceHtml()}`;
  }
  syncPromotionStockControl(currentProduct, getCurrentProductBasePriceValue());
}

function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getSpaColorSwatchBackground(value) {
  const key = String(value || '').trim().toLowerCase();
  const backgrounds = {
    solitude: 'linear-gradient(135deg, #d7d9d8, #f3f1ec)',
    snow: '#fafafa',
    mist: 'linear-gradient(135deg, #b8bdc1, #e2e5e7)',
    'coastal grey': 'linear-gradient(135deg, #858986, #b3b5ae)',
    'silver marble': 'linear-gradient(135deg, #d8dee7 0%, #f8fafc 48%, #aeb8c6 100%)',
    'black marble': 'linear-gradient(135deg, #05070a 0%, #263241 52%, #05070a 100%)',
    'pure white': 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)',
    graphite: 'linear-gradient(135deg, #1f2933 0%, #4b5563 100%)',
    grey: 'linear-gradient(135deg, #9ca3af 0%, #d1d5db 100%)',
    chocolate: 'linear-gradient(135deg, #3b2416 0%, #6f4e37 100%)',
    taupe: 'linear-gradient(135deg, #8b7c70 0%, #c2b5a8 100%)',
    black: 'linear-gradient(135deg, #020617 0%, #1f2937 100%)',
    'palm black': 'linear-gradient(135deg, #111827 0%, #374151 100%)',
    'ancient grey': 'linear-gradient(135deg, #6b7280 0%, #d1d5db 100%)',
    ebony: 'linear-gradient(135deg, #1c1b18 0%, #3a342c 48%, #78644e 52%, #2a2823 100%)',
    timber: 'linear-gradient(135deg, #6f675b 0%, #a99d8c 48%, #d3c8b8 52%, #807464 100%)',
    cedar: 'linear-gradient(135deg, #7a3f1f 0%, #b66d35 34%, #d39a54 50%, #8f4a25 68%, #5f2f18 100%)',
    'red cedar': 'linear-gradient(135deg, #7a3f1f 0%, #b66d35 34%, #d39a54 50%, #8f4a25 68%, #5f2f18 100%)'
  };

  return backgrounds[key] || 'linear-gradient(135deg, #e5e7eb 0%, #f8fafc 100%)';
}

function updateSpaColorSwatches() {
  [
    ['spaInnerColor', 'spaInnerColorSwatch'],
    ['spaCabinetColor', 'spaCabinetColorSwatch']
  ].forEach(([selectId, swatchId]) => {
    const select = $(selectId);
    const swatch = $(swatchId);
    if (!select || !swatch) return;
    swatch.style.background = getSpaColorSwatchBackground(select.value);
    swatch.title = select.value || '';
  });
}

function wireSpaColorSwatches() {
  if (spaColorSwatchesWired) return;
  spaColorSwatchesWired = true;

  ['spaInnerColor', 'spaCabinetColor'].forEach(id => {
    const select = $(id);
    if (!select) return;
    select.addEventListener('change', () => {
      updateSpaColorSwatches();
      updateSpaStockDelivery();
      updateOptionUI();
    });
  });
}

function getProductImageList(product) {
  const images = [];
  const seen = new Set();

  function addImage(image, index) {
    const isObject = image && typeof image === 'object';
    const src = String(isObject ? image.src : image || '').trim().replace(/^src=/i, '');
    const thumbnail = String(isObject ? image.thumbnail || src : src).trim().replace(/^src=/i, '');
    if (!src || seen.has(src)) return;
    seen.add(src);
    images.push({
      src,
      thumbnail: thumbnail || src,
      label: String(isObject ? image.label || image.alt || `Foto ${index + 1}` : `Foto ${index + 1}`)
    });
  }

  const galleryImages = Array.isArray(product?.gallery_images) ? product.gallery_images : [];

  // Bij nieuwe galerijen is de eerste bronfoto de hoofdfoto. Oudere producten
  // behouden hun bestaande hoofdfoto en eventuele oude images-veld. Wanneer
  // een samengestelde galerij al minstens twee foto's bevat, is die galerij
  // volledig gecureerd; het historische images-veld bevat dan dezelfde foto's
  // vaak nog eens via een andere domeinnaam of afmeting.
  if (galleryImages.length) {
    galleryImages.forEach(addImage);
  } else {
    addImage(product?.image, 0);
    (Array.isArray(product?.images) ? product.images : []).forEach(addImage);
  }

  if (galleryImages.length === 1) {
    (Array.isArray(product?.images) ? product.images : []).forEach(addImage);
  }
  addImage(product?.secondary_image, images.length);

  return images;
}

function syncProductImageCarouselControls() {
  const hasMultipleImages = productImages.length > 1;

  if (productImageThumbs) productImageThumbs.hidden = !hasMultipleImages;

  if (!productImageThumbs) return;

  productImageThumbs.querySelectorAll('.product-thumb').forEach((thumb, index) => {
    const isActive = index === activeProductImageIndex;
    thumb.classList.toggle('is-active', isActive);
    thumb.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

function setActiveProductImage(index) {
  if (!productImg || !productImages.length) return;

  activeProductImageIndex = (index + productImages.length) % productImages.length;
  const image = productImages[activeProductImageIndex];

  productImg.onload = scheduleProductConfiguratorHeightSync;
  productImg.onerror = () => {
    productImg.style.display = 'none';
    scheduleProductConfiguratorHeightSync();
  };
  productImg.src = image.src;
  productImg.alt = currentProduct?.title || image.label || 'Product';
  productImg.style.display = '';

  syncProductImageCarouselControls();
  scheduleProductConfiguratorHeightSync();
}

function renderProductImageCarousel(product) {
  productImages = getProductImageList(product);
  activeProductImageIndex = 0;

  if (productImageThumbs) {
    productImageThumbs.innerHTML = productImages.map((image, index) => `
      <button class="product-thumb" type="button" data-product-image-index="${index}" aria-label="${escapeHtml(image.label)}" aria-pressed="false">
        <img src="${escapeHtml(image.thumbnail || image.src)}" alt="${escapeHtml(image.label)}" loading="lazy">
      </button>
    `).join('');
  }

  if (!productImages.length) {
    if (productImg) {
      productImg.src = '';
      productImg.alt = '';
      productImg.style.display = 'none';
    }
    syncProductImageCarouselControls();
    scheduleProductConfiguratorHeightSync();
    return;
  }

  setActiveProductImage(0);
}

function wireProductImageCarousel() {
  if (productImageCarouselWired) return;
  productImageCarouselWired = true;

  productImageThumbs?.addEventListener('click', event => {
    const thumb = event.target.closest('[data-product-image-index]');
    if (!thumb) return;
    setActiveProductImage(Number(thumb.getAttribute('data-product-image-index')));
  });
}

function formatDateBelgium(date) {
  return new Intl.DateTimeFormat('nl-BE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

function translatePrintWindow(win) {
  window.SunspaI18n?.translatePrintWindow(win);
}

function showOfferPreview(html) {
  document.getElementById('offerPreviewOverlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'offerPreviewOverlay';
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:10000',
    'background:rgba(15,23,42,.72)',
    'display:grid',
    'grid-template-rows:auto 1fr',
    'gap:10px',
    'padding:18px',
    'box-sizing:border-box'
  ].join(';');

  const toolbar = document.createElement('div');
  toolbar.style.cssText = [
    'display:flex',
    'justify-content:flex-end',
    'gap:10px',
    'align-items:center'
  ].join(';');

  const printButton = document.createElement('button');
  printButton.type = 'button';
  printButton.className = 'btn btn-primary';
  printButton.textContent = window.SunspaI18n?.isFrench?.() ? "Imprimer le devis" : 'Print offerte';

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'btn btn-secondary';
  closeButton.textContent = window.SunspaI18n?.isFrench?.() ? 'Fermer' : 'Sluiten';

  const frame = document.createElement('iframe');
  frame.title = window.SunspaI18n?.isFrench?.() ? "Aperçu du devis" : 'Voorbeeld offerte';
  frame.style.cssText = [
    'width:100%',
    'height:100%',
    'border:0',
    'border-radius:8px',
    'background:#fff',
    'box-shadow:0 24px 70px rgba(0,0,0,.28)'
  ].join(';');

  closeButton.addEventListener('click', () => overlay.remove());
  printButton.addEventListener('click', () => frame.contentWindow?.print());
  frame.addEventListener('load', () => {
    if (frame.contentDocument) {
      window.SunspaI18n?.translateDocument(frame.contentDocument);
    }
  });

  toolbar.append(printButton, closeButton);
  overlay.append(toolbar, frame);
  document.body.appendChild(overlay);
  frame.srcdoc = html;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function typeNorm(type) {
  return String(type || '').toLowerCase();
}

function titleNorm(title) {
  return String(title || '').trim().toLowerCase();
}

function normalizeStockText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' en ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeStockColor(value) {
  const clean = normalizeStockText(value)
    .replace(/\balp\b/g, '')
    .replace(/\bwide\b/g, '')
    .replace(/\bsh\b/g, '')
    .replace(/\bts\b/g, '')
    .trim();

  if (clean.includes('palm') && clean.includes('black')) return 'palm black';
  if (clean.includes('ancient') && (clean.includes('grey') || clean.includes('gray'))) return 'ancient grey';
  if (clean.includes('ebony')) return 'ebony';
  if (clean.includes('timber')) return 'timber';
  if (clean.includes('cedar')) return 'red cedar';
  if (clean.includes('graphite')) return 'graphite';
  if (clean.includes('chocolate')) return 'chocolate';
  if (clean.includes('taupe')) return 'taupe';
  if (clean.includes('black')) return 'black';
  if (clean.includes('grey') || clean.includes('gray')) return 'grey';
  return clean;
}



function getSpaStockData() {
  return window.SunspaStockStatus.load();
}

function findSpaStockModel(product, stockData) {
  return window.SunspaStockStatus.findModel(product, stockData);
}

function isSaunaStockProduct(product) {
  const type = product?.type;
  return isBarrelSauna(type) || isInfrared(type) || isSauna(type) || isSaunaPod(type) || typeNorm(type) === 'combi sauna';
}

function findSaunaStockMatches(product, stockData) {
  return window.SunspaStockStatus.findSaunaStockMatches(product, stockData);
}

function getSpaStockStatus(cabinet) {
  const currentCount = Number(cabinet?.currentTotal ?? cabinet?.total ?? 0);
  if (currentCount > 0) {
    return {
      key: 'available',
      label: 'Op voorraad',
      term: '+/- 4 weken onder voorbehoud'
    };
  }

  const incoming = Array.isArray(cabinet?.sources?.incomingStock)
    ? cabinet.sources.incomingStock.filter(item => Number(item?.count || 0) > 0)
    : [];
  const listedIncoming = incoming
    .filter(item => Number(item?.weeks || 0) > 0)
    .sort((a, b) => Number(a.weeks || 999) - Number(b.weeks || 999));

  if (listedIncoming.length) {
    const first = listedIncoming[0];
    const weeks = Math.min(Number(first.weeks || 12), 12);
    return {
      key: 'incoming',
      label: 'Onderweg',
      term: `Onderweg ${first.container ? `container ${first.container} - ` : ''}+/- ${weeks} weken onder voorbehoud`
    };
  }

  if (incoming.length) {
    return {
      key: 'incoming',
      label: 'Onderweg',
      term: incoming.some(item => item.planningUnavailable === true)
        ? 'Onderweg - levertermijn navragen'
        : 'Onderweg - +/- 12 weken onder voorbehoud'
    };
  }

  return {
    key: 'order',
    label: 'Op bestelling',
    term: '+/- 12 weken onder voorbehoud'
  };
}

function isSelectedInnerColorFastDelivery() {
  const innerSelect = $('spaInnerColor');
  return normalizeStockColor(innerSelect?.value || 'silver marble') === 'silver marble';
}

function getForcedInnerColorDeliveryStatus() {
  return {
    key: 'order',
    label: 'Op bestelling',
    term: '+/- 12 weken onder voorbehoud'
  };
}

function getSwimspaDeliveryStatus(product, colorKey, fastInnerColor = true) {
  const title = normalizeStockText(product?.title);
  const fastGraphite = fastInnerColor && colorKey === 'graphite' && (title.includes('alicante') || title.includes('pacific'));

  return {
    key: fastGraphite ? 'available' : 'order',
    label: 'Levering',
    term: fastGraphite ? '+/- 6 weken onder voorbehoud' : '+/- 12 weken onder voorbehoud'
  };
}

function renderSpaStockDelivery(product, stockData) {
  const wrap = $('spaStockDelivery');
  const cabinetSelect = $('spaCabinetColor');
  if (!wrap || !cabinetSelect || !hasSpaColorOptions(product?.type)) return;

  const colors = Array.from(cabinetSelect.options || []).map(option => ({
    key: normalizeStockColor(option.value),
    label: option.textContent || option.value
  }));

  if (!colors.length) {
    wrap.hidden = true;
    wrap.innerHTML = '';
    return;
  }

  if (isSwimspa(product?.type)) {
    const selectedColor = normalizeStockColor(cabinetSelect.value);
    const fastInnerColor = isSelectedInnerColorFastDelivery();
    const selectedStatus = getSwimspaDeliveryStatus(product, selectedColor, fastInnerColor);

    wrap.innerHTML = `
      <div class="spa-stock-head">
        <span>Leveringstermijn per omkasting</span>
        <span class="spa-stock-state">${escapeHtml(selectedStatus.label)}</span>
      </div>
      <div class="spa-stock-colors">
        ${colors.map(color => {
          const status = getSwimspaDeliveryStatus(product, color.key, fastInnerColor);
          const selected = color.key === selectedColor;
          return `
            <div class="spa-stock-color is-${status.key} ${selected ? 'is-selected' : ''}">
              <span class="spa-stock-color-name">${escapeHtml(color.label)}</span>
              <span class="spa-stock-color-term">${escapeHtml(status.term)}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
    wrap.hidden = false;
    return;
  }

  const model = findSpaStockModel(product, stockData);
  const cabinets = Array.isArray(model?.cabinets) ? model.cabinets : [];
  const selectedColor = normalizeStockColor(cabinetSelect.value);
  const selectedCabinet = cabinets.find(cabinet => normalizeStockColor(cabinet.key || cabinet.color) === selectedColor);
  const forceOrderByInnerColor = !isSelectedInnerColorFastDelivery();
  const selectedStatus = forceOrderByInnerColor ? getForcedInnerColorDeliveryStatus() : getSpaStockStatus(selectedCabinet);

  wrap.innerHTML = `
    <div class="spa-stock-head">
      <span>Leveringstermijn per omkasting</span>
      <span class="spa-stock-state">${escapeHtml(selectedStatus.label)}</span>
    </div>
    <div class="spa-stock-colors">
      ${colors.map(color => {
        const cabinet = cabinets.find(item => normalizeStockColor(item.key || item.color) === color.key);
        const status = forceOrderByInnerColor ? getForcedInnerColorDeliveryStatus() : getSpaStockStatus(cabinet);
        const selected = color.key === selectedColor;
        return `
          <div class="spa-stock-color is-${status.key} ${selected ? 'is-selected' : ''}">
            <span class="spa-stock-color-name">${escapeHtml(color.label)}</span>
            <span class="spa-stock-color-term">${escapeHtml(status.term)}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
  wrap.hidden = false;
}

function renderSaunaStockDelivery(product, stockData) {
  const wrap = $('spaStockDelivery');
  if (!wrap || !isSaunaStockProduct(product)) return;

  const matches = findSaunaStockMatches(product, stockData);
  const currentTotal = matches.reduce((sum, item) => sum + Number(item?.currentTotal || 0), 0);
  const available = currentTotal > 0;
  const state = available ? 'Op voorraad' : 'Op aanvraag';
  const term = available ? '+/- 6 weken onder voorbehoud' : 'Op aanvraag';

  wrap.innerHTML = `
    <div class="spa-stock-head">
      <span>Leveringstermijn</span>
      <span class="spa-stock-state">${escapeHtml(state)}</span>
    </div>
    <div class="spa-stock-colors">
      <div class="spa-stock-color ${available ? 'is-available' : 'is-order'} is-selected">
        <span class="spa-stock-color-name">Levering</span>
        <span class="spa-stock-color-term">${escapeHtml(term)}</span>
      </div>
    </div>
  `;
  wrap.hidden = false;
}

async function getCurrentOfferDeliveryTerm(product) {
  if (!product) return '';
  if (product.showroomOffer) return product.showroomOffer.sold ? 'Verkocht' : (window.SunspaShowroomModels.getPickupLabel(product) || 'In overleg');

  const stockData = await getSpaStockData();
  if (!window.SunspaStockStatus.isFresh(stockData)) return 'Beschikbaarheid en levering op aanvraag';

  if (hasSpaColorOptions(product.type)) {
    const selectedColor = normalizeStockColor($('spaCabinetColor')?.value || '');

    if (isSwimspa(product.type)) {
      return getSwimspaDeliveryStatus(product, selectedColor, isSelectedInnerColorFastDelivery()).term;
    }

    if (!isSelectedInnerColorFastDelivery()) {
      return getForcedInnerColorDeliveryStatus().term;
    }

    const model = findSpaStockModel(product, stockData);
    const cabinets = Array.isArray(model?.cabinets) ? model.cabinets : [];
    const selectedCabinet = cabinets.find(cabinet => normalizeStockColor(cabinet.key || cabinet.color) === selectedColor);
    return getSpaStockStatus(selectedCabinet).term;
  }

  if (isSaunaStockProduct(product)) {
    const matches = findSaunaStockMatches(product, stockData);
    const currentTotal = matches.reduce((sum, item) => sum + Number(item?.currentTotal || 0), 0);
    return currentTotal > 0 ? '+/- 6 weken onder voorbehoud' : 'Op aanvraag';
  }

  return '';
}

function updateSpaStockDelivery() {
  const wrap = $('spaStockDelivery');
  if (currentProduct?.showroomOffer && wrap) {
    wrap.hidden = false;
    wrap.innerHTML = `<div class="spa-stock-head"><span>Showroommodel</span><span class="spa-stock-state">${escapeHtml(currentProduct.showroomOffer.location)}</span></div><div>${escapeHtml(currentProduct.showroomOffer.sold ? 'Verkocht' : (window.SunspaShowroomModels.getPickupLabel(currentProduct) || 'Levering in overleg'))}</div>`;
    return;
  }
  const showSpaStock = currentProduct && hasSpaColorOptions(currentProduct.type);
  const showSaunaStock = currentProduct && isSaunaStockProduct(currentProduct);
  if (!currentProduct || !wrap || (!showSpaStock && !showSaunaStock)) {
    if (wrap) {
      wrap.hidden = true;
      wrap.innerHTML = '';
    }
    return;
  }

  wrap.hidden = false;
  wrap.innerHTML = `
    <div class="spa-stock-head">
      <span>Leveringstermijn per omkasting</span>
      <span class="spa-stock-state">Live stock laden...</span>
    </div>
  `;

  getSpaStockData().then(stockData => {
    if (!currentProduct) return;
    if (!window.SunspaStockStatus.isFresh(stockData)) {
      wrap.textContent = window.SunspaStockStatus.describe(stockData);
      return;
    }
    if (hasSpaColorOptions(currentProduct.type)) {
      renderSpaStockDelivery(currentProduct, stockData);
    } else if (isSaunaStockProduct(currentProduct)) {
      renderSaunaStockDelivery(currentProduct, stockData);
    }
    const stamp = document.createElement('small');
    stamp.textContent = window.SunspaStockStatus.describe(stockData);
    wrap.appendChild(stamp);
  });
}

function isRoundSpaWithoutCoverlift(product) {
  const title = titleNorm(product?.title);
  return title.includes('marrakech') || title.includes('python');
}

function isPythonSpaProduct(product) {
  const title = titleNorm(product?.title);
  return String(product?.id || '').toLowerCase() === 'spa::python-hottub-spa' || title.includes('python');
}

function isCedarOutdoorSauna(product) {
  return product?.id === 'sauna::sauna-cabine-cedar-outdoor' ||
    titleNorm(product?.title) === 'sauna cabine cedar outdoor';
}

function isCanopyInfraredBarrel(product) {
  return product?.id === 'sauna::Infrarood-barrelsauna-canopy' ||
    titleNorm(product?.title) === 'infrarood barrelsauna canopy';
}

function isSwimspa(type) {
  const t = typeNorm(type);
  return t.includes('zwemspa') || t.includes('swim');
}

function isSpaProduct(product) {
  const t = typeNorm(product?.type);
  return !isSwimspa(t) && (t === 'spa' || t === "spa's");
}

function parseProductDimensionsCm(product) {
  const raw = String(getSpecValue(product, 'Afmeting') || '').trim();
  const values = Array.from(raw.replace(/,/g, '.').matchAll(/\d+(?:\.\d+)?/g))
    .map(match => Number(match[0]))
    .filter(Number.isFinite);

  if (values.length >= 3) {
    return {
      raw,
      length: values[0],
      width: values[1],
      height: values[2]
    };
  }

  if (values.length === 2) {
    return {
      raw,
      length: values[0],
      width: values[0],
      height: values[1]
    };
  }

  return null;
}

function formatCm(value) {
  const rounded = Math.round(Number(value) * 10) / 10;
  if (!Number.isFinite(rounded)) return '-';
  return `${String(rounded).replace('.', ',')} cm`;
}

function getSpaDeliveryAccess(product) {
  if (!isSpaProduct(product)) return null;

  const dimensions = parseProductDimensionsCm(product);
  if (!dimensions) return null;

  const shortestSide = Math.min(dimensions.length, dimensions.width);
  const craneOnly =
    dimensions.length > SPA_CRANE_DELIVERY_LIMIT_CM ||
    dimensions.width > SPA_CRANE_DELIVERY_LIMIT_CM;

  return {
    dimensions,
    craneOnly,
    passageWidth: Math.max(dimensions.height + SPA_PASSAGE_WIDTH_MARGIN_CM, SPA_MIN_PASSAGE_WIDTH_CM),
    passageHeight: shortestSide + SPA_PASSAGE_HEIGHT_MARGIN_CM
  };
}

function isInfrared(type) {
  return typeNorm(type).includes('infrarood');
}

function needsInfraredInstallationFloor(product = currentProduct) {
  return isInfrared(product?.type) && !product?.showroomOffer?.pickupOnly;
}

function getInfraredInstallationFloor(product = currentProduct) {
  if (!needsInfraredInstallationFloor(product)) return '';
  const floor = $('infraredInstallationFloor')?.value;
  return floor === 'gelijkvloers' || floor === 'verdieping' ? floor : '';
}

function isBarrelSauna(type) {
  const t = typeNorm(type);
  return t.includes('barrel') && t.includes('sauna');
}

function isTr170Barrel(product) {
  if (!product || !isBarrelSauna(product.type)) return false;
  const productKey = normalizeSchemaText(`${product.id || ''} ${product.title || ''}`);
  return productKey.includes('barrelsauna tr170');
}

function isSaunaPod(type) {
  const t = typeNorm(type);
  return t.includes('sauna pod') || t.includes('pod sauna') || t.includes('saunapod');
}

function isSauna(type) {
  return typeNorm(type).includes('sauna');
}

const SAUNA_ACCESSORIES = [
  { id: 'optSaunaBackrest', label: 'Rugsteun', price: 50, group: 'all' },
  { id: 'optSaunaEucalyptus', label: 'Aroma eucalyptus', price: 20, group: 'infrared' },
  { id: 'optSaunaLargeBackrest', label: 'Grote rugsteun', price: 135, group: 'traditional' }
];

function getAvailableSaunaAccessories(product = currentProduct) {
  if (product?.showroomOffer?.pickupOnly) return [];
  const type = product?.type || '';
  if (!isSauna(type) && !isInfrared(type)) return [];
  const infrared = isInfrared(type) || typeNorm(type).includes('combi') ||
    titleNorm(product?.title).includes('infrarood');
  return SAUNA_ACCESSORIES.filter(option => option.group === 'all' ||
    option.group === (infrared ? 'infrared' : 'traditional'));
}

function getSelectedSaunaAccessoryLines() {
  return getAvailableSaunaAccessories()
    .filter(option => $(option.id)?.checked)
    .map(({ label, price }) => ({ label, price }));
}

function updateSaunaAccessoryUI() {
  const available = getAvailableSaunaAccessories();
  for (const option of SAUNA_ACCESSORIES) {
    const allowed = available.includes(option);
    const input = $(option.id);
    const row = $(option.id + 'Row');
    if (row) row.style.display = allowed ? '' : 'none';
    if (input) {
      input.disabled = !allowed;
      if (!allowed) input.checked = false;
    }
  }
}

function isOutdoorSaunaWithRoofAndStove(type) {
  return isBarrelSauna(type) || isSaunaPod(type);
}

function isNivaOrLuccaSauna(product) {
  return [
    'sauna::niva-infrarood-cabine',
    'sauna::lucca-finse-sauna-cabine'
  ].includes(String(product?.id || '').toLowerCase());
}

function getRoofFinishOptions(product = currentProduct) {
  const standardRoofOptions = isOutdoorSaunaWithRoofAndStove(product?.type);
  const epdmShinglesOnly = isNivaOrLuccaSauna(product);

  return {
    showRoofGroup: !product?.showroomOffer?.pickupOnly && (standardRoofOptions || epdmShinglesOnly),
    showAllRoofOptions: !product?.showroomOffer?.pickupOnly && standardRoofOptions && !isCedarOutdoorSauna(product),
    shingles: epdmShinglesOnly
      ? { label: 'EPDM + dakshingles', price: PRICES.sauna_roof_epdm_shingles_unit }
      : { label: 'Shingles dak', price: PRICES.barrel_roof_shingles_unit }
  };
}

function isOverkapping(type) {
  return typeNorm(type).includes('overkapping');
}

function getCategoryTypeForProduct(product) {
  const type = typeNorm(product?.type);

  if (isOverkapping(type)) return 'overkappingen';
  if (isSwimspa(type)) return 'Zwemspa';
  if (isBarrelSauna(type)) return 'Barrelsauna';
  if (isInfrared(type)) return 'Infrarood';
  if (isSaunaPod(type)) return 'sauna pod';
  if (type === 'combi sauna') return 'combi sauna';
  if (isSauna(type)) return 'sauna';
  return 'Spa';
}

function getBackToOverviewHref(product) {
  if (product?.showroomOffer) return window.SunspaI18n?.localizeUrl('actie.html') || 'actie.html';
  try {
    const referrerUrl = document.referrer ? new URL(document.referrer) : null;
    if (
      referrerUrl &&
      referrerUrl.origin === window.location.origin &&
      referrerUrl.pathname.toLowerCase().endsWith('/category.html')
    ) {
      return referrerUrl.href;
    }
  } catch {
    // Fall back to the derived category link below.
  }

  const categoryType = getCategoryTypeForProduct(product);
  const url = `category.html?type=${encodeURIComponent(categoryType)}`;
  return window.SunspaI18n?.localizeUrl(url) || url;
}

function getProductCategoryText(product) {
  const categories = Array.isArray(product?.categories) ? product.categories.join(' ') : '';
  return `${product?.category || ''} ${categories}`.toLowerCase();
}

function isAccessoryProduct(product) {
  return getProductCategoryText(product).includes('accessoires');
}

function isMainOverkappingProduct(product) {
  return isOverkapping(product?.type) && !isAccessoryProduct(product);
}

function isLamellenwandProduct(product) {
  return String(product?.id || '') === 'alusense-27796';
}

function isWpcWandProduct(product) {
  return String(product?.id || '') === 'alusense-27843';
}

function isQuantityVariantProduct(product) {
  return isLamellenwandProduct(product) || isWpcWandProduct(product);
}

function isJacuzzi(type) {
  const t = typeNorm(type);
  return !isOverkapping(t) && !isSwimspa(t) && !isInfrared(t) && !isSauna(t);
}

function syncProductTypeClasses(product) {
  if (!document.body) return;

  document.body.classList.toggle('product-type-overkapping', isOverkapping(product?.type));
  document.body.classList.toggle('product-type-swimspa', isSwimspa(product?.type));
  document.body.classList.toggle('product-type-jacuzzi', isJacuzzi(product?.type));
}

function hasSpaColorOptions(type) {
  return isJacuzzi(type) || isSwimspa(type);
}

function toPositiveInt(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

function setNumberInputValue(input, value) {
  if (!input) return 0;
  const cleanValue = Math.max(0, toPositiveInt(value));
  input.value = String(cleanValue);
  return cleanValue;
}

const PRICES = {
  install_jacuzzi: 695,
  install_swimspa: 895,
  install_barrel_sauna: 995,
  install_infrared: 450,
  install_sauna: 695,
  install_overkapping: 680,

  maintenance_unit: 179,
  digital_tester_unit: 399,
  swim_filterset_unit: 250,
  warmtepomp_unit: 2795,

  barrel_wood_stove_unit: 1195,
  barrel_electric_heater_unit: 495,
  barrel_huum_drop_unit: 1595,
  barrel_harvia_cilinder_unit: 599,
  barrel_roof_shingles_unit: 399,
  sauna_roof_epdm_shingles_unit: 375,
  barrel_roof_heather_unit: 849,
  barrel_roof_design_unit: 899,
  barrel_infrared_module_unit: 1295,
  ...window.SunspaShowroomModels.optionPrices
};

const SAUNA_HEATER_OPTIONS = Object.freeze({
  wood: { label: 'Houtkachel + rookafvoer', price: PRICES.barrel_wood_stove_unit, note: 'Incl. stenen & montage' },
  electric: { label: 'Harvia 8 kW', price: PRICES.barrel_electric_heater_unit, note: 'Incl. stenen & montage' },
  'vega-35': { label: 'Harvia Vega 3,5 kW', price: 299, note: 'Incl. stenen & montage' },
  'vega-45': { label: 'Harvia Vega 4,5 kW', price: 339, note: 'Incl. stenen & montage' },
  'vega-60': { label: 'Harvia Vega 6 kW', price: 349, note: 'Incl. stenen & montage' },
  'sawo-tower': { label: 'Sawo Tower Heater 8 kW', price: 395, note: 'Incl. stenen & montage' },
  'huum-drop': { label: 'HUUM Drop 9 kW', price: PRICES.barrel_huum_drop_unit, note: 'Incl. Saunastenen, WiFi module, controller & safety rail.' },
  'harvia-cilinder': { label: 'Harvia Cilinder 9 kW', price: PRICES.barrel_harvia_cilinder_unit, note: 'Incl. stenen & montage' },
  'harvia-cilinder-70': { label: 'Harvia Cilindro PC 70', price: 549, note: 'Incl. stenen & montage' },
  'harvia-linear-16': { label: 'Harvia Linear 16 houtkachel + rookafvoer', price: 1195, note: 'Incl. stenen & montage' },
  'kip-45': { label: 'Kip 4,5 kW', price: 310, note: 'Incl. stenen & montage' },
  'kip-60': { label: 'Harvia KIP 6 kW', price: 349, note: 'Incl. stenen & montage' },
  'delta-36': { label: 'Delta 3,6 kW', price: 325, note: 'Incl. stenen & montage' }
});

const SAUNA_HEATERS_BY_PRODUCT = Object.freeze({
  'sauna::barrelsauna-tr170': ['harvia-linear-16', 'vega-35', 'vega-45', 'vega-60'],
  'sauna::barrelsauna-tr170-–-halfglas': ['harvia-linear-16', 'vega-35', 'vega-45', 'vega-60'],
  'sauna::barrelsauna-tr210': ['harvia-linear-16', 'vega-60', 'electric', 'harvia-cilinder-70'],
  'sauna::barrelsauna-tr210-–-halfglas': ['harvia-linear-16', 'vega-60', 'electric', 'harvia-cilinder-70'],
  'sauna::barrelsauna-tr230': ['harvia-linear-16', 'electric', 'harvia-cilinder-70', 'harvia-cilinder'],
  'sauna::barrelsauna-tr230-–-halfglas': ['harvia-linear-16', 'electric', 'harvia-cilinder-70', 'harvia-cilinder'],
  'sauna::barrelsauna-tr230-x-–-panorama': ['electric', 'harvia-cilinder-70', 'harvia-cilinder'],
  'sauna::barrelsauna-tr270': ['harvia-linear-16', 'electric', 'harvia-cilinder'],
  'sauna::barrelsauna-tr270-–-halfglas': ['harvia-linear-16', 'electric', 'harvia-cilinder'],
  'sauna::barrelsauna-tr300': ['harvia-linear-16', 'electric', 'harvia-cilinder'],
  'sauna::barrelsauna-tr300-–-halfglas': ['harvia-linear-16', 'electric', 'harvia-cilinder'],
  'sauna::barrelsauna-tr400': ['harvia-linear-16', 'electric', 'harvia-cilinder'],
  'sauna::barrelsauna-tr400-–-half-glas': ['harvia-linear-16', 'electric', 'harvia-cilinder'],
  'sauna::traditionele-combi-sauna': ['electric', 'harvia-cilinder'],
  'sauna::traditionele-combi-sauna-chaleur': ['electric', 'harvia-cilinder'],
  'sauna::combi-sauna-dreammaker': ['electric'],
  'sauna::traditionele-sauna': ['electric', 'harvia-cilinder'],
  'sauna::traditionele-sauna-blue-lagoon': ['electric', 'harvia-cilinder'],
  'sauna::icombi-Infraroodsauna': ['electric', 'harvia-cilinder'],
  'sauna::sauna-cabine-cedar-outdoor': ['electric', 'harvia-cilinder'],
  'sauna::horizon-outdoor-sauna': ['electric', 'harvia-cilinder'],
  'sauna::discovery-sauna': ['electric', 'harvia-cilinder'],
  'sauna::kerava-outdoor-sauna': ['electric', 'harvia-cilinder'],
  'sauna::sunset-outdoor-sauna': ['electric', 'harvia-cilinder'],
  'sauna::lucca-finse-sauna-cabine': ['vega-35', 'kip-45', 'kip-60', 'delta-36']
});

function getAvailableSaunaHeaterIds(product = currentProduct, inheritSharedRange = false) {
  const showroomHeaters = product?.showroomOffer?.configurableHeater?.allowedIds;
  if (Array.isArray(showroomHeaters)) return showroomHeaters.filter(id => Boolean(SAUNA_HEATER_OPTIONS[id]));
  // Lucca itself is restricted to the two requested catalogue heater models.
  // Traditional/combi models retain their previously configured shared range.
  if (!inheritSharedRange && product?.id === 'sauna::lucca-finse-sauna-cabine') return ['vega-35', 'kip-45'];
  if (product?.showroomOffer?.configurableHeater) {
    // Inherit Lucca's catalogue choices; showroom alternatives are electric only.
    return [...new Set([product.showroomOffer.configurableHeater.defaultId,
      ...getAvailableSaunaHeaterIds({...product, id: product.showroomOffer.productId, showroomOffer: undefined})])]
      .filter(id => id !== 'wood' && id !== 'harvia-linear-16');
  }
  if ([
    'sauna::traditionele-sauna',
    'sauna::traditionele-combi-sauna',
    'sauna::traditionele-combi-sauna-chaleur'
  ].includes(product?.id)) {
    // These indoor models share Lucca's electric range, without wood-burning stoves.
    return getAvailableSaunaHeaterIds({
      id: 'sauna::lucca-finse-sauna-cabine',
      type: 'sauna'
    }, true).filter(id => {
      if (id === 'wood' || id === 'harvia-linear-16') return false;
      const lowerPowerOnly = product.id === 'sauna::traditionele-sauna' ||
        product.id === 'sauna::traditionele-combi-sauna';
      return !lowerPowerOnly || !['electric', 'harvia-cilinder', 'huum-drop'].includes(id);
    });
  }

  const productHeaters = SAUNA_HEATERS_BY_PRODUCT[product?.id] || [];
  const type = product?.type;
  const infraredOrCombi = isInfrared(type) ||
    /infrarood|infrared|combi/i.test(`${product?.id || ''} ${product?.title || ''} ${getSpecValue(product, 'Type sauna') || ''}`) ||
    Boolean(getSpecValue(product, 'Stralers'));
  const useTr300Heaters = product?.sauna_heating_options !== false &&
    !infraredOrCombi && (isBarrelSauna(type) || isSaunaPod(type) || isSauna(type));

  if (useTr300Heaters) {
    // Share the complete TR300 range, while retaining existing electric choices.
    const heaters = [...new Set([
      ...productHeaters,
      ...SAUNA_HEATERS_BY_PRODUCT['sauna::barrelsauna-tr300'],
      'huum-drop'
    ])];
    return isTr170Barrel(product)
      ? heaters.filter(id => id !== 'wood' && id !== 'harvia-linear-16')
      : heaters;
  }

  const huumDropAvailable = product?.sauna_heating_options !== false && (
    isBarrelSauna(type) ||
    isSaunaPod(type) ||
    typeNorm(type) === 'combi sauna' ||
    (isSauna(type) && !isInfrared(type))
  );

  return huumDropAvailable && !productHeaters.includes('huum-drop')
    ? [...productHeaters, 'huum-drop']
    : productHeaters;
}

function getSelectedSaunaHeater(product = currentProduct) {
  const selected = document.querySelector('input[name="barrelStove"]:checked');
  if (!selected || !getAvailableSaunaHeaterIds(product).includes(selected.value)) {
    const defaultId = product?.showroomOffer?.configurableHeater?.defaultId;
    return defaultId ? (SAUNA_HEATER_OPTIONS[defaultId] || null) : null;
  }
  return SAUNA_HEATER_OPTIONS[selected.value] || null;
}

function saunaHeaterOptionsAllowed(product = currentProduct) {
  return !product?.showroomOffer?.pickupOnly && product?.sauna_heating_options !== false &&
    getAvailableSaunaHeaterIds(product).length > 0;
}

function requiresManualInstallationPrice(product = currentProduct) {
  return isMainOverkappingProduct(product) &&
    Object.prototype.hasOwnProperty.call(product, 'installation_price') &&
    product.installation_price === null;
}

function getManualInstallationPrice() {
  const input = $('customInstallationPrice');
  if (!input || input.value.trim() === '' || !input.validity.valid) return null;
  const price = Number(input.value);
  return Number.isFinite(price) && price >= 0 ? roundCurrency(price) : null;
}

function installCost(type, product = currentProduct) {
  if (product?.showroomOffer?.pickupOnly) return 0;
  if (product?.showroomOffer?.configurableHeater) return product.showroomOffer.configurableHeater.installation;
  if (isOverkapping(type)) {
    if (!isMainOverkappingProduct(product)) return 0;

    if (requiresManualInstallationPrice(product)) return getManualInstallationPrice() ?? 0;
    if (Number.isFinite(product?.installation_price)) return product.installation_price;

    const dimensionPairKey = getOverkappingDimensionPairKey(product);
    return OVERKAPPING_HIGH_INSTALL_DIMENSIONS.has(dimensionPairKey) ? 1360 : PRICES.install_overkapping;
  }
  if (isBullfrogProduct(product)) return PRICES.install_bullfrog;
  if (isSwimspa(type)) return PRICES.install_swimspa;
  if (isBarrelSauna(type)) return PRICES.install_barrel_sauna;
  if (isInfrared(type)) return PRICES.install_infrared;
  if (isSauna(type)) return PRICES.install_sauna;
  return PRICES.install_jacuzzi;
}

function extraOptionsAllowed(type) {
  return isJacuzzi(type) || isSwimspa(type);
}

function specTableHtml(p) {
  const specs = getVisibleSpecs(p);
  if (!specs.length) return '<div class="small">Geen specificaties beschikbaar.</div>';

  return specs.map(s => `
    <div class="spec-row">
      <strong>${escapeHtml(s.label || '')}</strong>
      <span>${escapeHtml(s.value || '')}</span>
    </div>
  `).join('');
}

function getVisibleSpecs(product) {
  const specs = Array.isArray(product?.specs) ? product.specs : [];
  if (!isOverkapping(product?.type)) return specs;

  return specs.filter(spec => {
    const label = String(spec?.label || '').trim().toLowerCase();
    return !OVERKAPPING_HIDDEN_SPEC_LABELS.has(label);
  });
}

async function fetchProductItems(url, label = 'producten') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kan ${label} niet laden (${res.status})`);

  const json = await res.json();
  const items = Array.isArray(json) ? json : (json.products || []);
  return Array.isArray(items) ? items : [];
}

async function loadProducts() {
  const catalogProducts = (await fetchProductItems(PRODUCTS_URL, 'products.json')).filter(isProductVisible);
  const productId = getProductIdFromUrl();
  if (productId.startsWith('showroom::')) {
    return window.SunspaShowroomModels.createProducts(catalogProducts);
  }

  if (!productId || catalogProducts.some(product => String(product.id) === String(productId))) {
    return catalogProducts;
  }

  const overkappingProducts = (await fetchProductItems(OVERKAPPING_URL, 'overkapping.json')).filter(isProductVisible);
  return [...catalogProducts, ...overkappingProducts];
}

function getProductIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id') || '';
}

function showError(msg) {
  if (!errorBox || !errorText) return;
  errorBox.style.display = '';
  errorText.textContent = msg;
}

function getCustomerData() {
  return {
    name: customerName ? customerName.value.trim() : '',
    street: customerStreet ? customerStreet.value.trim() : '',
    city: customerCity ? customerCity.value.trim() : '',
    phone: customerPhone ? customerPhone.value.trim() : ''
  };
}

function wireCustomerHandlers() {
  if (customerHandlersWired) return;
  customerHandlersWired = true;

  [customerName, customerStreet, customerCity, customerPhone].forEach(el => {
    if (!el) return;
    el.addEventListener('input', () => {});
  });
}

function setupVariantOptions(product) {
  const variants = getProductVariants(product);
  const variantOptions = $('variantOptions');
  const variantSelect = $('productVariant');
  const variantLabel = $('variantLabel');

  selectedVariant = null;

  if (!variantOptions || !variantSelect) {
    return false;
  }

  if (isQuantityVariantProduct(product)) {
    variantOptions.style.display = 'none';
    variantSelect.innerHTML = '';
    return false;
  }

  if (!variants.length) {
    variantOptions.style.display = 'none';
    variantSelect.innerHTML = '';
    return false;
  }

  if (variantLabel) {
    variantLabel.textContent = getVariantLabel(product);
  }

  variantSelect.innerHTML = variants
    .map((variant, index) => {
      const key = getVariantKey(variant, index);
      const label = variant.label || `Optie ${index + 1}`;
      return `<option value="${escapeHtml(key)}">${escapeHtml(label)} - ${euro(variant.price)}</option>`;
    })
    .join('');

  selectedVariant = variants[0];
  variantSelect.value = getVariantKey(selectedVariant, 0);
  variantOptions.style.display = '';

  variantSelect.onchange = () => {
    const selectedValue = variantSelect.value;
    selectedVariant =
      variants.find((variant, index) => getVariantKey(variant, index) === selectedValue) ||
      variants[0] ||
      null;

    syncProductPriceDisplay();
    updateOptionUI();
  };

  return true;
}

function shouldShowOverkappingScreenOptions(product) {
  return isQuantityVariantProduct(product) || isMainOverkappingProduct(product);
}

function getOverkappingScreenOptions(product) {
  const variants = isQuantityVariantProduct(product) ? getProductVariants(product) : [];
  const sourceOptions = variants.length ? variants : OVERKAPPING_SCREEN_OPTIONS;
  const useWpcLabels = isWpcWandProduct(product);

  return sourceOptions.map(option => ({
    id: option.id,
    label: useWpcLabels
      ? String(option.label || '')
          .replace(',', '.')
          .replace(/(\d+(?:\.\d+)?)m$/i, '$1 m')
      : option.label,
    price: Number(option.price || 0),
    offerLabel: useWpcLabels
      ? `WPC Wand ${String(option.label || '')
          .replace(',', '.')
          .replace(/(\d+(?:\.\d+)?)m$/i, '$1 m')}`
      : `Horizontale Lamellenwand ${option.label}`
  }));
}

function normalizeOverkappingDimensionValue(value) {
  const normalizedValue = String(value || '').replace(',', '.').trim();
  const numberValue = Number(normalizedValue);
  return Number.isFinite(numberValue) ? String(numberValue) : '';
}

function getOverkappingDimensionKeys(product) {
  const title = String(product?.title || '');
  const match = title.match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)m/i);
  if (!match) return [];

  return Array.from(new Set(
    match
      .slice(1, 3)
      .map(normalizeOverkappingDimensionValue)
      .filter(Boolean)
  ));
}

function getOverkappingDimensionPairKey(product) {
  const title = String(product?.title || '');
  const match = title.match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)m/i);
  if (!match) return '';

  const first = normalizeOverkappingDimensionValue(match[1]);
  const second = normalizeOverkappingDimensionValue(match[2]);
  if (!first || !second) return '';

  return `${first}x${second}`;
}

function getOverkappingWpcOptions(product) {
  const dimensionKeys = new Set(getOverkappingDimensionKeys(product));
  const filteredOptions = OVERKAPPING_WPC_OPTIONS.filter(option => dimensionKeys.has(option.sizeKey));
  const sourceOptions = filteredOptions.length ? filteredOptions : OVERKAPPING_WPC_OPTIONS;

  return sourceOptions.map(option => ({
    id: option.id,
    label: option.label,
    price: Number(option.price || 0),
    offerLabel: option.offerLabel || `WPC Wand ${option.label}`
  }));
}

function getOverkappingManualScreenOptions(product) {
  const dimensionKeys = new Set(getOverkappingDimensionKeys(product));

  return OVERKAPPING_MANUAL_SCREEN_OPTIONS
    .filter(option => dimensionKeys.has(option.sizeKey))
    .map(option => ({
      id: option.id,
      label: option.label,
      price: Number(option.price || 0),
      offerLabel: option.offerLabel || `Screen Antraciet ${option.label}`
    }));
}

function getOverkappingAccessoryGroups(product) {
  if (!shouldShowOverkappingScreenOptions(product)) return [];

  const groups = [
    {
      title: isQuantityVariantProduct(product) ? 'Afmetingen' : 'Horizontale Lamellenwand',
      options: getOverkappingScreenOptions(product)
    }
  ];

  if (isMainOverkappingProduct(product)) {
    groups.push({
      title: 'WPC Wand',
      options: getOverkappingWpcOptions(product)
    });
    groups.push({
      title: 'Screen Antraciet',
      options: getOverkappingManualScreenOptions(product)
    });
  }

  return groups.filter(group => group.options.length);
}

function getOverkappingScreenQtyInput(optionId) {
  return document.querySelector(`[data-overkapping-screen-qty="${CSS.escape(String(optionId))}"]`);
}

function getOverkappingScreenSelections() {
  return currentOverkappingScreenOptions.map(option => ({
    ...option,
    qty: toPositiveInt(getOverkappingScreenQtyInput(option.id)?.value)
  }));
}

function getOverkappingScreenTotal() {
  return getOverkappingScreenSelections()
    .reduce((sum, option) => sum + option.qty * Number(option.price || 0), 0);
}

function getOverkappingScreenOfferLines() {
  return getOverkappingScreenSelections()
    .filter(option => option.qty > 0)
    .map(option => ({
      label: `${option.offerLabel} x ${option.qty}`,
      price: option.qty * Number(option.price || 0)
    }));
}

function setOverkappingScreenQty(optionId, value) {
  const input = getOverkappingScreenQtyInput(optionId);
  if (!input) return;
  setNumberInputValue(input, value);
  updateOptionUI();
}

function setupOverkappingScreenOptions(product) {
  const group = $('overkappingScreensGroup');
  currentOverkappingScreenOptions = [];

  if (!group) {
    return false;
  }

  if (!shouldShowOverkappingScreenOptions(product)) {
    group.style.display = 'none';
    group.innerHTML = '';
    return false;
  }

  const accessoryGroups = getOverkappingAccessoryGroups(product);
  currentOverkappingScreenOptions = accessoryGroups.flatMap(group => group.options);

  if (!currentOverkappingScreenOptions.length) {
    group.style.display = 'none';
    group.innerHTML = '';
    return false;
  }

  group.innerHTML = accessoryGroups.map(groupData => `
    <div class="overkapping-accessory-group">
      <div class="option-group-title">${escapeHtml(groupData.title)}</div>
      ${groupData.options.map((option, index) => {
        const initialQty = isQuantityVariantProduct(product) && index === 0 ? 1 : 0;
        return `
          <label class="opt opt-inline overkapping-screen-row">
            <div class="opt-text" style="width:100%;">
              <div class="opt-title overkapping-screen-title">
                <span class="overkapping-screen-name">
                  ${escapeHtml(option.label)}
                  <span class="overkapping-screen-price">${euro(option.price)}/stuk</span>
                </span>
                <div class="opt-counter">
                  <button type="button" class="opt-counter-btn" data-overkapping-screen-minus="${escapeHtml(option.id)}">-</button>
                  <input
                    id="overkappingScreenQty${escapeHtml(option.id)}"
                    type="number"
                    min="0"
                    step="1"
                    value="${initialQty}"
                    inputmode="numeric"
                    class="opt-counter-input"
                    data-overkapping-screen-qty="${escapeHtml(option.id)}"
                  />
                  <button type="button" class="opt-counter-btn" data-overkapping-screen-plus="${escapeHtml(option.id)}">+</button>
                </div>
              </div>
            </div>
          </label>
        `;
      }).join('')}
    </div>
  `).join('');

  group.querySelectorAll('[data-overkapping-screen-minus]').forEach(button => {
    button.addEventListener('click', () => {
      const optionId = button.getAttribute('data-overkapping-screen-minus');
      const input = getOverkappingScreenQtyInput(optionId);
      setOverkappingScreenQty(optionId, toPositiveInt(input?.value) - 1);
    });
  });

  group.querySelectorAll('[data-overkapping-screen-plus]').forEach(button => {
    button.addEventListener('click', () => {
      const optionId = button.getAttribute('data-overkapping-screen-plus');
      const input = getOverkappingScreenQtyInput(optionId);
      setOverkappingScreenQty(optionId, toPositiveInt(input?.value) + 1);
    });
  });

  group.querySelectorAll('[data-overkapping-screen-qty]').forEach(input => {
    input.addEventListener('input', updateOptionUI);
    input.addEventListener('change', updateOptionUI);
  });

  group.style.display = '';
  return true;
}

function setupOverkappingAccessoryImages(product) {
  const wrap = $('overkappingAccessoryImages');
  if (!wrap) return;

  if (!isMainOverkappingProduct(product)) {
    wrap.style.display = 'none';
    wrap.innerHTML = '';
    return;
  }

  wrap.innerHTML = OVERKAPPING_ACCESSORY_IMAGES.map(item => `
    <div class="overkapping-accessory-thumb">
      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.label)}" loading="lazy">
      <span>${escapeHtml(item.label)}</span>
    </div>
  `).join('');
  wrap.style.display = '';
}

function updateOptionUI() {
  if (!currentProduct) return;
  updateSaunaAccessoryUI();

  const type = currentProduct.type || '';

  const optInstallPrice = $('optInstallPrice');
  const optInstallRow = $('optInstallRow');
  const optInstall = $('optInstall');
  const optCoverTrapRow = $('optCoverTrapRow');
  const optCoverTrap = $('optCoverTrap');
  const optCoverTrapPrice = $('optCoverTrapPrice');
  const optCoverTrapLabel = document.querySelector('#optCoverTrapRow .opt-label');

  const optCoverliftRow = $('optCoverliftRow');
  const optCoverlift = $('optCoverlift');
  const optCoverliftTotal = $('optCoverliftTotal');
  const optCoverliftLabel = document.querySelector('#optCoverliftRow .opt-label');

  const optCoverlift2Row = $('optCoverlift2Row');
  const optCoverlift2 = $('optCoverlift2');
  const optCoverlift2Total = $('optCoverlift2Total');

  const optMaintRow = $('optMaintRow');
  const optMaint = $('optMaint');
  const optMaintTotal = $('optMaintTotal');
  const optMaintLabel = document.querySelector('#optMaintRow .opt-label');

  const optSwimFiltersetRow = $('optSwimFiltersetRow');
  const optSwimFilterset = $('optSwimFilterset');
  const optSwimFiltersetTotal = $('optSwimFiltersetTotal');

  const optSpaBalancerRow = $('optSpaBalancerRow');
  const optSpaBalancer = $('optSpaBalancer');

  const optDigitalTesterRow = $('optDigitalTesterRow');
  const optDigitalTester = $('optDigitalTester');

  const optWarmtepompRow = $('optWarmtepompRow');
  const optWarmtepompQty = $('optWarmtepompQty');
  const optWarmtepompTotal = $('optWarmtepompTotal');

  const optBarrelStoveGroup = $('optBarrelStoveGroup');
  const optBarrelWoodStoveRow = $('optBarrelWoodStoveRow');
  const optBarrelWoodStove = $('optBarrelWoodStove');
  const optBarrelWoodStoveTotal = $('optBarrelWoodStoveTotal');

  const optBarrelElectricHeaterRow = $('optBarrelElectricHeaterRow');
  const optBarrelElectricHeater = $('optBarrelElectricHeater');
  const optBarrelElectricHeaterTotal = $('optBarrelElectricHeaterTotal');

  const optBarrelHuumDropRow = $('optBarrelHuumDropRow');
  const optBarrelHuumDrop = $('optBarrelHuumDrop');
  const optBarrelHuumDropTotal = $('optBarrelHuumDropTotal');

  const optBarrelHarviaCilinderRow = $('optBarrelHarviaCilinderRow');
  const optBarrelHarviaCilinder = $('optBarrelHarviaCilinder');
  const optBarrelHarviaCilinderTotal = $('optBarrelHarviaCilinderTotal');

  const optBarrelRoofGroup = $('optBarrelRoofGroup');
  const optBarrelRoofShinglesRow = $('optBarrelRoofShinglesRow');
  const optBarrelRoofShingles = $('optBarrelRoofShingles');
  const optBarrelRoofShinglesLabel = $('optBarrelRoofShinglesLabel');
  const optBarrelRoofShinglesPrice = $('optBarrelRoofShinglesPrice');
  const optBarrelRoofShinglesTotal = $('optBarrelRoofShinglesTotal');
  const optBarrelRoofHeatherRow = $('optBarrelRoofHeatherRow');
  const optBarrelRoofHeather = $('optBarrelRoofHeather');
  const optBarrelRoofHeatherTotal = $('optBarrelRoofHeatherTotal');
  const optBarrelRoofDesignRow = $('optBarrelRoofDesignRow');
  const optBarrelRoofDesign = $('optBarrelRoofDesign');
  const optBarrelRoofDesignTotal = $('optBarrelRoofDesignTotal');

  const optBarrelInfraredModuleRow = $('optBarrelInfraredModuleRow');
  const optBarrelInfraredModuleQty = $('optBarrelInfraredModuleQty');
  const optBarrelInfraredModuleTotal = $('optBarrelInfraredModuleTotal');

  const tProduct = $('optProductTotal');
  const tOptions = $('optOptionsTotal');
  const tGrand = $('optGrandTotal');

  const fixedPackageLines = window.SunspaShowroomModels.getPackageLines(currentProduct, Boolean(window.SunspaI18n?.isFrench?.()));
  const fixedPackage = fixedPackageLines.length > 0;
  const fixedPackageBlock = $('showroomFixedPackage');
  if (fixedPackageBlock) {
    fixedPackageBlock.hidden = !fixedPackage;
    $('showroomFixedPackageHeading').textContent = window.SunspaI18n?.isFrench?.()
      ? 'Inclus dans le prix du modèle d’exposition' : 'Inbegrepen in de showroomprijs';
    $('showroomFixedPackageLines').innerHTML = fixedPackageLines.map(line =>
      `<div class="totals-row"><span>${escapeHtml(line.label)}</span><strong>${escapeHtml(euro(line.price))}</strong></div>`
    ).join('');
  }

  const inst = installCost(type);
  const productPriceValue = getCurrentProductPriceValue();

  if (optInstallPrice) optInstallPrice.textContent = euro(inst);
  const manualInstallation = requiresManualInstallationPrice();
  const missingInstallation = manualInstallation && getManualInstallationPrice() === null;
  if (optInstallRow) optInstallRow.style.display = !fixedPackage && inst > 0 && !manualInstallation ? '' : 'none';
  if ($('customInstallationRow')) $('customInstallationRow').hidden = !manualInstallation;
  if ($('customInstallationPrice')) {
    $('customInstallationPrice').required = manualInstallation;
    $('customInstallationPrice').disabled = !manualInstallation;
  }
  const infraredInstallation = needsInfraredInstallationFloor();
  if ($('infraredInstallationRow')) $('infraredInstallationRow').hidden = !infraredInstallation;
  if ($('infraredInstallationFloor')) {
    $('infraredInstallationFloor').required = infraredInstallation;
    $('infraredInstallationFloor').disabled = !infraredInstallation;
  }
  syncProductPriceDisplay();

  const allowExtraOptions = extraOptionsAllowed(type);
  const bullfrog = isBullfrogProduct(currentProduct);
  const allowCoverlift = (allowExtraOptions || bullfrog) && !isRoundSpaWithoutCoverlift(currentProduct);
  const swim = isSwimspa(type);
  const spaOrSwimspa = allowExtraOptions;
  const roofFinishOptions = getRoofFinishOptions(currentProduct);
  const barrelSauna = isBarrelSauna(type);
  const sauna = isSauna(type);
  const canopyInfraredBarrel = isCanopyInfraredBarrel(currentProduct);
  const availableSaunaHeaterIds = getAvailableSaunaHeaterIds(currentProduct);
  const showStoveGroup = !fixedPackage && saunaHeaterOptionsAllowed(currentProduct);
  const showroomHeaterNote = $('showroomHeaterNote');
  if (showroomHeaterNote) {
    const offer = currentProduct?.showroomOffer;
    showroomHeaterNote.hidden = !offer?.configurableHeater;
    if (offer?.configurableHeater) {
      const price = euro(offer.total);
      showroomHeaterNote.textContent = window.SunspaI18n?.isFrench?.()
        ? `${price} avec le poêle ${offer.configurableHeater.defaultLabel} et montage ; le prix s'ajuste selon le poêle choisi.`
        : `${price} inclusief ${offer.configurableHeater.defaultLabel} en montage; het prijsverschil met een andere kachel wordt automatisch verrekend.`;
    }
  }
  const showElectricHeater = availableSaunaHeaterIds.includes('electric');
  const showWoodStove = availableSaunaHeaterIds.includes('wood');
  const showHuumDrop = availableSaunaHeaterIds.includes('huum-drop');
  const showHarviaCilinder = availableSaunaHeaterIds.includes('harvia-cilinder');
  const showRoofGroup = !fixedPackage && roofFinishOptions.showRoofGroup;
  const showAllRoofOptions = !fixedPackage && roofFinishOptions.showAllRoofOptions;
  const showInfraredModule = barrelSauna && !canopyInfraredBarrel;

  if (optInstall) optInstall.disabled = !bullfrog;
  if (optInstallRow) optInstallRow.classList.toggle('opt-disabled', !bullfrog);

  if (optCoverTrapRow) optCoverTrapRow.style.display = (allowExtraOptions || bullfrog) ? '' : 'none';
  if (optCoverTrap) optCoverTrap.disabled = !bullfrog;
  if (optCoverTrapRow) optCoverTrapRow.classList.toggle('opt-disabled', !bullfrog);
  if (optCoverTrapLabel) optCoverTrapLabel.textContent = bullfrog ? 'Cover & trap Bullfrog' : 'Cover & trap inclusief';
  if (optCoverTrapPrice) optCoverTrapPrice.textContent = bullfrog ? euro(PRICES.bullfrog_cover_trap_unit) : '';
  if (optCoverliftRow) optCoverliftRow.style.display = allowCoverlift ? '' : 'none';
  if (optCoverliftLabel) optCoverliftLabel.textContent = bullfrog ? 'Coverlift beugel' : 'Coverlift';
  if (optMaintRow) optMaintRow.style.display = (allowExtraOptions || bullfrog) ? '' : 'none';
  if (optMaintLabel) optMaintLabel.innerHTML = bullfrog ? 'Onderhoudspakket + filter' : 'Onderhouds<br>pakket';
  if (optSpaBalancerRow) optSpaBalancerRow.style.display = spaOrSwimspa ? '' : 'none';
  if (optDigitalTesterRow) optDigitalTesterRow.style.display = spaOrSwimspa ? '' : 'none';

  if (optCoverlift2Row) optCoverlift2Row.style.display = swim ? '' : 'none';
  if (optSwimFiltersetRow) optSwimFiltersetRow.style.display = swim ? '' : 'none';
  if (optWarmtepompRow) optWarmtepompRow.style.display = spaOrSwimspa ? '' : 'none';

  if (!allowCoverlift && optCoverlift) optCoverlift.checked = false;
  if (!allowExtraOptions && !bullfrog && optMaint) optMaint.checked = false;
  if (!spaOrSwimspa && optSpaBalancer) optSpaBalancer.checked = false;
  if (!spaOrSwimspa && optDigitalTester) optDigitalTester.checked = false;
  if (!swim && optCoverlift2) optCoverlift2.checked = false;
  if (!swim && optSwimFilterset) optSwimFilterset.checked = false;
  if (!spaOrSwimspa && optWarmtepompQty) optWarmtepompQty.value = '0';

  if (optBarrelStoveGroup) optBarrelStoveGroup.style.display = showStoveGroup ? '' : 'none';
  if (optBarrelWoodStoveRow) optBarrelWoodStoveRow.style.display = showWoodStove ? '' : 'none';
  if (optBarrelElectricHeaterRow) optBarrelElectricHeaterRow.style.display = showElectricHeater ? '' : 'none';
  if (optBarrelHuumDropRow) optBarrelHuumDropRow.style.display = showHuumDrop ? '' : 'none';
  if (optBarrelHarviaCilinderRow) optBarrelHarviaCilinderRow.style.display = showHarviaCilinder ? '' : 'none';
  document.querySelectorAll('[data-barrel-stove]').forEach(row => {
    row.style.display = showStoveGroup && availableSaunaHeaterIds.includes(row.dataset.heaterId) ? '' : 'none';
    const pack = currentProduct?.showroomOffer?.configurableHeater;
    const price = row.querySelector('.opt-price');
    const heater = SAUNA_HEATER_OPTIONS[row.dataset.heaterId];
    if (price && pack && heater) {
      if (!price.dataset.cataloguePrice) price.dataset.cataloguePrice = price.textContent;
      const difference = roundCurrency(heater.price - pack.defaultPrice);
      price.textContent = difference === 0
        ? (window.SunspaI18n?.isFrench?.() ? 'Inclus' : 'Inbegrepen')
        : (difference < 0 ? '− ' : '+ ') + euro(Math.abs(difference));
    } else if (price?.dataset.cataloguePrice) {
      price.textContent = price.dataset.cataloguePrice;
      delete price.dataset.cataloguePrice;
    }
  });

  if (optBarrelRoofGroup) optBarrelRoofGroup.style.display = showRoofGroup ? '' : 'none';
  if (optBarrelRoofShinglesRow) optBarrelRoofShinglesRow.style.display = showRoofGroup ? '' : 'none';
  if (optBarrelRoofShinglesLabel) optBarrelRoofShinglesLabel.textContent = roofFinishOptions.shingles.label;
  if (optBarrelRoofShinglesPrice) optBarrelRoofShinglesPrice.textContent = euro(roofFinishOptions.shingles.price);
  if (optBarrelRoofHeatherRow) optBarrelRoofHeatherRow.style.display = showAllRoofOptions ? '' : 'none';
  if (optBarrelRoofDesignRow) optBarrelRoofDesignRow.style.display = showAllRoofOptions ? '' : 'none';
  if (optBarrelInfraredModuleRow) optBarrelInfraredModuleRow.style.display = showInfraredModule ? '' : 'none';

  document.querySelectorAll('input[name="barrelStove"]').forEach(input => {
    if (!availableSaunaHeaterIds.includes(input.value)) input.checked = false;
  });
  if (!showRoofGroup && optBarrelRoofShingles) optBarrelRoofShingles.checked = false;
  if (!showAllRoofOptions && optBarrelRoofHeather) optBarrelRoofHeather.checked = false;
  if (!showAllRoofOptions && optBarrelRoofDesign) optBarrelRoofDesign.checked = false;
  if (!showInfraredModule && optBarrelInfraredModuleQty) optBarrelInfraredModuleQty.value = '0';

  const warmtepompQty = spaOrSwimspa ? toPositiveInt(optWarmtepompQty?.value) : 0;
  if (optWarmtepompQty && String(warmtepompQty) !== String(optWarmtepompQty.value)) {
    optWarmtepompQty.value = String(warmtepompQty);
  }

  const barrelInfraredModuleQty = showInfraredModule ? toPositiveInt(optBarrelInfraredModuleQty?.value) : 0;
  if (optBarrelInfraredModuleQty && String(barrelInfraredModuleQty) !== String(optBarrelInfraredModuleQty.value)) {
    optBarrelInfraredModuleQty.value = String(barrelInfraredModuleQty);
  }
  if (optBarrelInfraredModuleRow) {
    optBarrelInfraredModuleRow.classList.toggle('is-active', barrelInfraredModuleQty > 0);
  }

  currentOverkappingScreenOptions.forEach(option => {
    const input = getOverkappingScreenQtyInput(option.id);
    if (!input) return;
    setNumberInputValue(input, input.value);
  });

  enforceShowroomPackage();

  const installLine = (!fixedPackage && inst > 0 && (!bullfrog || optInstall?.checked)) ? inst : 0;
  const coverliftLine = (allowCoverlift && optCoverlift?.checked) ? PRICES.coverlift_unit : 0;
  const bullfrogCoverTrapLine = (bullfrog && optCoverTrap?.checked) ? PRICES.bullfrog_cover_trap_unit : 0;
  const coverlift2Line = (swim && optCoverlift2?.checked) ? PRICES.coverlift_unit : 0;
  const maintLine = ((allowExtraOptions || bullfrog) && optMaint?.checked) ? PRICES.maintenance_unit : 0;
  const spaBalancerLine = (spaOrSwimspa && optSpaBalancer?.checked) ? PRICES.spa_balancer_package_unit : 0;
  const digitalTesterLine = (spaOrSwimspa && optDigitalTester?.checked) ? PRICES.digital_tester_unit : 0;
  const swimFiltersetLine = (swim && optSwimFilterset?.checked) ? PRICES.swim_filterset_unit : 0;
  const warmtepompLine = warmtepompQty * PRICES.warmtepomp_unit;
  const overkappingScreenLine = isQuantityVariantProduct(currentProduct) ? 0 : getOverkappingScreenTotal();

  const selectedSaunaHeater = showStoveGroup ? getSelectedSaunaHeater() : null;
  const saunaHeaterLine = selectedSaunaHeater?.price || 0;
  const barrelRoofShinglesLine = (showRoofGroup && optBarrelRoofShingles?.checked) ? roofFinishOptions.shingles.price : 0;
  const barrelRoofHeatherLine = (showAllRoofOptions && optBarrelRoofHeather?.checked) ? PRICES.barrel_roof_heather_unit : 0;
  const barrelRoofDesignLine = (showAllRoofOptions && optBarrelRoofDesign?.checked) ? PRICES.barrel_roof_design_unit : 0;
  const barrelInfraredModuleLine = barrelInfraredModuleQty * PRICES.barrel_infrared_module_unit;

  if (optCoverliftTotal) optCoverliftTotal.textContent = euro(coverliftLine);
  if (optCoverlift2Total) optCoverlift2Total.textContent = euro(coverlift2Line);
  if (optMaintTotal) optMaintTotal.textContent = euro(maintLine);
  if (optSwimFiltersetTotal) optSwimFiltersetTotal.textContent = euro(swimFiltersetLine);
  if (optWarmtepompTotal) optWarmtepompTotal.textContent = euro(warmtepompLine);
  if (optBarrelWoodStoveTotal) optBarrelWoodStoveTotal.textContent = euro(saunaHeaterLine);
  if (optBarrelElectricHeaterTotal) optBarrelElectricHeaterTotal.textContent = euro(saunaHeaterLine);
  if (optBarrelHuumDropTotal) optBarrelHuumDropTotal.textContent = euro(saunaHeaterLine);
  if (optBarrelHarviaCilinderTotal) optBarrelHarviaCilinderTotal.textContent = euro(saunaHeaterLine);
  if (optBarrelRoofShinglesTotal) optBarrelRoofShinglesTotal.textContent = euro(barrelRoofShinglesLine);
  if (optBarrelRoofHeatherTotal) optBarrelRoofHeatherTotal.textContent = euro(barrelRoofHeatherLine);
  if (optBarrelRoofDesignTotal) optBarrelRoofDesignTotal.textContent = euro(barrelRoofDesignLine);
  if (optBarrelInfraredModuleTotal) optBarrelInfraredModuleTotal.textContent = euro(barrelInfraredModuleLine);

  const optionsTotal =
    fixedPackageLines.reduce((sum, line) => sum + line.price, 0) +
    installLine +
    bullfrogCoverTrapLine +
    coverliftLine +
    coverlift2Line +
    maintLine +
    spaBalancerLine +
    digitalTesterLine +
    swimFiltersetLine +
    warmtepompLine +
    overkappingScreenLine +
    saunaHeaterLine +
    barrelRoofShinglesLine +
    barrelRoofHeatherLine +
    barrelRoofDesignLine +
    barrelInfraredModuleLine +
    getSelectedSaunaAccessoryLines().reduce((total, line) => total + line.price, 0);

  const showroom = showroomPricing();
  const grand = roundCurrency(productPriceValue + optionsTotal - (showroom?.discount || 0));
  if ($('showroomDiscountRow')) $('showroomDiscountRow').hidden = !showroom || Boolean(currentProduct?.showroomOffer?.pickupOnly);
  if ($('showroomDiscountTotal')) $('showroomDiscountTotal').textContent = showroom ? `− ${euro(showroom.discount)}` : '';

  if (tProduct) tProduct.textContent = euro(productPriceValue);
  if (tOptions) tOptions.textContent = euro(optionsTotal);
  if (tGrand) tGrand.textContent = euro(grand) + (missingInstallation ? ' + montage' : '');
}

function wireOptionHandlers() {
  if (optionHandlersWired) return;
  optionHandlersWired = true;

  const optMaint = $('optMaint');
  const optSpaBalancer = $('optSpaBalancer');

  optMaint?.addEventListener('change', () => {
    if (!optMaint.checked) return;
    if (optSpaBalancer) optSpaBalancer.checked = false;
  }, true);

  optSpaBalancer?.addEventListener('change', () => {
    if (optSpaBalancer.checked && optMaint) optMaint.checked = false;
  }, true);

  const ids = [
    ...SAUNA_ACCESSORIES.map(option => option.id),
    'optInstall',
    'customInstallationPrice',
    'infraredInstallationFloor',
    'optCoverTrap',
    'optCoverlift',
    'optCoverlift2',
    'optMaint',
    'optSpaBalancer',
    'optDigitalTester',
    'optSwimFilterset',
    'optWarmtepompQty',
    'optBarrelWoodStove',
    'optBarrelElectricHeater',
    'optBarrelVega35',
    'optBarrelVega45',
    'optBarrelKip45',
    'optBarrelKip60',
    'optBarrelDelta36',
    'optBarrelVega60',
    'optBarrelSawoTower',
    'optBarrelHuumDrop',
    'optBarrelHarviaCilinder',
    'optBarrelHarviaCilinder70',
    'optBarrelHarviaM3',
    'optBarrelHarviaLinear16',
    'optBarrelRoofShingles',
    'optBarrelRoofHeather',
    'optBarrelRoofDesign',
    'optBarrelInfraredModuleQty'
  ];

  ids.forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', updateOptionUI);
    el.addEventListener('change', updateOptionUI);
  });

  const optWarmtepompMinus = $('optWarmtepompMinus');
  const optWarmtepompPlus = $('optWarmtepompPlus');
  const optWarmtepompQty = $('optWarmtepompQty');
  const optBarrelInfraredModuleMinus = $('optBarrelInfraredModuleMinus');
  const optBarrelInfraredModulePlus = $('optBarrelInfraredModulePlus');
  const optBarrelInfraredModuleQty = $('optBarrelInfraredModuleQty');

  if (optWarmtepompMinus && optWarmtepompQty) {
    optWarmtepompMinus.addEventListener('click', () => {
      const current = toPositiveInt(optWarmtepompQty.value);
      setNumberInputValue(optWarmtepompQty, current - 1);
      updateOptionUI();
    });
  }

  if (optWarmtepompPlus && optWarmtepompQty) {
    optWarmtepompPlus.addEventListener('click', () => {
      const current = toPositiveInt(optWarmtepompQty.value);
      setNumberInputValue(optWarmtepompQty, current + 1);
      updateOptionUI();
    });
  }

  if (optBarrelInfraredModuleMinus && optBarrelInfraredModuleQty) {
    optBarrelInfraredModuleMinus.addEventListener('click', () => {
      const current = toPositiveInt(optBarrelInfraredModuleQty.value);
      setNumberInputValue(optBarrelInfraredModuleQty, current - 1);
      updateOptionUI();
    });
  }

  if (optBarrelInfraredModulePlus && optBarrelInfraredModuleQty) {
    optBarrelInfraredModulePlus.addEventListener('click', () => {
      const current = toPositiveInt(optBarrelInfraredModuleQty.value);
      setNumberInputValue(optBarrelInfraredModuleQty, current + 1);
      updateOptionUI();
    });
  }
}

function getSelectedOfferLines({ forFrenchPrint = false } = {}) {
  if (!currentProduct) return [];
  enforceShowroomPackage();

  const type = currentProduct.type || '';
  const lines = [];
  const bullfrog = isBullfrogProduct(currentProduct);
  const allowCoverlift = (extraOptionsAllowed(type) || bullfrog) && !isRoundSpaWithoutCoverlift(currentProduct);
  const spaOrSwimspa = extraOptionsAllowed(type);
  const canopyInfraredBarrel = isCanopyInfraredBarrel(currentProduct);
  const showSpaColors = hasSpaColorOptions(type);
  const quantityVariantProduct = isQuantityVariantProduct(currentProduct);
  const innerColor = showSpaColors ? ($('spaInnerColor')?.value || '') : '';
  const cabinetColor = showSpaColors ? ($('spaCabinetColor')?.value || '') : '';

  const localize = value => forFrenchPrint ? (window.SunspaI18n?.t?.(value) || value) : value;
  let productLabel = escapeHtml(localize(currentProduct.title || (forFrenchPrint ? 'Produit' : 'Product')));
  const productDimensions = String(
    getSpecValue(selectedVariant, 'Afmeting') || getSpecValue(selectedVariant, 'Afmetingen') ||
    (selectedVariant?.label && /^afmeting(?:en)?$/i.test(getVariantLabel(currentProduct)) ? selectedVariant.label : '') ||
    getSpecValue(currentProduct, 'Afmeting') || getSpecValue(currentProduct, 'Afmetingen') || ''
  ).trim();
  if (productDimensions) productLabel += ` — ${escapeHtml(forFrenchPrint ? productDimensions.replace(/\s*[xX×]\s*(?=\d)/g, ' × ') : productDimensions)}`;
  const detailParts = [];

  if (selectedVariant?.label && selectedVariant.label !== productDimensions) {
    detailParts.push(`${localize(getVariantLabel(currentProduct))}${forFrenchPrint ? ' : ' : ': '}${localize(selectedVariant.label)}`);
  }

  if (innerColor) detailParts.push(`${innerColor}`);
  if (cabinetColor) detailParts.push(`${cabinetColor}`);

  if (detailParts.length) {
    productLabel += ` <span style="font-weight:400;color:#475569;">(${escapeHtml(detailParts.join(' - '))})</span>`;
  }

  if (!quantityVariantProduct) {
    const baseProductPrice = getCurrentProductBasePriceValue();
    const action = getProductAction(currentProduct, baseProductPrice);

    lines.push({
      label: productLabel,
      price: action?.originalPrice ?? baseProductPrice,
      is_html: true
    });

    if (action) {
      lines.push({
        label: [productActionLabel(currentProduct), productActionConditions(currentProduct)].filter(Boolean).join(' — '),
        price: -action.discount
      });
    }
  }

  lines.push(...getOverkappingScreenOfferLines());
  lines.push(...getSelectedSaunaAccessoryLines());

  const fixedPackageLines = window.SunspaShowroomModels.getPackageLines(currentProduct, Boolean(window.SunspaI18n?.isFrench?.()));
  const fixedPackage = fixedPackageLines.length > 0;
  const installation = installCost(type);
  lines.push(...fixedPackageLines);

  if (!fixedPackage && (installation > 0 || (requiresManualInstallationPrice() && getManualInstallationPrice() !== null)) && (!bullfrog || $('optInstall')?.checked)) {
    lines.push({
      label: getInfraredInstallationFloor()
        ? `Levering & installatie — ${getInfraredInstallationFloor() === 'verdieping' ? 'Verdieping' : 'Gelijkvloers'}`
        : 'Levering & installatie',
      price: installation
    });
  }

  if (extraOptionsAllowed(type) && !bullfrog) {
    lines.push({
      label: 'Cover & trap inclusief',
      price: 0
    });
  }

  if (bullfrog && $('optCoverTrap')?.checked) {
    lines.push({
      label: 'Cover & trap Bullfrog',
      price: PRICES.bullfrog_cover_trap_unit
    });
  }

  if ($('optCoverlift')?.checked && allowCoverlift) {
    lines.push({ label: bullfrog ? 'Coverlift beugel' : 'Coverlift', price: PRICES.coverlift_unit });
  }

  if ($('optCoverlift2')?.checked && isSwimspa(type)) {
    lines.push({ label: '2e Coverlift', price: PRICES.coverlift_unit });
  }

  if ($('optMaint')?.checked && (extraOptionsAllowed(type) || bullfrog)) {
    const maintenanceLabel = bullfrog
      ? 'Onderhoudspakket + filter'
      : (window.SunspaI18n?.isFrench?.() ? "Kit d'entretien" : 'Onderhoudspakket');
    lines.push({ label: maintenanceLabel, price: PRICES.maintenance_unit });
  }

  if ($('optSpaBalancer')?.checked && spaOrSwimspa) {
    lines.push({ label: 'Spa Balancer pakket + Ultrashock (incl. pH-producten & testers)', price: PRICES.spa_balancer_package_unit });
  }

  if ($('optDigitalTester')?.checked && spaOrSwimspa) {
    lines.push({ label: 'Digitale meter', price: PRICES.digital_tester_unit });
  }

  if ($('optSwimFilterset')?.checked && isSwimspa(type)) {
    lines.push({ label: 'Filterset (zwemspa)', price: PRICES.swim_filterset_unit });
  }

  const warmtepompQty = spaOrSwimspa ? toPositiveInt($('optWarmtepompQty')?.value) : 0;
  if (warmtepompQty > 0) {
    lines.push({
      label: `Warmtepomp incl. afstelling x ${warmtepompQty}`,
      price: warmtepompQty * PRICES.warmtepomp_unit
    });
  }

  const selectedSaunaHeater = !fixedPackage && saunaHeaterOptionsAllowed(currentProduct) ? getSelectedSaunaHeater() : null;
  if (selectedSaunaHeater) {
    const heaterLabel = forFrenchPrint ? frenchQuoteLineLabel(selectedSaunaHeater.label) : selectedSaunaHeater.label;
    const heaterNote = forFrenchPrint ? frenchQuoteLineLabel(selectedSaunaHeater.note || '') : selectedSaunaHeater.note;
    lines.push({
      label: heaterNote
        ? `${heaterLabel}<br><span style="font-size:12px;color:#475569;">${heaterNote}</span>`
        : heaterLabel,
      price: selectedSaunaHeater.price,
      is_html: Boolean(selectedSaunaHeater.note)
    });
  }

  const roofFinishOptions = getRoofFinishOptions(currentProduct);
  const showRoofGroup = !fixedPackage && roofFinishOptions.showRoofGroup;
  const showAllRoofOptions = !fixedPackage && roofFinishOptions.showAllRoofOptions;

  if ($('optBarrelRoofShingles')?.checked && showRoofGroup) {
    lines.push({ label: roofFinishOptions.shingles.label, price: roofFinishOptions.shingles.price });
  }

  if ($('optBarrelRoofHeather')?.checked && showAllRoofOptions) {
    lines.push({ label: 'Heidedak', price: PRICES.barrel_roof_heather_unit });
  }

  if ($('optBarrelRoofDesign')?.checked && showAllRoofOptions) {
    lines.push({ label: 'Design dak', price: PRICES.barrel_roof_design_unit });
  }

  const barrelInfraredModuleQty = (isBarrelSauna(type) && !canopyInfraredBarrel) ? toPositiveInt($('optBarrelInfraredModuleQty')?.value) : 0;
  if (barrelInfraredModuleQty > 0) {
    lines.push({
      label: `Infrarood module x ${barrelInfraredModuleQty}`,
      price: barrelInfraredModuleQty * PRICES.barrel_infrared_module_unit
    });
  }

  const showroom = showroomPricing();
  const pickup = window.SunspaShowroomModels.getPickupLabel(currentProduct);
  if (pickup) lines.push({ label: pickup, price: 0 });
  else if (showroom) lines.push({ label: 'Showroomkorting', price: -showroom.discount });
  if ($('optPralines')?.checked) {
    lines.push({ label: 'pralines', price: 0 });
  }
  return lines;
}

function printProductFiche(p) {
  const win = window.open('', '_blank');
  if (!win) return;

  const specs = getVisibleSpecs(p).map(s =>
    `<tr><td><strong>${escapeHtml(s.label)}</strong></td><td>${escapeHtml(s.value)}</td></tr>`
  ).join('');

  const img = p.image
    ? `<img src="${escapeHtml(p.image)}" style="width:100%;max-width:760px;border:1px solid #ddd;border-radius:12px;margin:10px 0">`
    : '';

  win.document.write(`
    <html>
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(p.title || 'Product')}</title>
        <style>
          body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial;margin:24px;color:#111}
          h1{margin:0 0 6px 0}
          .meta{color:#333;margin:0 0 10px 0}
          table{width:100%;border-collapse:collapse;margin-top:12px}
          td{border-bottom:1px solid #eee;padding:8px 0;vertical-align:top}
          td:first-child{width:220px}
        </style>
      </head>
      <body>
        <h1>${escapeHtml(p.title || '')}</h1>
        <div class="meta">
          Type: ${escapeHtml(p.type || '—')}<br>
          Prijs: ${displayPrice(p)}
        </div>
        ${img}
        <table>${specs}</table>
        <script>window.onload=()=>window.print();</script>
      </body>
    </html>
  `);

  win.document.close();
  translatePrintWindow(win);
}

function getTermsHtml(type, validUntil) {
  const terms = [];
  const french = window.SunspaI18n?.isFrench?.();

  terms.push(french
    ? `<li>Les prix s'entendent hors frais de grue, sauf mention contraire.<br>
  La livraison et l’installation se font selon les conditions convenues (passage suffisamment large, absence d’obstacles et aide sur place).<br>
  Conditions de paiement : acompte de 10 % à la commande, solde au plus tard une semaine avant la livraison.</li>`
    : `<li>Prijzen zijn exclusief kraankosten tenzij anders vermeld.<br>
  Levering & plaatsing volgens afgesproken voorwaarden (voldoende doorgang, geen obstakels & hulp)<br>
  Betalingsvoorwaarden: 10% voorschot bij bestelling, restbedrag uiterlijk één week vóór levering.</li>`);

  if (isJacuzzi(type) || isSwimspa(type)) {
    terms.push(french ? `
      <li>
        Sunspa Benelux accorde une garantie de 5 ans sur la cuve,
        de 2 ans sur les pièces techniques et électroniques
        et d’un an sur le système UV, à compter de la date de livraison.
      </li>
    ` : `
      <li>
        Sunspa Benelux verleent een garantie van 5 jaar op de kuip,
        2 jaar op de technische en elektronische onderdelen
        en 1 jaar op de UV vanaf de datum van levering.
      </li>
    `);
  } else if (isInfrared(type)) {
    terms.push(french ? `
      <li>
        Sunspa Benelux accorde une garantie de 20 ans sur les émetteurs à spectre complet
        et de 2 ans sur les pièces techniques et électroniques à compter de la date de livraison.
        Les émetteurs doivent toujours être remplacés par le client lui-même,
        y compris pendant la période de garantie.
      </li>
    ` : `
      <li>
        Sunspa Benelux verleent een garantie van 20 jaar op de full spectrum stralers
        en 2 jaar op de technische en elektronische onderdelen vanaf de dag van levering.
        Stralers dienen altijd door de klant zelf vervangen te worden,
        ook tijdens de garantieperiode.
      </li>
    `);
  } else if (isSauna(type) || isBarrelSauna(type)) {
    terms.push(french ? `
      <li>
        Sunspa Benelux accorde une garantie de 2 ans sur les pièces techniques et électroniques
        à compter de la date de livraison. Pour des raisons logistiques, les matériaux d'emballage ne peuvent pas être repris.
      </li>
    ` : `
      <li>
        Sunspa Benelux verleent een garantie van 2 jaar op de technische en elektronische onderdelen
        vanaf de datum van levering. Door logistieke reden kan het inpakmateriaal niet terug meegenomen worden.
      </li>
    `);
  }

  terms.push(french
    ? `<li><strong>Garantie : usage professionnel</strong><br>
    L’appareil sera utilisé à des fins professionnelles (location). Par conséquent, le service gratuit de deux ans ne s’applique plus.<br>
    En cas de panne, des frais de déplacement seront systématiquement facturés.</li>`
    : `<li><strong>Garantie: Professioneel gebruik</strong><br>
    Het toestel zal gebruikt worden op professioneel vlak (verhuur). Hierdoor vervalt onze 2 jaar gratis service.<br>
    Bij storingen zullen steeds voorrijkosten worden aangerekend.</li>`);

  return terms.join('');
}

function normalizeSchemaText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function productMatchesSchemaModel(product, models) {
  const haystack = normalizeSchemaText(`${product?.title || ''} ${product?.id || ''}`);
  return models.some(model => haystack.includes(normalizeSchemaText(model)));
}

function getElectricalSchemaMatch(product) {
  if (!product || (!isJacuzzi(product.type) && !isSwimspa(product.type))) return null;

  const brand = normalizeSchemaText(getMerk(product));
  const title = normalizeSchemaText(product.title);

  if (brand.includes('vogue') || title.includes('vogue')) {
    return { sectionKey: 'vogue spa', summaryKey: 'alle modellen' };
  }

  const matches = [
    {
      sectionKey: 'sunspa spa',
      summaryKey: 'marbella marrakech milano monaco new york nice san marino',
      models: ['Marbella', 'Marrakech', 'Milano', 'Monaco', 'New York', 'Nice', 'San Marino']
    },
    {
      sectionKey: 'sunspa spa',
      summaryKey: 'lima london napoli orlando palermo tenerife san diego vancouver',
      models: ['Lima', 'London', 'Napoli', 'Orlando', 'Palermo', 'Tenerife', 'San Diego', 'Vancouver']
    },
    {
      sectionKey: 'sunspa spa',
      summaryKey: 'lyon palm springs roma',
      models: ['Lyon', 'Palm Springs', 'Roma']
    },
    {
      sectionKey: 'sunspa zwemspa',
      summaryKey: 'silverline pluto mississippi goldline mars pacific calgary merkur everglade',
      models: ['Silverline', 'Pluto', 'Mississippi', 'Goldline', 'Mars', 'Pacific', 'Calgary', 'Merkur', 'Everglade'],
      swimspaOnly: true
    },
    {
      sectionKey: 'sunspa zwemspa',
      summaryKey: 'alicante catana standaard catana platinum jupiter saturn galaxy milkyway',
      models: ['Alicante', 'Catana Standaard', 'Catana Platinum', 'Jupiter', 'Saturn', 'Galaxy', 'Milkyway'],
      swimspaOnly: true
    },
    {
      sectionKey: 'myspa spa',
      summaryKey: 'nashville boston',
      models: ['Nashville', 'Boston']
    },
    {
      sectionKey: 'myspa spa',
      summaryKey: 'colorado double dutch houston lake city quebec',
      models: ['Colorado', 'Double Dutch', 'Houston', 'Lake City', 'Quebec']
    },
    {
      sectionKey: 'myspa spa',
      summaryKey: 'grand canyon seattle',
      models: ['Grand Canyon', 'Seattle']
    },
    {
      sectionKey: 'overige spa',
      summaryKey: 'promotie',
      models: ['Plug and Play', 'Plug and play', 'Promotie', 'DELight', 'Delight']
    }
  ];

  const exactMatch = matches.find(match => {
    if (match.swimspaOnly && !isSwimspa(product.type)) return false;
    if (!match.swimspaOnly && isSwimspa(product.type) && !normalizeSchemaText(match.sectionKey).includes('zwemspa')) return false;
    return productMatchesSchemaModel(product, match.models);
  });

  if (exactMatch) return exactMatch;

  if (isJacuzzi(product.type)) {
    return { sectionKey: 'overige spa', summaryKey: 'promotie' };
  }

  return null;
}

function findElectricalDetails(doc, match) {
  const sectionTitle = Array.from(doc.querySelectorAll('.accordion_title'))
    .find(title => normalizeSchemaText(title.textContent).includes(normalizeSchemaText(match.sectionKey)));

  const accordion = sectionTitle?.nextElementSibling;
  if (!accordion) return null;

  const details = Array.from(accordion.querySelectorAll('details'));
  return details.find(item => {
    const summary = item.querySelector('summary');
    return normalizeSchemaText(summary?.textContent).includes(normalizeSchemaText(match.summaryKey));
  }) || null;
}

function cleanElectricalContentHtml(html) {
  const template = document.createElement('template');
  template.innerHTML = html;

  template.content.querySelectorAll('script, style, iframe, object, embed, link').forEach(el => el.remove());
  template.content.querySelectorAll('*').forEach(el => {
    Array.from(el.attributes).forEach(attr => {
      if (attr.name.toLowerCase().startsWith('on')) el.removeAttribute(attr.name);
    });
  });

  return template.innerHTML;
}

function translateElectricalContentHtml(html) {
  if (!window.SunspaI18n?.isFrench?.()) return html;

  return String(html || '')
    .replace(/Stroomschema indien elektrische kachel 8-9 kW:/g, 'Schéma électrique avec poêle électrique 8-9 kW :')
    .replace(/Voor het spa gedeelte:/g, 'Pour la partie spa :')
    .replace(/Voor het zwemgedeelte:/g, 'Pour la partie nage :')
    .replace(/massagepompen/g, 'pompes de massage')
    .replace(/massagepomp/g, 'pompe de massage')
    .replace(/\bOF\b/g, 'OU')
    .replace(/krachtstroom/g, 'courant triphasé')
    .replace(/Krachtstroom/g, 'Courant triphasé')
    .replace(/karakteristiek/g, 'courbe')
    .replace(/nul en aarde/g, 'neutre et terre')
    .replace(/1x fase/g, '1x phase')
    .replace(/2x fase/g, '2x phase')
    .replace(/3x fase/g, '3x phase')
    .replace(/\bfase/g, 'phase')
    .replace(/amp\./g, 'A')
    .replace(/(\d+)\s*A C courbe/g, '$1 A courbe C')
    .replace(/3 x 16 amp/g, '3 x 16 A')
    .replace(/driefase/g, 'triphasé')
    .replace(/(\d+)x (phase|neutre)/g, '$1 × $2')
    .replace(/(phase)(?=\d)/g, '$1 ');
}

function getEliteMassagePumpCount(product) {
  const specs = Array.isArray(product?.specs) ? product.specs : [];
  return specs.filter(spec => /^pomp\s*\d+$/i.test(String(spec?.label || '').trim())).length;
}

function getEliteElectricalSchema(product) {
  if (normalizeSchemaText(product?.merk) !== 'elite') return null;

  const detectedPumpCount = getEliteMassagePumpCount(product);
  const pumpCount = detectedPumpCount >= 3 ? 3 : detectedPumpCount === 2 ? 2 : 1;
  const requirementsByPumpCount = {
    1: `
      1x fase 20 amp. C karakteristiek: (1x fase, 1x nul en aarde)<br>
      OF<br>
      2x fase 16 amp. C karakteristiek: (2x fase, 2x nul en aarde)<br>
      OF<br>
      3x fase 16 amp. C karakteristiek: (3x fase, 1x nul en aarde)
    `,
    2: `
      3x fase 16 amp. C karakteristiek (<em>krachtstroom</em>): (3x fase, 1x nul en aarde)<br>
      OF<br>
      2x fase 16 amp. C karakteristiek: (2x fase, 2x nul en aarde)<br>
      OF<br>
      1x 25 amp. C karakteristiek: (1x fase, 1x nul en aarde)
    `,
    3: `
      3x fase 16 amp. C karakteristiek (<em>krachtstroom</em>): (3x fase, 1x nul en aarde)<br>
      OF<br>
      2x fase 20 amp. C karakteristiek: (2x fase, 2x nul en aarde)
    `
  };
  const label = pumpCount === 1 ? '1 massagepomp' : `${pumpCount} massagepompen`;

  return {
    sectionTitle: window.SunspaI18n?.isFrench?.() ? 'Spas Elite' : "Elite spa's",
    summary: label,
    contentHtml: translateElectricalContentHtml(`<p><strong>${label}:</strong><br>${requirementsByPumpCount[pumpCount]}</p>`)
  };
}

async function getElectricalSchemaForProduct(product) {
  const eliteSchema = getEliteElectricalSchema(product);
  if (eliteSchema) return eliteSchema;

  if (isBarrelSauna(product?.type)) {
    return {
      sectionTitle: 'Barrelsauna',
      summary: window.SunspaI18n?.isFrench?.() ? 'Poêle électrique 8-9 kW' : 'Elektrische kachel 8-9 kW',
      contentHtml: translateElectricalContentHtml(`
        <p>
          <strong>Stroomschema indien elektrische kachel 8-9 kW:</strong><br>
          3 x 16 amp 230V/380V (driefase).
        </p>
      `)
    };
  }

  const match = getElectricalSchemaMatch(product);
  if (!match) return null;

  try {
    const res = await fetch(ELECTRICAL_SCHEMA_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Kan stroom.html niet laden (${res.status})`);

    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const details = findElectricalDetails(doc, match);
    if (!details) return null;

    const sectionTitle = details.closest('.accordion')?.previousElementSibling?.textContent?.trim() || 'Elektrische aansluiting';
    const summary = details.querySelector('summary')?.textContent?.trim() || '';
    const content = details.querySelector('.accordion-content');
    if (!content) return null;

    return {
      sectionTitle,
      summary,
      contentHtml: translateElectricalContentHtml(cleanElectricalContentHtml(content.innerHTML))
    };
  } catch (err) {
    console.warn('Stroomschema kon niet geladen worden voor de offerte.', err);
    return null;
  }
}

function needsInfraredFloorDeliveryNote(product, installationFloor = getInfraredInstallationFloor(product)) {
  if (!product || !isInfrared(product.type) || installationFloor !== 'verdieping') return false;
  const productKey = normalizeSchemaText(`${product.id || ''} ${product.title || ''}`);
  return productKey.includes('130 infrarood sauna') || productKey.includes('160 infrarood sauna');
}

function needsPackagingMaterialNote(product) {
  const type = product?.type;
  return isBarrelSauna(type) || isInfrared(type) || isSauna(type);
}

function getElectricalSchemaPageHtml(schema, product, installationFloor = getInfraredInstallationFloor(product)) {
  const french = window.SunspaI18n?.isFrench?.();
  const deliveryAccess = getSpaDeliveryAccess(product);
  const isBarrelProduct = isBarrelSauna(product?.type);
  const floorDeliveryHtml = needsInfraredFloorDeliveryNote(product, installationFloor)
    ? `
        <div class="delivery-card">
          <h2>${french ? 'ÉTAGE' : 'VERDIEP'}</h2>
          <p class="delivery-card-intro">
            ${french
              ? "Le transporteur dépose le sauna et le client le monte ensuite à l’étage sous sa propre responsabilité."
              : 'Sauna wordt eerst afgezet met transport, klant doet deze op eigen verantwoordelijkheid naar boven'}
          </p>
        </div>
      `
    : '';
  const packagingMaterialHtml = needsPackagingMaterialNote(product)
    ? `
        <div class="delivery-card">
          <h2>${french ? "MATÉRIAUX D'EMBALLAGE" : 'INPAKMATERIAAL'}</h2>
          <p class="delivery-card-intro">
            ${french
              ? "Pour des raisons logistiques, les matériaux d'emballage ne peuvent pas être repris."
              : 'Door logistieke reden, kan het inpakmateriaal niet terug meegenomen worden.'}
          </p>
        </div>
      `
    : '';

  const logo = COMPANY_LOGO_URL
    ? `<img src="${escapeHtml(COMPANY_LOGO_URL)}" alt="${escapeHtml(COMPANY_NAME)}" class="offer-logo electrical-logo">`
    : '';
  const electricalCardHtml = schema
    ? `<div class="electrical-card">${schema.contentHtml}</div>`
    : '';
  const deliveryMeasureHtml = deliveryAccess?.craneOnly
    ? `
        <p class="delivery-crane-message">
          ${french
            ? 'En raison de ses dimensions, la livraison de ce spa nécessite l’intervention d’une entreprise de grutage. Ces frais sont à la charge du client.'
            : 'Deze spa kan door de afmeting enkel geleverd worden met een kraanfirma. Deze kosten zijn ten laste van de klant.'}
        </p>
      `
    : `
        <div class="delivery-grid">
          <div>
            <span>${french ? 'Dimensions du spa' : 'Afmeting spa'}</span>
            <strong>${escapeHtml(deliveryAccess?.dimensions.raw || '')}</strong>
          </div>
          <div>
            <span>${french ? 'Largeur libre du passage' : 'Vrije breedte doorgang'}</span>
            <strong>${formatCm(deliveryAccess?.passageWidth)}</strong>
            <small>${french ? `hauteur du spa + ${SPA_PASSAGE_WIDTH_MARGIN_CM} cm, minimum ${SPA_MIN_PASSAGE_WIDTH_CM} cm` : `hoogte spa + ${SPA_PASSAGE_WIDTH_MARGIN_CM} cm, minimum ${SPA_MIN_PASSAGE_WIDTH_CM} cm`}</small>
          </div>
          <div>
            <span>${french ? 'Hauteur libre du passage' : 'Vrije hoogte doorgang'}</span>
            <strong>${formatCm(deliveryAccess?.passageHeight)}</strong>
            <small>${french ? `côté le plus court du spa + ${SPA_PASSAGE_HEIGHT_MARGIN_CM} cm` : `kortste zijde spa + ${SPA_PASSAGE_HEIGHT_MARGIN_CM} cm`}</small>
          </div>
        </div>
      `;
  const deliveryCraneTermHtml = deliveryAccess?.craneOnly
    ? ''
    : `<li>${french
      ? 'Si les dimensions minimales mentionnées ci-dessus ne peuvent pas être garanties, le spa sera livré uniquement avec une grue. Les frais sont à la charge du client.'
      : 'Indien de hierboven vermelde minimum afmetingen niet kunnen worden voorzien, wordt de spa enkel geleverd met een kraan. Kosten hiervan zijn ten laste van de klant.'}</li>`;
  const deliveryIntroText = deliveryAccess?.craneOnly
    ? (french
      ? 'Pour ce spa, tout le passage doit être libre et accessible, sans aucun obstacle comme des escaliers, différences de niveau, pentes ou autres entraves.'
      : 'Voor deze spa moet de volledige doorgang vrij en bereikbaar zijn, zonder enige obstakels zoals trappen, hoogteverschillen, hellingen of andere belemmeringen.')
    : (french
      ? 'Pour ce spa, tout le passage doit être libre et accessible selon les dimensions minimales ci-dessous, sans aucun obstacle comme des escaliers, différences de niveau, pentes ou autres entraves.'
      : 'Voor deze spa moet de volledige doorgang vrij en bereikbaar zijn volgens onderstaande minimale maten, zonder enige obstakels zoals trappen, hoogteverschillen, hellingen of andere belemmeringen.');
  const deliveryAccessHtml = deliveryAccess
    ? `
        <div class="delivery-card">
          <h2>${french ? 'Passage et conditions de livraison' : 'Doorgang en voorwaarden levering'}</h2>
          <p class="delivery-card-intro">
            ${deliveryIntroText}
          </p>
          ${deliveryMeasureHtml}
          <ul class="delivery-terms">
            <li>${french ? 'La préparation du câble électrique selon le schéma ci-dessus relève de la responsabilité du client.' : 'Klaarleggen van stroomkabel volgens hierboven vermeld schema, is de verantwoordelijkheid van de klant.'}</li>
            <li>${french ? 'Le client prévoit deux personnes supplémentaires lors de la livraison afin de pouvoir incliner et guider le spa en toute sécurité.' : 'De klant voorziet bij levering twee extra mankrachten om de spa veilig te kunnen kantelen en begeleiden.'}</li>
            ${deliveryCraneTermHtml}
            <li>${french ? 'Si, le jour de la livraison, une ou plusieurs conditions ne sont pas remplies, la livraison n’aura pas lieu et tous les frais qui en découlent seront entièrement à la charge du client.' : 'Indien op de leveringsdag blijkt dat een of meerdere voorwaarden niet voldaan zijn, gaat de levering niet door waarbij alle hieruit voortvloeiende kosten integraal ten laste van de klant zijn.'}</li>
          </ul>
        </div>
        <div class="delivery-acceptance">
          <p>${french ? 'Le client déclare avoir reçu, lu et accepté ces conditions de livraison au préalable.' : 'De klant verklaart deze leveringsvoorwaarden vooraf te hebben ontvangen, gelezen en aanvaard.'}</p>
          <div class="delivery-signature-grid">
            <div class="delivery-signature-box">
              <div class="signature-label">${french ? 'Nom du client' : 'Naam klant'}</div>
              <div class="signature-line"></div>
            </div>
            <div class="delivery-signature-box">
              <div class="signature-label">${french ? 'Signature' : 'Handtekening'}</div>
              <div class="signature-line"></div>
            </div>
          </div>
        </div>
      `
    : '';
  const barrelRequirementsHtml = isBarrelProduct
    ? `
        <div class="delivery-card">
          <h2>${french ? "Support et conditions d'installation" : 'Ondergrond en voorwaarden plaatsing'}</h2>
          <p class="delivery-card-intro">
            ${french
              ? "Pour ce sauna tonneau, l’emplacement doit être accessible, de niveau et prêt pour l’installation."
              : 'Voor deze barrelsauna moet de plaats waar de sauna komt volledig bereikbaar, vlak en klaar zijn voor plaatsing.'}
          </p>
          <ul class="delivery-terms">
            <li>${french ? 'Le support doit être solide, en béton ou en stabilisé.' : 'Ondergrond moet stevig zijn, beton of stabilise.'}</li>
            <li>${french ? 'La préparation du câble électrique selon le schéma ci-dessus relève de la responsabilité du client.' : 'Klaarleggen van stroomkabel volgens hierboven vermeld schema, is de verantwoordelijkheid van de klant.'}</li>
            <li>${french ? 'Si, le jour de la livraison, une ou plusieurs conditions ne sont pas remplies, la livraison n’aura pas lieu et tous les frais qui en découlent seront entièrement à la charge du client.' : 'Indien op de leveringsdag blijkt dat een of meerdere voorwaarden niet voldaan zijn, gaat de levering niet door waarbij alle hieruit voortvloeiende kosten integraal ten laste van de klant zijn.'}</li>
          </ul>
        </div>
        <div class="delivery-acceptance">
          <p>${french ? 'Le client déclare avoir reçu, lu et accepté ces conditions de livraison au préalable.' : 'De klant verklaart deze leveringsvoorwaarden vooraf te hebben ontvangen, gelezen en aanvaard.'}</p>
          <div class="delivery-signature-grid">
            <div class="delivery-signature-box">
              <div class="signature-label">${french ? 'Nom du client' : 'Naam klant'}</div>
              <div class="signature-line"></div>
            </div>
            <div class="delivery-signature-box">
              <div class="signature-label">${french ? 'Signature' : 'Handtekening'}</div>
              <div class="signature-line"></div>
            </div>
          </div>
        </div>
      `
    : '';

  return `
    <section class="sheet electrical-sheet">
      <div class="electrical-header">
        <div class="brand">${logo}</div>
        <div>
          <div class="electrical-eyebrow">${french ? 'Informations techniques' : 'Technische info'}</div>
          <h1>${french ? 'CONDITIONS DE LIVRAISON' : 'LEVERINGSVOORWAARDEN'}</h1>
        </div>
      </div>
      <div class="electrical-content">
        <div class="electrical-intro">
          <strong>${french ? 'Modèle :' : 'Info voor:'}</strong>
          <span>${escapeHtml(french ? (window.SunspaI18n?.t?.(product?.title || '') || product?.title || '') : (product?.title || ''))}</span>
        </div>
        <div class="delivery-card">
          <h2>${french ? 'STATIONNEMENT' : 'PARKING'}</h2>
          <p class="delivery-card-intro">
            ${french
              ? "Prévoyez assez de place pour le véhicule de l’installateur. La camionnette et sa remorque mesurent 15 m au total."
              : 'Voldoende parking voor de installateur aangezien dit grote stukken zijn. Camionet + aanhanger = 15m.'}
          </p>
        </div>
        ${floorDeliveryHtml}
        ${packagingMaterialHtml}
        ${electricalCardHtml}
        ${deliveryAccessHtml}
        ${barrelRequirementsHtml}
      </div>
    </section>
  `;
}

function printSixPercentForm() {
  if (!currentProduct || !isMainOverkappingProduct(currentProduct)) return;

  const french = Boolean(window.SunspaI18n?.isFrench?.());
  const productForForm = currentProduct;
  const win = window.open('', '_blank');
  if (!win) return;

  const today = new Date();
  const logoHtml = COMPANY_LOGO_URL
    ? `<img src="${escapeHtml(COMPANY_LOGO_URL)}" alt="${escapeHtml(COMPANY_NAME)}" class="offer-logo">`
    : '';

  const companyInfo = [
    COMPANY_NAME,
    COMPANY_PHONE,
    COMPANY_EMAIL,
    COMPANY_WEBSITE
  ].filter(Boolean).map(value => `<div>${escapeHtml(value)}</div>`).join('');

  const productTitle = productForForm.title || '-';
  const productTitleHtml = escapeHtml(french ? (window.SunspaI18n?.t?.(productTitle) || productTitle) : productTitle);

  win.document.open();
  win.document.write(`
    <!doctype html>
    <html lang="${french ? 'fr' : 'nl'}">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${french ? "Formulaire TVA à 6 %" : "6% formulier"} ${productTitleHtml}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 8mm;
          }

          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          html,
          body {
            margin: 0;
            padding: 0;
            background: #f2f4f7;
            color: #1f2937;
            font-family: "Segoe UI", Arial, Helvetica, sans-serif;
            font-size: 14px;
            line-height: 1.45;
          }

          body {
            padding: 14px;
          }

          .sheet {
            width: 100%;
            max-width: 194mm;
            min-height: 281mm;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 18px;
            box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
            overflow: hidden;
            display: flex;
            flex-direction: column;
          }

          .header {
            background: #ffffff;
            color: #274863;
            padding: 16px 22px 10px;
          }

          .header-top {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 24px;
          }

          .brand {
            display: flex;
            align-items: flex-start;
            min-width: 0;
            flex: 1 1 auto;
          }

          .offer-logo {
            width: 272px;
            max-width: 100%;
            height: auto;
            display: block;
            background: #ffffff;
            padding: 8px;
          }

          .meta-box {
            flex: 0 0 280px;
            width: 280px;
            min-width: 280px;
            background: #f6f9fc;
            border: 1px solid #dbe3ec;
            border-radius: 12px;
            padding: 14px 16px;
          }

          .meta-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 14px;
            padding: 4px 0;
          }

          .meta-label {
            font-size: 12px;
            font-weight: 700;
            color: #4b6483;
          }

          .meta-value {
            font-size: 12px;
            font-weight: 700;
            color: #0f172a;
            text-align: right;
          }

          .content {
            padding: 10px 22px 18px;
            display: flex;
            flex: 1 1 auto;
            flex-direction: column;
            gap: 14px;
          }

          .card {
            border: 1px solid #dbe3ec;
            border-radius: 12px;
            padding: 16px 18px;
            background: #ffffff;
          }

          .eyebrow {
            margin: 0 0 6px;
            color: #407298;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }

          h1 {
            margin: 0 0 8px;
            font-size: 28px;
            line-height: 1.08;
            color: #0f172a;
          }

          .intro {
            margin: 0;
            font-size: 14px;
            color: #334155;
          }

          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px 18px;
          }

          .field-block {
            display: flex;
            flex-direction: column;
            gap: 6px;
            min-width: 0;
          }

          .field-block.full {
            grid-column: 1 / -1;
          }

          .field-label {
            font-size: 12px;
            font-weight: 700;
            color: #274863;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }

          .field-value {
            min-height: 24px;
            padding-bottom: 6px;
            border-bottom: 1px solid #64748b;
            font-size: 14px;
            font-weight: 600;
            color: #0f172a;
          }

          .field-value-static {
            min-height: 24px;
            font-size: 14px;
            font-weight: 600;
            color: #0f172a;
          }

          .conditions {
            margin: 0;
            padding-left: 20px;
            color: #334155;
          }

          .conditions li {
            margin: 0 0 8px;
          }

          .warning-box {
            background: #fff7ed;
            border: 1px solid #fdba74;
            border-radius: 12px;
            padding: 14px 16px;
          }

          .warning-title {
            margin: 0 0 8px;
            color: #9a3412;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }

          .warning-box p {
            margin: 0 0 8px;
            color: #7c2d12;
            font-size: 13px;
          }

          .warning-box p:last-child {
            margin-bottom: 0;
          }

          .bottom-fixed {
            margin-top: auto;
            padding-top: 6px;
          }

          .signature-section {
            padding-top: 12px;
            border-top: 1px solid #dbe3ec;
          }

          .signature-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px 24px;
          }

          .signature-label {
            margin-bottom: 22px;
            font-size: 16px;
            font-weight: 700;
            color: #274863;
          }

          .signature-line {
            border-bottom: 1px solid #64748b;
            height: 18px;
          }

          .footer {
            margin-top: 14px;
            padding-top: 10px;
            border-top: 1px solid #dbe3ec;
            display: flex;
            justify-content: space-between;
            gap: 20px;
            color: #64748b;
            font-size: 12px;
          }

          .footer strong {
            color: #0f172a;
          }

          @media print {
            html,
            body {
              width: 210mm;
              min-height: 297mm;
              height: auto !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
            }

            body {
              padding: 0 !important;
              font-size: 11px !important;
              line-height: 1.34 !important;
            }

            .sheet {
              width: 194mm !important;
              max-width: 194mm !important;
              min-height: 281mm !important;
              margin: 0 auto !important;
              border: none !important;
              border-radius: 0 !important;
              box-shadow: none !important;
            }

            .header {
              padding: 4mm 6mm 2.5mm !important;
            }

            .header-top {
              gap: 6mm !important;
            }

            .offer-logo {
              width: 72mm !important;
              padding: 2.5mm !important;
            }

            .meta-box {
              width: 66mm !important;
              min-width: 66mm !important;
              flex-basis: 66mm !important;
              border-radius: 10px !important;
              padding: 4mm 5mm !important;
            }

            .meta-row {
              padding: 1.2mm 0 !important;
            }

            .meta-label,
            .meta-value {
              font-size: 10px !important;
            }

            .content {
              padding: 4mm 6mm 5mm !important;
              gap: 3mm !important;
            }

            .card {
              border-radius: 10px !important;
              padding: 4mm !important;
              page-break-inside: avoid !important;
            }

            h1 {
              font-size: 23px !important;
              margin-bottom: 2mm !important;
            }

            .eyebrow,
            .field-label,
            .warning-title {
              font-size: 9px !important;
            }

            .intro,
            .field-value,
            .field-value-static,
            .conditions li,
            .warning-box p,
            .footer {
              font-size: 10px !important;
            }

            .info-grid,
            .signature-grid {
              gap: 4mm 5mm !important;
            }

            .field-value {
              min-height: 7mm !important;
              padding-bottom: 1.6mm !important;
            }

            .field-value-static {
              min-height: auto !important;
            }

            .signature-label {
              margin-bottom: 6mm !important;
              font-size: 12px !important;
            }

            .signature-line {
              height: 4mm !important;
            }

            .footer {
              margin-top: 3mm !important;
              padding-top: 2mm !important;
            }
          }
        </style>
      </head>
      <body>
        <section class="sheet">
          <div class="header">
            <div class="header-top">
              <div class="brand">
                ${logoHtml}
              </div>
              <div class="meta-box">
                <div class="meta-row">
                  <div class="meta-label">${french ? "Date" : "Datum"}</div>
                  <div class="meta-value">${formatDateBelgium(today)}</div>
                </div>
                <div class="meta-row">
                  <div class="meta-label">${french ? "Produit" : "Product"}</div>
                  <div class="meta-value">${productTitleHtml}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="content">
            <div class="card">
              <div class="eyebrow">${french ? "Formulaire TVA à 6 %" : "6% formulier"}</div>
              <h1>${french ? "Déclaration du client pour l’application du taux de TVA de 6 %" : "Klantverklaring toepassing 6% btw"}</h1>
            </div>

            <div class="card">
              <div class="eyebrow">${french ? "Informations sur le projet" : "Projectgegevens"}</div>
              <div class="info-grid">
                <div class="field-block">
                  <div class="field-label">${french ? "Produit" : "Product"}</div>
                  <div class="field-value-static">${productTitleHtml}</div>
                </div>
                <div class="field-block">
                  <div class="field-label">${french ? "Date" : "Datum"}</div>
                  <div class="field-value"></div>
                </div>
                <div class="field-block full">
                  <div class="field-label">${french ? "Adresse de l’habitation" : "Adres van de woning"}</div>
                  <div class="field-value"></div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="eyebrow">${french ? "Déclaration du client" : "Verklaring klant"}</div>
              <ol class="conditions">
                <li>${french ? "Les travaux concernent une habitation située en Belgique." : "De werken hebben betrekking op een woning in Belgi&euml;."}</li>
                <li>${french ? "L’habitation date d’au moins dix ans (première occupation il y a au moins dix ans)." : "De woning is minstens 10 jaar oud (eerste ingebruikname minstens 10 jaar geleden)."}</li>
                <li>${french ? "L’habitation est utilisée principalement à des fins privées (au moins 50 %)." : "De woning wordt hoofdzakelijk als priv&eacute;woning gebruikt (minstens 50% priv&eacute;)."}</li>
                <li>${french ? "Les travaux visent à améliorer, à embellir ou à rénover l’habitation existante." : "De werken zijn een verbetering, verfraaiing of renovatie van de bestaande woning."}</li>
                <li>${french ? "La structure de couverture doit être installée par l’entreprise." : "De overkapping moet gemonteerd worden door de firma."}</li>
                <li>${french ? "La structure est fixée de manière durable à l’habitation ou au terrain, par exemple à la façade ou sur des fondations fixes. Elle peut aussi être conçue comme une structure fixe, non déplaçable." : "De constructie is duurzaam verbonden met de woning of het perceel, bijvoorbeeld tegen de gevel gemonteerd, op een vaste fundering geplaatst of bedoeld als vaste, niet-verplaatsbare structuur."}</li>
                <li>${french ? "Les informations communiquées par le client sont exactes." : "De gegevens die de klant doorgeeft zijn correct."}</li>
              </ol>
            </div>

            <div class="warning-box">
              <div class="warning-title">${french ? "Responsabilité du client" : "Belangrijke verantwoordelijkheid van de klant"}</div>
              <p>
                ${french
                  ? "Il incombe au client de vérifier que ces conditions s’appliquent à sa situation. Si un contrôle révèle qu’elles ne sont pas remplies, le solde de la TVA reste dû et est entièrement à la charge du client."
                  : `De klant blijft volledig verantwoordelijk dat deze voorwaarden kloppen in de eigen situatie thuis.
                Indien bij controle blijkt dat dit niet zo is, blijft het resterende btw-bedrag verplicht nog te betalen.
                Dit is altijd volledig ten laste van de klant.`}
              </p>
            </div>

            <div class="bottom-fixed">
              <div class="signature-section">
                <div class="signature-grid">
                  <div>
                    <div class="signature-label">${french ? "Nom de l’acheteur" : "Naam koper"}</div>
                    <div class="signature-line"></div>
                  </div>
                  <div>
                    <div class="signature-label">${french ? "Signature de l’acheteur" : "Handtekening koper"}</div>
                    <div class="signature-line"></div>
                  </div>
                </div>
              </div>

              <div class="footer">
                <div>${french ? "En signant, le client confirme avoir lu et compris la déclaration ci-dessus." : "Door ondertekening bevestigt de klant bovenstaande verklaring gelezen en begrepen te hebben."}</div>
                <div>${companyInfo}</div>
              </div>
            </div>
          </div>
        </section>

        <script>
          window.onload = function () {
            setTimeout(function () {
              window.print();
            }, 250);
          };
        </script>
      </body>
    </html>
  `);
  win.document.close();
  translatePrintWindow(win);
}

// Preserve the storefront and Dutch print formatting; apply French formatting only to the quote.
function quoteEuro(value) {
  return window.SunspaI18n?.isFrench?.()
    ? new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' }).format(Number(value || 0))
    : euro(value);
}

function frenchQuoteLineLabel(label) {
  const exact = {
    'Levering & installatie': 'Livraison et installation',
    'Levering & installatie — Verdieping': 'Livraison et installation à l’étage',
    'Levering & installatie — Gelijkvloers': 'Livraison et installation au rez-de-chaussée',
    'Cover & trap inclusief': 'Couverture et marchepied inclus',
    'Cover & trap Bullfrog': 'Couverture et marchepied Bullfrog',
    'Coverlift beugel': 'Support du lève-couverture',
    'Coverlift': 'Lève-couverture',
    '2e Coverlift': 'Deuxième lève-couverture',
    "Kit d'entretien": 'Kit d’entretien',
    'Onderhoudspakket': 'Kit d’entretien',
    'Onderhoudspakket + filter': 'Kit d’entretien avec filtre',
    'Spa Balancer pakket + Ultrashock (incl. pH-producten & testers)': 'Kit Spa Balancer avec Ultrashock (produits et tests de pH inclus)',
    'Digitale meter': 'Testeur numérique',
    'Filterset (zwemspa)': 'Kit de filtres pour spa de nage',
    'Rugsteun': 'Dossier',
    'Grote rugsteun': 'Grand dossier',
    'Aroma eucalyptus': 'Arôme d’eucalyptus',
    'EPDM + dakshingles': 'Membrane EPDM et bardeaux',
    'Shingles dak': 'Toiture en bardeaux',
    'Heidedak': 'Toiture en bruyère',
    'Design dak': 'Toiture design',
    'Showroomkorting': 'Remise sur le modèle d’exposition',
    'pralines': 'Pralines offertes',
    'Houtkachel + rookafvoer': 'Poêle à bois avec conduit de fumée',
    'Harvia Linear 16 houtkachel + rookafvoer': 'Poêle à bois Harvia Linear 16 avec conduit de fumée',
    'Incl. stenen & montage': 'Pierres et montage inclus',
    'Incl. Saunastenen, WiFi module, controller & safety rail.': 'Pierres de sauna, module Wi-Fi, commande et barrière de protection inclus.'
  };
  if (Object.hasOwn(exact, label)) return exact[label];
  return window.SunspaI18n?.t?.(label
    .replace(/^Warmtepomp incl\. afstelling x (\d+)$/, 'Pompe à chaleur avec réglage × $1')
    .replace(/^Infrarood module x (\d+)$/, 'Module infrarouge × $1')
    .replace(/^WPC Wand /, 'Paroi en composite WPC ')
    .replace(/^Screen Antraciet /, 'Store anthracite ')
    .replace(/^Horizontale Lamellenwand /, 'Paroi à lames horizontales ')
    .replace(/(\d)\.(\d)(?= m)/g, '$1,$2')
    .replace(/ x (?=\d+$)/, ' × ')) ?? label;
}

function frenchQuoteDeliveryTerm(term) {
  const exact = {
    'Verkocht': 'Vendu',
    'In overleg': 'À convenir',
    'Op aanvraag': 'Sur demande',
    'Beschikbaarheid en levering op aanvraag': 'Disponibilité et délai de livraison sur demande'
  };
  if (Object.hasOwn(exact, term)) return exact[term];
  const estimate = term.match(/^(?:Onderweg(?: container ([\w-]+))?(?: -)? )?\+\/- (\d+) weken onder voorbehoud$/);
  if (!estimate) return window.SunspaI18n?.t?.(term) ?? term;
  const [, container, weeks] = estimate;
  const transit = container ? `En transit (conteneur ${container}) : `
    : term.startsWith('Onderweg') ? 'En transit : ' : '';
  return `${transit}environ ${weeks} ${weeks === '1' ? 'semaine' : 'semaines'} (sous réserve)`.replace(/^environ/, 'Environ');
}

async function printOfferte({ autoPrint = true } = {}) {
  if (!currentProduct) return;
  if (requiresManualInstallationPrice() && getManualInstallationPrice() === null) {
    const input = $('customInstallationPrice');
    input?.reportValidity();
    input?.focus();
    return;
  }

  if (needsInfraredInstallationFloor() && !getInfraredInstallationFloor()) {
    const input = $('infraredInstallationFloor');
    input?.reportValidity();
    input?.focus();
    return;
  }

  const french = Boolean(window.SunspaI18n?.isFrench?.());
  const productForOffer = currentProduct;
  const installationFloor = getInfraredInstallationFloor(productForOffer);
  const win = autoPrint ? window.open('', '_blank') : null;
  if (autoPrint && !win) return;

  if (win) {
    win.document.open();
    win.document.write(french
      ? '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Préparation du devis…</title></head><body>Préparation du devis…</body></html>'
      : '<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Offerte laden...</title></head><body>Offerte wordt voorbereid...</body></html>');
    win.document.close();
    translatePrintWindow(win);
  }

  const customer = getCustomerData();
  const lines = getSelectedOfferLines({ forFrenchPrint: french });
  const totalIncl = lines.reduce((sum, l) => sum + Number(l.price || 0), 0);
  const subtotal = totalIncl / 1.21;
  const btw = totalIncl - subtotal;

  const today = new Date();
  const actionEnd = getProductAction(productForOffer, getCurrentProductBasePriceValue())?.endsAt;
  // A printed 14-day offer must not promise a campaign past its last day.
  const defaultValidity = addDays(today, 14);
  const validUntil = actionEnd && actionEnd <= defaultValidity.getTime()
    ? new Date(actionEnd - 1) : defaultValidity;
  const offerNumber = `OFF-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;

  const rows = lines.map((line, index) => `
    <tr>
      <td class="col-num">${index + 1}</td>
      <td class="col-desc">${line.is_html ? line.label : escapeHtml(french ? frenchQuoteLineLabel(line.label) : line.label)}</td>
      <td class="col-price">${quoteEuro(line.price)}</td>
    </tr>
  `).join('');

  const logoHtml = COMPANY_LOGO_URL
    ? `<img src="${escapeHtml(COMPANY_LOGO_URL)}" alt="${escapeHtml(COMPANY_NAME)}" class="offer-logo">`
    : '';

  const companyInfo = [
    COMPANY_NAME,
    COMPANY_PHONE,
    COMPANY_EMAIL,
    COMPANY_WEBSITE
  ].filter(Boolean).map(v => `<div>${escapeHtml(v)}</div>`).join('');

  const productTitle = productForOffer.title || '—';
  const productTitleHtml = escapeHtml(french ? (window.SunspaI18n?.t?.(productTitle) || productTitle) : productTitle);
  const productType = productForOffer.type || '';
  const termsHtml = getTermsHtml(productType, validUntil);
  const electricalSchema = await getElectricalSchemaForProduct(productForOffer);
  const currentDeliveryTerm = await getCurrentOfferDeliveryTerm(productForOffer);
  const deliveryTermText = french ? frenchQuoteDeliveryTerm(currentDeliveryTerm) : currentDeliveryTerm;
  const electricalSchemaHtml = getElectricalSchemaPageHtml(electricalSchema, productForOffer, installationFloor);
  const offerSheetClass = electricalSchemaHtml ? 'sheet offer-sheet has-next-page' : 'sheet offer-sheet';
  const autoPrintScript = autoPrint
    ? `
        <script>
          window.onload = function () {
            setTimeout(function () {
              window.print();
            }, 250);
          };
        <\/script>
      `
    : '';

  const offerHtml = `
    <!doctype html>
    <html lang="${french ? 'fr' : 'nl'}">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${french ? "Devis" : "Offerte"} ${productTitleHtml}</title>
       <style>
  @page {
    size: A4 portrait;
    margin: 8mm;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  html,
  body {
    margin: 0;
    padding: 0;
    background: #f2f4f7;
    color: #1f2937;
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 14px;
    line-height: 1.4;
  }

  body {
    padding: 14px;
  }
  
 .info-grid-single {
  display: grid;
  grid-template-columns: 1fr;
  width: 100%;
}

.customer-card {
  width: 100%;
  max-width: none;
  display: block;
}

.customer-inline-grid {
  display: grid;
  gap: 10px 24px;
  width: 100%;
  grid-template-columns: 1fr 1fr;
}

.offer-meta-line {
  width: 26mm !important;
  height: 10px !important;
  border-bottom: 1px solid #64748b !important;
}

.field-inline {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.field-inline-full {
  grid-column: 1 / -1;
}

.label-inline {
  min-width: 70px;
  font-weight: 700;
  font-size: 14px;
  color: #0f172a;
  white-space: nowrap;
}

.line-inline {
  flex: 1;
  min-width: 0;
  border-bottom: 1.5px solid #64748b;
  height: 16px;
}

  .sheet {
    width: 100%;
    max-width: 920px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #d9e1ea;
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 12px 34px rgba(15, 23, 42, 0.08);
  }

  .header {
    background: linear-gradient(135deg, #5f7fa4 0%, #7fa3ca 100%);
    color: #ffffff;
    padding: 20px 30px 10px;
  }

  .header-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 24px;
  }

  .brand {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    min-width: 0;
  }

  .offer-logo {
    width: 280px;
    height: auto;
    display: block;
    background: #ffffff;
    border-radius: 14px;
    padding: 8px 10px;
  }

  .brand-copy {
    min-width: 0;
  }

  .brand-title {
    margin: 0 0 10px 0;
    font-size: 42px;
    line-height: 0.98;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #ffffff;
  }

  .brand-meta {
    font-size: 15px;
    line-height: 1.45;
    color: rgba(255, 255, 255, 0.98);
  }

  .brand-meta div {
    margin: 2px 0;
  }

  .offer-meta {
    min-width: 280px;
    padding: 18px 22px;
    border-radius: 18px;
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(3px);
  }

  .offer-meta-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    padding: 4px 0;
  }

  .offer-meta-label {
    font-size: 15px;
    font-weight: 700;
    color: #ffffff;
  }

  .offer-meta-value {
    font-size: 15px;
    font-weight: 800;
    color: #ffffff;
    text-align: right;
    white-space: nowrap;
  }

  .content {
    padding: 28px 32px 28px;
  }

  .intro {
    margin-bottom: 22px;
  }

  .intro h2 {
    margin: 0 0 10px 0;
    font-size: 32px;
    line-height: 1.1;
    font-weight: 800;
    color: #0f172a;
  }

  .intro p {
    margin: 0;
    font-size: 15px;
    color: #475569;
  }

  .info-grid {
    display: grid;
    gap: 18px;
    margin-bottom: 18px;
  }

  .card {
    background: #f8fafc;
    border: 1px solid #d7e0e9;
    border-radius: 18px;
    padding: 18px 20px;
  }

  .card-title {
    margin: 0 0 14px 0;
    font-size: 12px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #4f6f96;
  }

  .card-line {
    margin: 8px 0;
    font-size: 14px;
    color: #0f172a;
  }

  .card-line strong {
    font-weight: 800;
    display: inline-block;
    margin-bottom: 14px;
  }

  .table-wrap {
    border: 1px solid #d7e0e9;
    border-radius: 18px;
    overflow: hidden;
    background: #ffffff;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  thead th {
    background: #eef3f8;
    color: #314f72;
    padding: 8px 18px;
    font-size: 12px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    text-align: left;
    border-bottom: 1px solid #d7e0e9;
  }

  tbody td {
    padding: 8px 18px;
    font-size: 14px;
    color: #0f172a;
    border-bottom: 1px solid #e9eef4;
    vertical-align: top;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  .col-num {
    width: 70px;
    font-weight: 800;
    color: #475569;
  }

  .col-desc {
    font-weight: 600;
  }

  .col-price {
    width: 190px;
    text-align: right;
    white-space: nowrap;
    font-weight: 800;
  }

  .summary {
  display: flex;
  justify-content: space-between; /* BELANGRIJK */
  align-items: flex-start;
  gap: 40px;
}

.summary-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 6px;
}

.summary-line {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: #0f172a;
}

.summary-line span:first-child {
    min-width: 140px;
    font-weight: 600;
}

.line-fill {
  flex: 1;
  border-bottom: 1.5px solid #64748b;
  height: 14px;
}

.line-fill.line-value {
  height: auto;
  min-height: 18px;
  border-bottom: 0;
  color: #0f172a;
  font-weight: 800;
}

  .summary-box {
    width: 320px;
    overflow: hidden;
    background: #ffffff;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    padding: 5px 18px;
    border-bottom: 1px solid #e9eef4;
    font-size: 14px;
    color: #0f172a;
  }

  .summary-row:last-child {
    border-bottom: none;
  }

  .summary-row strong {
    font-weight: 800;
  }

  .summary-row.total {
    background: #f3f7fb;
    color: #314f72;
    font-size: 17px;
    font-weight: 800;
  }

  .terms {
    margin-top: 22px;
    padding-top: 18px;
    border-top: 1px solid #d7e0e9;
  }

  .terms-title {
    margin: 0 0 10px 0;
    font-size: 12px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #314f72;
  }

  .terms ul {
    margin: 0;
    padding-left: 18px;
    color: #475569;
  }

  .terms li {
    margin: 8px 0;
    font-size: 13px;
    line-height: 1.35;
  }

  .signature-section {
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid #d7e0e9;
}

.signature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 28px;
}

.signature-box {
  min-width: 0;
}

.signature-label {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 30px;
}

.signature-line {
  border-bottom: 1.5px solid #64748b;
  height: 18px;
}

  .footer {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid #d7e0e9;
    display: flex;
    justify-content: space-between;
    gap: 20px;
    font-size: 12px;
    color: #64748b;
  }

  .footer strong {
    color: #0f172a;
  }

  .electrical-sheet {
    margin-top: 18px;
  }

  .electrical-header {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 24px;
    align-items: center;
    padding: 28px 32px 22px;
    background: #eef3f8;
    border-bottom: 1px solid #d7e0e9;
  }

  .electrical-logo {
    width: 180px;
  }

  .electrical-eyebrow {
    margin-bottom: 6px;
    color: #4f6f96;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .electrical-header h1 {
    margin: 0 0 8px 0;
    color: #0f172a;
    font-size: 30px;
    line-height: 1.08;
  }

  .electrical-header p {
    margin: 0;
    color: #475569;
    font-size: 14px;
    font-weight: 700;
  }

  .electrical-content {
    padding: 24px 32px 28px;
    display: flex;
    flex-direction: column;
  }

  .electrical-intro {
    display: flex;
    gap: 10px;
    margin-bottom: 16px;
    padding: 12px 14px;
    border: 1px solid #d7e0e9;
    border-radius: 14px;
    background: #f8fafc;
    color: #0f172a;
  }

  .electrical-card {
    padding: 18px 20px;
    border: 1px solid #d7e0e9;
    border-radius: 16px;
    background: #ffffff;
    color: #0f172a;
  }

  .electrical-card p {
    margin: 0 0 13px;
    font-size: 13px;
    line-height: 1.45;
  }

  .electrical-card p:last-child {
    margin-bottom: 0;
  }

  .electrical-card span[style*="color"] {
    color: #b91c1c !important;
    font-weight: 800;
  }

  .delivery-card {
    margin-top: 18px;
    padding: 18px 20px;
    border: 1px solid #d7e0e9;
    border-radius: 16px;
    background: #ffffff;
    color: #0f172a;
  }

  .delivery-card h2 {
    margin: 0 0 8px;
    font-size: 20px;
    line-height: 1.15;
    color: #0f172a;
  }

  .delivery-card-intro {
    margin: 0 0 14px;
    color: #475569;
    font-size: 13px;
  }

  .delivery-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 14px;
  }

  .delivery-grid div {
    padding: 12px;
    border: 1px solid #dbe3ec;
    border-radius: 12px;
    background: #f8fafc;
  }

  .delivery-grid span,
  .delivery-grid small {
    display: block;
    color: #64748b;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .delivery-grid strong {
    display: block;
    margin: 5px 0 3px;
    color: #0f172a;
    font-size: 18px;
    line-height: 1.1;
  }

  .delivery-grid small {
    color: #475569;
    font-size: 10px;
    font-weight: 700;
    text-transform: none;
    letter-spacing: 0;
  }

  .delivery-crane-message {
    margin: 0 0 14px;
    padding: 14px 16px;
    border: 1px solid #fecaca;
    border-radius: 12px;
    background: #fff1f2;
    color: #991b1b;
    font-size: 15px;
    font-weight: 800;
    line-height: 1.35;
  }

  .delivery-terms {
    margin: 0;
    padding: 12px 14px;
    border: 1px solid #fecaca;
    border-radius: 12px;
    background: #fff1f2;
    color: #991b1b;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.35;
  }

  .delivery-terms li {
    margin: 0 0 8px;
  }

  .delivery-terms li:last-child {
    margin-bottom: 0;
  }

  .delivery-acceptance {
    margin-top: auto;
    padding-top: 18px;
    color: #0f172a;
  }

  .delivery-acceptance p {
    margin: 0 0 18px;
    font-size: 14px;
    font-weight: 700;
  }

  .delivery-signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }

  .delivery-signature-box {
    min-width: 0;
  }

  @media screen and (max-width: 820px) {
    .header-top,
    .info-grid,
    .product-highlight,
    .footer {

    }

    .offer-meta {
      margin-top: 18px;
      min-width: 0;
    }

    .summary {
      justify-content: stretch;
    }

    .delivery-grid {
      grid-template-columns: 1fr;
    }
    
  }

 @media print {
  html,
  body {
    width: 210mm;
    min-height: 297mm;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #1f2937 !important;
  }

  body {
    font-size: 11px !important;
    line-height: 1.22 !important;
  }

  .sheet {
    width: 194mm !important;
    max-width: 194mm !important;
    min-height: 281mm !important;
    margin: 0 auto !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    overflow: hidden !important;
    display: flex !important;
    flex-direction: column !important;
  }

  .offer-sheet {
    height: 281mm !important;
  }

  .offer-sheet.has-next-page {
    page-break-after: always !important;
    break-after: page !important;
  }

  .header {
    background: #ffffff !important;
    color: #274863 !important;
    padding: 4mm 6mm 2mm 6mm !important;
  }

  .header-top {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-start !important;
    gap: 6mm !important;
  }

  .brand {
    display: flex !important;
    align-items: flex-start !important;
    min-width: 0 !important;
    flex: 1 1 auto !important;
  }

  .offer-logo {
    width: 72mm !important;
    max-width: 72mm !important;
    height: auto !important;
    display: block !important;
    background: #ffffff !important;
    padding: 2.5mm !important;
  }

  .offer-meta {
    display: block !important;
    flex: 0 0 52mm !important;
    width: 52mm !important;
    min-width: 52mm !important;
    background: #f6f9fc !important;
    border: 1px solid #dbe3ec !important;
    border-radius: 10px !important;
    padding: 4mm 5mm !important;
    color: #274863 !important;
    margin-left: auto !important;
  }

  .offer-meta-row {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    gap: 6mm !important;
    padding: 1.2mm 0 !important;
  }

  .offer-meta-label,
  .offer-meta-value {
    color: #274863 !important;
    font-size: 10px !important;
    font-weight: 700 !important;
    white-space: nowrap !important;
  }

  .content {
    padding: 4mm 6mm 4mm 6mm !important;
    flex: 1 1 auto !important;
    display: flex !important;
    flex-direction: column !important;
  }

  .info-grid {
    display: grid !important;
    gap: 3mm !important;
    margin-bottom: 3mm !important;
  }

  .info-grid-single {
    grid-template-columns: 1fr !important;
    width: 100% !important;
  }

  .customer-card {
    width: 100% !important;
    max-width: none !important;
    display: block !important;
  }

  .customer-inline-grid {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 16px 18px !important;
    width: 100% !important;
  }

  .field-inline {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    min-width: 0 !important;
  }

  .label-inline {
    min-width: 62px !important;
    font-weight: 700 !important;
    font-size: 11px !important;
    color: #0f172a !important;
    white-space: nowrap !important;
  }

  .line-inline {
    flex: 1 !important;
    min-width: 0 !important;
    border-bottom: 1px solid #64748b !important;
    height: 12px !important;
  }

  .card {
    border: 1px solid #dbe3ec !important;
    border-radius: 10px !important;
    padding: 4mm !important;
    background: #ffffff !important;
    page-break-inside: avoid !important;
  }

  .card-title {
    margin: 0 0 2.5mm 0 !important;
    font-size: 10px !important;
    font-weight: 800 !important;
    letter-spacing: 0.06em !important;
    color: #407298 !important;
  }

  .table-wrap {
    border: 1px solid #dbe3ec !important;
    border-radius: 10px !important;
    overflow: hidden !important;
    background: #ffffff !important;
    page-break-inside: avoid !important;
    margin-bottom: 3mm !important;
  }

  table {
    width: 100% !important;
    border-collapse: collapse !important;
  }

  thead th {
    background: #eef3f8 !important;
    color: #314f72 !important;
    padding: 6px 14px !important;
    font-size: 10px !important;
    font-weight: 800 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.06em !important;
    text-align: left !important;
    border-bottom: 1px solid #d7e0e9 !important;
  }

  tbody td {
    padding: 6px 14px !important;
    font-size: 16px !important;
    color: #0f172a !important;
    border-bottom: 1px solid #e9eef4 !important;
    vertical-align: top !important;
  }

  tbody tr:last-child td {
    border-bottom: none !important;
  }

  .col-num {
    width: 10mm !important;
    font-weight: 800 !important;
    color: #475569 !important;
  }

  .col-desc {
    font-weight: 600 !important;
  }

  .offer-meta-line {
  width: 26mm !important;
  height: 10px !important;
  border-bottom: 1px solid #64748b !important;
}

  .col-price {
    width: 34mm !important;
    text-align: right !important;
    white-space: nowrap !important;
    font-weight: 800 !important;
  }

  .summary {
    display: flex !important;
    justify-content: space-between !important;
    align-items: flex-start !important;
    gap: 8mm !important;
    margin-top: 2mm !important;
  }

  .summary-left {
    flex: 1 1 auto !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
    padding-top: 2px !important;
  }

  .summary-line {
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
    font-size: 11px !important;
    color: #0f172a !important;
  }

  .summary-line span:first-child {
    min-width: 90px !important;
    font-weight: 600 !important;
  }

  .line-fill {
    flex: 1 !important;
    border-bottom: 1px solid #64748b !important;
    height: 10px !important;
  }

  .line-fill.line-value {
    height: auto !important;
    min-height: 10px !important;
    border-bottom: 0 !important;
    color: #0f172a !important;
    font-weight: 800 !important;
  }

  .summary-box {
    width: 320px !important;
    min-width: 54mm !important;
    background: #ffffff !important;
  }

  .summary-row {
    display: flex !important;
    justify-content: space-between !important;
    gap: 4mm !important;
    padding: 4px 10px !important;
    border-bottom: 1px solid #edf2f7 !important;
    font-size: 10px !important;
    color: #0f172a !important;
  }

  .summary-row:last-child {
    border-bottom: none !important;
  }

  .summary-row strong {
    font-weight: 800 !important;
    white-space: nowrap !important;
  }

  .summary-row.total {
    background: #f4f7fa !important;
    color: #274863 !important;
    font-size: 18px !important;
    font-weight: 800 !important;
  }

  .bottom-fixed {
    margin-top: auto !important;
    padding-top: 3mm !important;
  }

  .offer-sheet .bottom-fixed {
    position: static !important;
    flex: 0 0 auto !important;
  }

  .signature-section {
    margin-top: 0 !important;
    padding-top: 3mm !important;
    border-top: 1px solid #dbe3ec !important;
    page-break-inside: avoid !important;
  }

  .signature-grid {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 4mm 6mm !important;
  }

  .signature-box {
    min-width: 0 !important;
  }

  .signature-label {
    font-size: 15px !important;
    font-weight: 700 !important;
    color: #274863 !important;
    margin-bottom: 6mm !important;
  }

  .signature-line {
    border-bottom: 1px solid #64748b !important;
    height: 4mm !important;
  }

  .terms {
    margin-top: 3mm !important;
    padding-top: 3mm !important;
    border-top: 1px solid #dbe3ec !important;
    page-break-inside: avoid !important;
  }

  .terms-title {
    margin: 0 0 2mm 0 !important;
    font-size: 10px !important;
    font-weight: 800 !important;
    letter-spacing: 0.06em !important;
    color: #274863 !important;
  }

  .terms ul {
    margin: 0 !important;
    padding-left: 5mm !important;
  }

  .terms li {
    margin: 0.8mm 0 !important;
    font-size: 8.7px !important;
    line-height: 1.15 !important;
    color: #475569 !important;
  }

  .footer {
    margin-top: 3mm !important;
    padding-top: 2mm !important;
    border-top: 1px solid #dbe3ec !important;
    color: #64748b !important;
    font-size: 8px !important;
    display: flex !important;
    justify-content: space-between !important;
    gap: 4mm !important;
    page-break-inside: avoid !important;
  }

  .footer strong {
    color: #0f172a !important;
  }

  .electrical-sheet {
    width: 194mm !important;
    max-width: 194mm !important;
    min-height: 281mm !important;
    margin: 0 auto !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    overflow: hidden !important;
    page-break-before: always !important;
    break-before: page !important;
    display: flex !important;
    flex-direction: column !important;
  }

  .electrical-header {
    display: grid !important;
    grid-template-columns: auto 1fr !important;
    gap: 6mm !important;
    align-items: center !important;
    padding: 8mm 8mm 6mm !important;
    background: #eef3f8 !important;
    border-bottom: 1px solid #dbe3ec !important;
  }

  .electrical-logo {
    width: 54mm !important;
    max-width: 54mm !important;
    padding: 2mm !important;
  }

  .electrical-eyebrow {
    margin-bottom: 1.5mm !important;
    color: #407298 !important;
    font-size: 9px !important;
    font-weight: 800 !important;
    letter-spacing: 0.06em !important;
    text-transform: uppercase !important;
  }

  .electrical-header h1 {
    margin: 0 0 2mm !important;
    color: #0f172a !important;
    font-size: 23px !important;
    line-height: 1.05 !important;
  }

  .electrical-header p {
    margin: 0 !important;
    color: #475569 !important;
    font-size: 10px !important;
    font-weight: 700 !important;
  }

  .electrical-content {
    padding: 7mm 8mm 8mm !important;
    flex: 1 1 auto !important;
    display: flex !important;
    flex-direction: column !important;
  }

  .electrical-intro {
    display: flex !important;
    gap: 3mm !important;
    margin-bottom: 4mm !important;
    padding: 3mm 4mm !important;
    border: 1px solid #dbe3ec !important;
    border-radius: 10px !important;
    background: #f8fafc !important;
    color: #0f172a !important;
    font-size: 11px !important;
  }

  .electrical-card {
    padding: 5mm !important;
    border: 1px solid #dbe3ec !important;
    border-radius: 10px !important;
    background: #ffffff !important;
    color: #0f172a !important;
  }

  .electrical-card p {
    margin: 0 0 3mm !important;
    font-size: 10px !important;
    line-height: 1.35 !important;
    color: #0f172a !important;
    break-inside: avoid !important;
  }

  .electrical-card p:last-child {
    margin-bottom: 0 !important;
  }

  .electrical-card strong {
    color: #0f172a !important;
  }

  .electrical-card span[style*="color"] {
    color: #b91c1c !important;
    font-weight: 800 !important;
  }

  .delivery-card {
    margin-top: 4mm !important;
    padding: 4mm !important;
    border: 1px solid #dbe3ec !important;
    border-radius: 10px !important;
    background: #ffffff !important;
    color: #0f172a !important;
    page-break-inside: avoid !important;
  }

  .delivery-card h2 {
    margin: 0 0 2mm !important;
    color: #0f172a !important;
    font-size: 15px !important;
    line-height: 1.15 !important;
  }

  .delivery-card-intro {
    margin: 0 0 3mm !important;
    color: #475569 !important;
    font-size: 9.5px !important;
    line-height: 1.25 !important;
  }

  .delivery-grid {
    display: grid !important;
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    gap: 3mm !important;
    margin-bottom: 3mm !important;
  }

  .delivery-grid div {
    padding: 3mm !important;
    border: 1px solid #dbe3ec !important;
    border-radius: 8px !important;
    background: #f8fafc !important;
    min-width: 0 !important;
  }

  .delivery-grid span,
  .delivery-grid small {
    display: block !important;
    color: #64748b !important;
    font-size: 7.5px !important;
    font-weight: 800 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.03em !important;
  }

  .delivery-grid strong {
    display: block !important;
    margin: 1mm 0 0.5mm !important;
    color: #0f172a !important;
    font-size: 14px !important;
    line-height: 1.05 !important;
  }

  .delivery-grid small {
    color: #475569 !important;
    font-size: 7px !important;
    font-weight: 700 !important;
    text-transform: none !important;
    letter-spacing: 0 !important;
  }

  .delivery-crane-message {
    margin: 0 0 3mm !important;
    padding: 3mm !important;
    border: 1px solid #fecaca !important;
    border-radius: 8px !important;
    background: #fff1f2 !important;
    color: #991b1b !important;
    font-size: 10px !important;
    font-weight: 800 !important;
    line-height: 1.25 !important;
  }

  .delivery-terms {
    margin: 0 !important;
    padding: 3mm !important;
    border: 1px solid #fecaca !important;
    border-radius: 8px !important;
    background: #fff1f2 !important;
    color: #991b1b !important;
    font-size: 9px !important;
    font-weight: 700 !important;
    line-height: 1.25 !important;
  }

  .delivery-terms li {
    margin: 0 0 1.5mm !important;
  }

  .delivery-terms li:last-child {
    margin-bottom: 0 !important;
  }

  .delivery-acceptance {
    margin-top: auto !important;
    padding-top: 4mm !important;
    color: #0f172a !important;
    page-break-inside: avoid !important;
  }

  .delivery-acceptance p {
    margin: 0 0 6mm !important;
    font-size: 11px !important;
    font-weight: 700 !important;
    line-height: 1.25 !important;
    color: #0f172a !important;
  }

  .delivery-signature-grid {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 6mm !important;
  }

  .delivery-signature-box {
    min-width: 0 !important;
  }
}
</style>
      </head>
      <body>
        <div class="${offerSheetClass}">
          <div class="header">
            <div class="header-top">
              <div class="brand">
                ${logoHtml}
              </div>
              <div class="offer-meta">
                <div class="offer-meta-row">
                  <div class="offer-meta-label">${french ? "Date" : "Datum"}</div>
                  <div class="offer-meta-value">${formatDateBelgium(today)}</div>
                </div>
                <div class="offer-meta-row">
                  <div class="offer-meta-label">${french ? "Valable jusqu’au" : "Geldig tot"}</div>
                  <div class="offer-meta-value offer-meta-line"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="content">

      <div class="info-grid info-grid-single">
  <div class="card customer-card">
    <div class="card-title">${french ? "Coordonnées du client" : "Klantgegevens"}</div>

    <div class="customer-inline-grid">
      <div class="field-inline">
        <span class="label-inline">${french ? "Nom" : "Naam"}</span>
        <span class="line-inline"></span>
      </div>

      <div class="field-inline">
        <span class="label-inline">${french ? "Téléphone" : "Telefoon"}</span>
        <span class="line-inline"></span>
      </div>

      <div class="field-inline">
        <span class="label-inline">${french ? "Adresse" : "Adres"}</span>
        <span class="line-inline"></span>
      </div>

      <div class="field-inline">
        <span class="label-inline">${french ? "Téléphone 2" : "Telefoon 2"}</span>
        <span class="line-inline"></span>
      </div>

      <div class="field-inline">
        <span class="label-inline">${french ? "Localité" : "Plaats"}</span>
        <span class="line-inline"></span>
      </div>

      <div class="field-inline">
        <span class="label-inline">${french ? "E-mail" : "Email"}</span>
        <span class="line-inline"></span>
      </div>

      
    </div>
  </div>
</div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>${french ? "Description" : "Omschrijving"}</th>
                    <th style="text-align:right">${french ? "Prix" : "Prijs"}</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows}
                </tbody>
              </table>
            </div>

            <div class="summary">
  <div class="summary-left">
    <div class="summary-line">
      <span>${french ? "Acompte" : "Voorschot"}</span>
      <span class="line-fill"></span>
    </div>

    <div class="summary-line">
      <span>${productForOffer.showroomOffer?.pickupOnly ? (french ? 'Retrait sur place' : 'Afhaling') : (french ? 'Délai de livraison' : 'Leveringstermijn')}</span>
      <span class="${deliveryTermText ? 'line-fill line-value' : 'line-fill'}">${escapeHtml(deliveryTermText)}</span>
    </div>
  </div>
  
  <div class="summary-box">
    <div class="summary-row">
      <span>${french ? "Sous-total hors TVA" : "Subtotaal excl. btw"}</span>
      <strong>${quoteEuro(subtotal)}</strong>
    </div>
    <div class="summary-row">
      <span>${french ? "TVA à 21 %" : "21% btw"}</span>
      <strong>${quoteEuro(btw)}</strong>
    </div>
    <div class="summary-row total">
      <span>${french ? "Total TTC" : "Totaal"}</span>
      <strong>${quoteEuro(totalIncl)}</strong>
    </div>
  </div>
</div>


          </div>

<div class="bottom-fixed">
            <div class="signature-section">
  <div class="signature-grid">
    <div class="signature-box">
      <div class="signature-label">${french ? "Nom de l’acheteur" : "Naam koper"}</div>
      <div class="signature-line"></div>
    </div>

    <div class="signature-box">
      <div class="signature-label">${french ? "Signature de l’acheteur" : "Handtekening koper"}</div>
      <div class="signature-line"></div>
    </div>

    <div class="signature-box">
      <div class="signature-label">${french ? "Nom du vendeur" : "Naam verkoper"}</div>
      <div class="signature-line"></div>
    </div>

    <div class="signature-box">
      <div class="signature-label">${french ? "Signature du vendeur" : "Handtekening verkoper"}</div>
      <div class="signature-line"></div>
    </div>
  </div>
</div>

            <div class="terms">
  <h4 class="terms-title">${french ? "Remarques" : "Opmerkingen"}</h4>
  <ul>
    ${termsHtml}
  </ul>
</div>
            <div class="footer">
              <div>${french ? "Cordialement," : "Met vriendelijke groeten,"}<br><strong>${french ? "L’équipe Sunspa de Bruges et de Lievegem" : "Team Sunspa Brugge/Lievegem"}</strong></div>
              <div>Wellnessmarkt BV | BE 0843 104 796 | BE75 3800 1777 8151<br>
              Sunspa Benelux | 0483 39 99 67 | sunspabrugge@gmail.com/gentsunspa@gmail.com</div>
            </div>
          </div>
        </div>
        ${electricalSchemaHtml}

        ${autoPrintScript}
      </body>
    </html>
  `;

  if (!autoPrint) {
    showOfferPreview(offerHtml);
    return;
  }

  win.document.open();
  win.document.write(offerHtml);
  win.document.close();
  translatePrintWindow(win);
}

function renderProduct(p) {
  currentProduct = p;
  const soldStamp = document.querySelector('.product-image-frame .sold-stamp');
  if (soldStamp) soldStamp.hidden = !p.showroomOffer?.sold;
  SAUNA_ACCESSORIES.forEach(({ id }) => { if ($(id)) $(id).checked = false; });
  if ($('customInstallationPrice')) $('customInstallationPrice').value = '';
  if ($('infraredInstallationFloor')) $('infraredInstallationFloor').value = '';

  const type = p.type || '';
  const colorSelects = document.querySelector('.color-selects');
  const showSpaColors = hasSpaColorOptions(type);
  const hasVariants = setupVariantOptions(p);
  const hasOverkappingScreenOptions = setupOverkappingScreenOptions(p);

  if (colorSelects) {
    colorSelects.style.display = showSpaColors ? 'grid' : 'none';
  }
  wireSpaColorSwatches();

  const cabinetSelect = $('spaCabinetColor');
  if (cabinetSelect && showSpaColors) {
    let colors = [];
    const merk = getMerk(p).toLowerCase();
    const title = titleNorm(p?.title);

    if (isPythonSpaProduct(p)) {
      colors = ['Cedar'];
    } else if (isBullfrogProduct(p)) {
      colors = ['ebony', 'timber'];
    } else if (isSwimspa(type) || title.includes('aquavera') || title.includes('goldline') || title.includes('gold line')) {
      colors = ['graphite', 'grey'];
    } else if (merk.includes('vogue')) {
      colors = ['taupe', 'black', 'grey'];
    } else if (merk.includes('elite')) {
      colors = ['palm black', 'ancient grey'];
    } else {
      colors = ['graphite', 'grey', 'chocolate'];
    }

    cabinetSelect.innerHTML = colors
      .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join('');
  }
  enforceShowroomPackage();
  updateSpaColorSwatches();
  updateSpaStockDelivery();

  toggleBullfrogUi(p);
  syncProductTypeClasses(p);

  if (productTitle) productTitle.textContent = p.title || '—';
  syncProductPriceDisplay();
  if (productType) productType.textContent = (p.type || '').toUpperCase();

  const optionsWrap = document.querySelector('.options');
  if (optionsWrap) {
    optionsWrap.style.display = isOverkapping(type) && !hasVariants && !hasOverkappingScreenOptions ? 'none' : '';
  }

  wireProductImageCarousel();
  renderProductImageCarousel(p);
  setupOverkappingAccessoryImages(p);

  if (productSpecs) {
    productSpecs.innerHTML = specTableHtml(p);
  }

  if (backToOverview) {
    backToOverview.href = getBackToOverviewHref(p);
  }

  if (sixPercentPrint) {
    const showSixPercentForm = isMainOverkappingProduct(p);
    sixPercentPrint.style.display = showSixPercentForm ? '' : 'none';
    sixPercentPrint.onclick = showSixPercentForm
      ? () => {
          printSixPercentForm();
        }
      : null;
  }

  if (productPrint) {
    productPrint.addEventListener('click', function () {
      printProductFiche(p);
    });
  }

  if (offerPrint) {
    offerPrint.addEventListener('click', function () {
      printOfferte({ autoPrint: true });
    });
  }

  if (offerPreview) {
    offerPreview.addEventListener('click', function () {
      printOfferte({ autoPrint: false });
    });
  }

  if ($('optInstall')) $('optInstall').checked = true;
  if ($('optCoverTrap')) $('optCoverTrap').checked = true;
  if ($('optCoverlift')) $('optCoverlift').checked = false;
  if ($('optCoverlift2')) $('optCoverlift2').checked = false;
  if ($('optPralines')) $('optPralines').checked = true;
  if ($('optMaint')) $('optMaint').checked = false;
  if ($('optSpaBalancer')) $('optSpaBalancer').checked = false;
  if ($('optDigitalTester')) $('optDigitalTester').checked = false;
  if ($('optSwimFilterset')) $('optSwimFilterset').checked = false;
  if ($('optWarmtepompQty')) $('optWarmtepompQty').value = '0';
  document.querySelectorAll('input[name="barrelStove"]').forEach(input => {
    input.checked = input.value === p.showroomOffer?.configurableHeater?.defaultId;
  });
  if ($('optBarrelRoofShingles')) $('optBarrelRoofShingles').checked = false;
  if ($('optBarrelRoofHeather')) $('optBarrelRoofHeather').checked = false;
  if ($('optBarrelRoofDesign')) $('optBarrelRoofDesign').checked = false;
  if ($('optBarrelInfraredModuleQty')) $('optBarrelInfraredModuleQty').value = '0';

  if (window.SunspaI18n?.isFrench?.()) {
    const maintLabel = document.querySelector('#optMaintRow .opt-label');
    if (maintLabel && !isBullfrogProduct(p)) maintLabel.textContent = "Kit d'entretien";
  }

  wireCustomerHandlers();
  wireOptionHandlers();
  wireProductLayoutResize();
  updateOptionUI();

  if (productPage) productPage.style.display = '';
  window.SunspaI18n?.translateDocument(document);
  scheduleProductConfiguratorHeightSync();
}

async function init() {
  const productId = getProductIdFromUrl();
  if (!productId) {
    showError('Geen product-id in de URL.');
    return;
  }

  const products = await loadProducts();
  const product = products.find(p => String(p.id) === String(productId));

  if (!product) {
    showError('Product niet gevonden.');
    return;
  }

  renderProduct(product);
}

init().catch(e => {
  console.error(e);
  showError(String(e.message || e));
});

window.SunspaStockStatus.subscribe(stockData => {
  productPromoStock = stockData;
  if (currentProduct) updateOptionUI();
  const wrap = $('spaStockDelivery');
  if (!currentProduct || currentProduct.showroomOffer || !wrap) return;
  if (!hasSpaColorOptions(currentProduct.type) && !isSaunaStockProduct(currentProduct)) return;
  wrap.hidden = false;
  if (!window.SunspaStockStatus.isFresh(stockData)) {
    wrap.textContent = window.SunspaStockStatus.describe(stockData);
    return;
  }
  if (hasSpaColorOptions(currentProduct.type)) renderSpaStockDelivery(currentProduct, stockData);
  else renderSaunaStockDelivery(currentProduct, stockData);
  const stamp = document.createElement('small');
  stamp.textContent = window.SunspaStockStatus.describe(stockData);
  wrap.appendChild(stamp);
});
