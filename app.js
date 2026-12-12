// Sunspa catalogus - overzichtspagina
// Klik op een product gaat naar product.html?id=PRODUCT_ID

const PRODUCTS_URL = new URL('products.json?v=voorraad-20261211', document.baseURI).toString();
const OVERKAPPING_URL = new URL('overkapping.json?v=20261018', document.baseURI).toString();

// --- Catalog refs
const elGrid = document.getElementById('grid');
const tpl = document.getElementById('cardTpl');

const elSearch = document.getElementById('search');
const elType = document.getElementById('typeFilter');
const elMerk = document.getElementById('merkFilter');
const personenFilter = document.getElementById('personenFilter');
const personenField = document.getElementById('personenField');
const elSort = document.getElementById('sort');
const elClear = document.getElementById('btnClear');

const errorBox = document.getElementById('errorBox');
const errorText = document.getElementById('errorText');
const resultMeta = document.getElementById('resultMeta');
const activeChips = document.getElementById('activeChips');

let products = [];
let filtered = [];
let searchFrame = 0;
let spaStockData = null;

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

function normalize(s) {
  return (s ?? '').toString().toLowerCase().trim();
}

function isOverkappingProduct(product) {
  const type = normalize(product?.type);
  return type === 'overkapping' || type === 'overkappingen';
}

function isProductVisible(product) {
  return product?.hidden !== true && product?.visible !== false;
}

function escapeHtml(s) {
  return (s ?? '').toString()
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getShowrooms(p) {
  const value = p?.showroom || p?.showrooms || getSpecValue(p, 'Showroom') || '';
  const extra = p?.showroom_extra || [];
  const primary = Array.isArray(value)
    ? value.filter(Boolean)
    : (typeof value === 'string' ? value.split(',').map(s => s.trim()).filter(Boolean) : []);
  const additions = Array.isArray(extra)
    ? extra.filter(Boolean)
    : (typeof extra === 'string' ? extra.split(',').map(s => s.trim()).filter(Boolean) : []);

  return [...new Set([...primary, ...additions])];
}

async function fetchProductItems(url, { force = false, label = 'producten' } = {}) {
  const fetchUrl = new URL(url);
  if (force) fetchUrl.searchParams.set('t', Date.now());
  const res = await fetch(fetchUrl, { cache: force ? 'no-store' : 'default' });

  if (!res.ok) {
    throw new Error(`Kan ${label} niet laden (${res.status})`);
  }

  const json = await res.json();
  const items = Array.isArray(json) ? json : (json.products || []);

  if (!Array.isArray(items)) return [];
  return items;
}

async function loadProducts({ force = false } = {}) {
  const [catalogProducts, overkappingProducts] = await Promise.all([
    fetchProductItems(PRODUCTS_URL, { force, label: 'products.json' }),
    fetchProductItems(OVERKAPPING_URL, { force, label: 'overkapping.json' })
  ]);

  return [...catalogProducts, ...overkappingProducts].filter(isProductVisible);
}

function enrichProduct(product) {
  product._merk = getMerk(product);
  product._personen = getAantalPersonen(product);
  product._searchBlob = productSearchBlob(product);
  product._topSpecs = topSpecs(product);
  product._showrooms = getShowrooms(product);
  return product;
}

function scheduleApplyFilters() {
  if (searchFrame) cancelAnimationFrame(searchFrame);
  searchFrame = requestAnimationFrame(() => {
    searchFrame = 0;
    applyFilters();
  });
}

function getSpecValue(p, label) {
  const specs = p?.specs;

  if (!specs) return '';

  // Geval 1: specs is een array
  if (Array.isArray(specs)) {
    const found = specs.find(s => normalize(s?.label) === normalize(label));
    return found?.value || '';
  }

  // Geval 2: specs is een object
  if (typeof specs === 'object') {
    const key = Object.keys(specs).find(k => normalize(k) === normalize(label));
    return key ? specs[key] : '';
  }

  return '';
}

function getMerk(p) {
  return (
    p?.brand ||
    p?.merk ||
    getSpecValue(p, 'Merk') ||
    ''
  );
}

function getProductAction(product) {
  return window.SunspaPromotions?.getCatalogAction(product, spaStockData) || null;
}

function discountLabel() {
  return window.SunspaI18n?.isFrench?.() ? 'Réduction' : 'Korting';
}

function productPriceHtml(p) {
  const action = getProductAction(p);

  if (!action) {
    const prefix = p.variant_label === 'Uitvoering' && p.variants?.length
      ? (window.SunspaI18n?.isFrench?.() ? 'À partir de ' : 'Vanaf ') : '';
    return escapeHtml(p.price_display || prefix + euro(p.price || 0));
  }

  return `
    <span class="price-current">${escapeHtml(euro(action.actionPrice))}</span>
    <span class="price-action-note">${escapeHtml(discountLabel() + ' ' + euro(action.discount))}</span>
  `;
}

function getAantalPersonen(p) {
  return (
    getSpecValue(p, 'Aantal personen') ||
    getSpecValue(p, 'Aantal zitplaatsen') ||
    getSpecValue(p, 'Zitplaatsen') ||
    ''
  );
}

function buildTypeFilter(items) {
  if (!elType) return;

  const currentValue = elType.value || '';

  const types = Array.from(
    new Set(
      items
        .map(p => (p?.type ?? '').toString().trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, 'nl'));

  elType.innerHTML =
    '<option value="">Alle types</option>' +
    types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

  if (types.includes(currentValue)) {
    elType.value = currentValue;
  }
}

function buildMerkFilter(items) {
  if (!elMerk) return;

  const currentValue = elMerk.value || '';

  const merken = Array.from(
    new Set(
      items
        .map(p => getMerk(p))
        .map(m => (m ?? '').toString().trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, 'nl'));

  elMerk.innerHTML =
    '<option value="">Alle merken</option>' +
    merken.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');

  if (merken.includes(currentValue)) {
    elMerk.value = currentValue;
  }
}

function buildPersonenFilter(items) {
  if (!personenFilter || !personenField) return;

  const selectedType = elType ? normalize(elType.value) : '';
  const isSpaSelected = selectedType === 'spa' || selectedType === "spa's";

  if (!isSpaSelected) {
    personenFilter.innerHTML = '<option value="">Alle aantallen personen</option>';
    personenFilter.value = '';
    personenField.style.display = 'none';
    return;
  }

  const currentValue = personenFilter.value || '';

  const personen = Array.from(
    new Set(
      items
        .filter(p => {
          const type = normalize(p?.type);
          return type === 'spa' || type === "spa's";
        })
        .map(p => getAantalPersonen(p))
        .map(v => (v ?? '').toString().trim())
        .filter(Boolean)
    )
  ).sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);

    if (!Number.isNaN(na) && !Number.isNaN(nb)) {
      return na - nb;
    }

    return a.localeCompare(b, 'nl');
  });

  personenFilter.innerHTML =
    '<option value="">Alle aantallen personen</option>' +
    personen.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');

  personenField.style.display = '';

  if (personen.includes(currentValue)) {
    personenFilter.value = currentValue;
  }
}

function normalizeCatalogSearch(value) {
  const text = normalize(value);
  return window.SunspaI18n?.isFrench?.()
    ? text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‐‑‒–—−]/g, '-').replace(/[’‘]/g, "'").replace(/\s+/g, ' ')
    : text;
}

function productSearchBlob(p) {
  const bullets = Array.isArray(p?.bullets) ? p.bullets : [];
  const specs = Array.isArray(p?.specs) ? p.specs.map(s => [s.label, s.value]) : Object.entries(p?.specs || {});
  const raw = [p?.title, p?.type, getMerk(p), bullets.join(' | '), specs.map(([key, value]) => `${key}: ${value}`).join(' | ')];
  const i18n = window.SunspaI18n;
  if (i18n?.isFrench?.()) {
    const categories = {
      spa: 'Spa', zwemspa: 'Zwemspa', barrelsauna: 'Barrelsauna', infrarood: 'Infrarood',
      'combi sauna': 'Combi sauna', sauna: 'Finse sauna', 'sauna pod': 'Sauna pod',
      overkapping: 'Overkapping', overkappingen: 'Overkappingen'
    };
    raw.push(i18n.t(p?.title || ''), i18n.t(categories[normalize(p?.type)] || p?.type || ''),
      ...bullets.map(value => i18n.t(value)),
      ...specs.map(([key, value]) => `${i18n.t(key)} : ${i18n.t(value)}`));
  }
  return normalizeCatalogSearch(raw.join(' '));
}

function topSpecs(p) {
  const want = [
    'Merk',
    'Afmeting',
    'Producttype',
    'Kleur',
    'Breedte',
    'Diepte',
    'Aantal personen',
    'Zitplaatsen',
    'Ligplaatsen',
    'Aantal jets'
  ];
  const picked = [];

  for (const key of want) {
    const value = key === 'Merk' ? getMerk(p) : getSpecValue(p, key);
    if (value) {
      picked.push(`${escapeHtml(key)}: ${escapeHtml(value)}`);
    }
  }

  if (!picked.length) {
    if (Array.isArray(p?.specs)) {
      for (const s of p.specs.slice(0, 3)) {
        picked.push(`${escapeHtml(s.label)}: ${escapeHtml(s.value)}`);
      }
    } else if (p?.specs && typeof p.specs === 'object') {
      for (const [key, value] of Object.entries(p.specs).slice(0, 3)) {
        picked.push(`${escapeHtml(key)}: ${escapeHtml(value)}`);
      }
    }
  }

  return picked.slice(0, 4).join('<br>');
}

function getProductUrl(p) {
  const id = encodeURIComponent(p?.id || '');
  const url = `product.html?id=${id}`;
  return window.SunspaI18n?.localizeUrl(url) || url;
}

function updateMeta() {
  if (!resultMeta) return;
  resultMeta.textContent = `${filtered.length} producten`;
}

function renderActiveChips() {
  if (!activeChips) return;

  const chips = [];

  if (elType?.value) chips.push(`Type: ${elType.value}`);
  if (elMerk?.value) chips.push(`Merk: ${elMerk.value}`);
  if (personenFilter?.value) chips.push(`Personen: ${personenFilter.value}`);
  if (elSearch?.value) chips.push(`Zoek: ${elSearch.value}`);

  activeChips.innerHTML = chips
    .map(c => `<span class="chip">${escapeHtml(c)}</span>`)
    .join('');
}

function applyFilters() {
  const q = elSearch ? normalizeCatalogSearch(elSearch.value) : '';
  const type = elType ? elType.value : '';
  const merk = elMerk ? elMerk.value : '';
  const personen = personenFilter ? personenFilter.value : '';
  const sort = elSort ? elSort.value : 'relevance';

  buildPersonenFilter(products);

  filtered = products.filter(p => {
    if (type && p.type !== type) return false;

    if (merk) {
      const productMerk = p._merk || getMerk(p);
      if (productMerk !== merk) return false;
    }

    if (personen) {
      const productPersonen = p._personen || getAantalPersonen(p);
      if (productPersonen !== personen) return false;
    }

    if (q && !(p._searchBlob || productSearchBlob(p)).includes(q)) return false;

    return true;
  });

  if (sort === 'priceAsc') {
    filtered.sort((a, b) => window.SunspaPromotions.price(a, spaStockData) - window.SunspaPromotions.price(b, spaStockData));
  } else if (sort === 'priceDesc') {
    filtered.sort((a, b) => window.SunspaPromotions.price(b, spaStockData) - window.SunspaPromotions.price(a, spaStockData));
  } else if (sort === 'titleAsc') {
    filtered.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'nl'));
  }

  renderGrid();
  updateMeta();
  renderActiveChips();
}

function renderGrid() {
  if (!elGrid || !tpl) return;

  elGrid.innerHTML = '';
  const frag = document.createDocumentFragment();

  for (const p of filtered) {
    const node = tpl.content.cloneNode(true);

    const card = node.querySelector('.card');
    const cardLink = node.querySelector('[data-open]');
    const img = node.querySelector('.card-img');
    const badge = node.querySelector('[data-badge]');
    const showroomBadge = node.querySelector('[data-showroom]');
    const stockStatus = node.querySelector('[data-stock-status]');
    const title = node.querySelector('[data-title]');
    const price = node.querySelector('[data-price]');
    const specs = node.querySelector('[data-specs]');

    const showrooms = p._showrooms || getShowrooms(p);

    if (card) {
      card.classList.toggle('card--overkapping', isOverkappingProduct(p));
    }

if (showroomBadge) {
  if (showrooms.length) {
    showroomBadge.textContent = `📍 ${showrooms.join(' • ')}`;
    showroomBadge.style.display = '';
  } else {
    showroomBadge.style.display = 'none';
  }
}

    if (stockStatus) {
      const available = window.SunspaStockStatus?.getAvailability?.(p, spaStockData);
      stockStatus.hidden = typeof available !== 'boolean';
      stockStatus.classList.toggle('stock-dot--available', available === true);
      stockStatus.classList.toggle('stock-dot--unavailable', available === false);
      stockStatus.title = available === true ? 'Op voorraad' : (available === false ? 'Niet op voorraad' : '');
      stockStatus.setAttribute('aria-label', stockStatus.title);
    }

    if (img) {
      img.decoding = 'async';
      img.src = p.image || '';
      img.alt = p.title || 'Product';
      img.onerror = () => {
        img.style.display = 'none';
      };
    }

    if (badge) badge.textContent = (p.type || '').toUpperCase();
    if (title) title.textContent = p.title || '';
    if (price) price.innerHTML = productPriceHtml(p);
    const promoBadge = node.querySelector('[data-promo-badge]');
    window.SunspaPromotions?.renderBadge(promoBadge, p, getProductAction(p));
    if (card && promoBadge) card.classList.toggle('card--promotion', !promoBadge.hidden);
    if (specs) specs.innerHTML = p._topSpecs || topSpecs(p);

    if (cardLink) {
      cardLink.setAttribute('type', 'button');
      cardLink.addEventListener('click', () => {
        window.location.href = getProductUrl(p);
      });
    }

    frag.appendChild(node);
  }

  elGrid.appendChild(frag);
}

function showError(msg) {
  if (!errorBox || !errorText) return;
  errorBox.style.display = '';
  errorText.textContent = msg;
}

async function init() {
  const [loadedProducts, stockData] = await Promise.all([
    loadProducts({ force: false }),
    window.SunspaStockStatus?.load?.() || Promise.resolve(null)
  ]);
  spaStockData = stockData;
  products = loadedProducts.map(enrichProduct);
  buildTypeFilter(products);
  buildMerkFilter(products);
  buildPersonenFilter(products);
  applyFilters();
}

if (elSearch) elSearch.addEventListener('input', scheduleApplyFilters);

if (elType) {
  elType.addEventListener('change', () => {
    if (personenFilter) personenFilter.value = '';
    applyFilters();
  });
}

if (elMerk) {
  elMerk.addEventListener('change', applyFilters);
}

if (personenFilter) {
  personenFilter.addEventListener('change', applyFilters);
}

if (elSort) {
  elSort.addEventListener('change', applyFilters);
}

if (elClear) {
  elClear.addEventListener('click', () => {
    if (elSearch) elSearch.value = '';
    if (elType) elType.value = '';
    if (elMerk) elMerk.value = '';
    if (personenFilter) personenFilter.value = '';
    if (elSort) elSort.value = 'relevance';
    applyFilters();
  });
}

init().catch(e => {
  console.error(e);
  showError(String(e.message || e));
});

window.SunspaStockStatus.subscribe(data => {
  spaStockData = data;
  if (products.length) applyFilters();
});
