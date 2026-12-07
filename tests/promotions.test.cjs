const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const products = JSON.parse(read('products.json')).products;
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, { value: '', checked: false, style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} }, closest() { return null; } });
  return elements.get(id);
}
const context = vm.createContext({ URL, URLSearchParams, Intl, console,
  window: { SunspaI18n: { isFrench: () => false } },
  document: { baseURI: 'https://xxtdwxx.github.io/offerte-maken/',
    getElementById: element, querySelector: () => null, querySelectorAll: () => [] } });
vm.runInContext(read('promotions.js'), context);
vm.runInContext(read('showroom-models.js'), context);
// Load real pricing/quotation functions; don't start network/UI initialization.
vm.runInContext(read('product.js').split('init().catch')[0], context);
const api = context.window.SunspaPromotions;
const active = products.filter(p => api.getAction(p));
assert.equal(active.length, 17);
for (const p of active) {
  const a = api.getAction(p);
  assert.ok(a.actionPrice > 0 && a.actionPrice < a.originalPrice, p.id);
  if (a.stockOnly) assert.equal(Math.round(a.originalPrice / 1.21 * 100) / 100, a.actionPrice, p.id);
  context.testProduct = p;
  vm.runInContext('currentProduct = testProduct; selectedVariant = null;', context);
  const lines = vm.runInContext('getSelectedOfferLines()', context);
  assert.equal(Math.round((lines[0].price + lines[1].price) * 100) / 100, a.actionPrice,
    p.id + ': quotation must subtract discount from Sunspa reference price');
  assert.equal(vm.runInContext('getCurrentProductPriceValue()', context), a.actionPrice);
  assert.match(lines[1].label, /Actieprijs/);
  assert.equal(lines[1].label.includes('voorraadmodellen'), a.stockOnly);
  assert.match(vm.runInContext('getCurrentProductPriceHtml()', context), /Actieprijs/);
}
assert.equal(api.getAction(products.find(p => p.id === 'spa::myspa-houston')), null);
assert.equal(api.getAction(products.find(p => p.id === 'sauna::barrelsauna-tr170')), null);
assert.equal(api.getAction(products.find(p => p.id === 'sauna::traditionele-combi-sauna-chaleur')), null);
assert.equal(api.getAction({ id: 'spa::bullfrog-m7', showroomOffer: { total: 21495 } }), null);
const showroom = context.window.SunspaShowroomModels.createProducts(products);
for (const p of showroom) {
  context.testProduct = p;
  vm.runInContext('currentProduct = testProduct; selectedVariant = null;', context);
  const lines = vm.runInContext('getSelectedOfferLines()', context);
  assert.equal(Math.round(lines.reduce((sum, line) => sum + line.price, 0) * 100) / 100, p.showroomOffer.total);
  assert.ok(!lines.some(line => line.label.includes('Actieprijs')));
}

for (const p of products.filter(p => p.variants?.length)) {
  context.testProduct = p;
  for (const variant of p.variants) {
    context.testVariant = variant;
    vm.runInContext('currentProduct = testProduct; selectedVariant = testVariant;', context);
    const lines = vm.runInContext('getSelectedOfferLines()', context);
    assert.equal(lines[0].price, variant.price);
    assert.ok(lines[0].label.includes(variant.label));
    assert.equal(vm.runInContext('getCurrentProductPriceValue()', context), variant.price);
  }
}
assert.equal(api.price(products.find(p => p.id === 'spa::sunspa-serenza')), 5395);
assert.equal(api.price(products.find(p => p.id === 'sauna::traditionele-combi-sauna')), 3250);
assert.equal(api.price(showroom.find(p => p.id === 'showroom::bullfrog-a7d-select-brugge')), 18895);
for (const name of ['index.html','category.html','actie.html','product.html']) {
  const html = read(name);
  const promotions = html.indexOf('src="promotions.js?');
  assert.ok(promotions >= 0 && promotions < html.search(/src="(?:app|category|product)\.js/));
}
console.log('PASS: catalogue prices, promotions, stock conditions, variants and showroom offers.');
