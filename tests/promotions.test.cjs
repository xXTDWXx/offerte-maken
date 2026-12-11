const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const products = JSON.parse(read('products.json')).products;
const stockData = JSON.parse(read('spa-stock.json'));
let clock = Date.parse(stockData.generatedAt) + 60 * 1000;
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [clock])); }
  static now() { return clock; }
}
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, { value: '', checked: false, style: {}, dataset: {},
    setAttribute() {}, removeAttribute(name) { if (name === 'data-promo-kind') delete this.dataset.promoKind; },
    classList: { add() {}, remove() {}, toggle() {} }, closest() { return null; } });
  return elements.get(id);
}
const context = vm.createContext({ URL, URLSearchParams, Intl, console, Date: Clock, setInterval() {},
  window: { addEventListener() {}, SunspaI18n: { isFrench: () => false } },
  document: { baseURI: 'https://xxtdwxx.github.io/offerte-maken/', addEventListener() {},
    getElementById: element, querySelector: () => null, querySelectorAll: () => [] } });
vm.runInContext(read('stock-status.js'), context);
vm.runInContext(read('promotions.js'), context);
vm.runInContext(read('showroom-models.js'), context);
vm.runInContext(read('product.js').split('init().catch')[0], context);
const api = context.window.SunspaPromotions;
const byId = id => products.find(p => p.id.endsWith('::' + id));
function configure(product, { inner = 'Silver Marble', cabinet = 'graphite', confirm = false, data = stockData } = {}) {
  element('spaInnerColor').value = inner;
  element('spaCabinetColor').value = cabinet;
  element('promoStockConfirmed').checked = confirm;
  context.testData = data;
  context.testProduct = product;
  vm.runInContext('currentProduct = testProduct; selectedVariant = null; productPromoStock = testData;', context);
}
const lines = () => vm.runInContext('getSelectedOfferLines()', context);
const actual = () => vm.runInContext('getCurrentProductPriceValue()', context);
const html = () => vm.runInContext('getCurrentProductPriceHtml()', context);
const campaign = products.filter(p => p.sale_campaign === 'zorgeloos-2026');
assert.equal(campaign.length, 26);
for (const p of campaign) {
  const offer = api.getOffer(p);
  assert.ok(offer.stockOnly, p.id);
  if (offer.kind === 'vat') assert.equal(Math.round(p.price / 1.21 * 100) / 100, offer.actionPrice, p.id);
  if (offer.kind === 'half') assert.equal(p.price / 2, offer.actionPrice, p.id);
  if (offer.manualStock) {
    configure(p);
    assert.equal(actual(), p.price, p.id + ' cannot discount unverified stock');
    assert.ok(!lines().some(line => line.price < 0));
    configure(p, {confirm: true});
  } else {
    const cabinet = p.id === 'spa::myspa-quebec' ? 'grey' : 'graphite';
    const inner = p.id === 'spa::myspa-double-dutch' ? 'Oceanwave' : 'Silver Marble';
    configure(p,{cabinet,inner});
  }
  assert.equal(actual(), offer.actionPrice, p.id);
  const items = lines();
  assert.equal(items[0].price, offer.originalPrice, p.id);
  assert.equal(items[1].price, -offer.discount, p.id);
  assert.equal(Math.round((items[0].price + items[1].price) * 100) / 100, offer.actionPrice, p.id);
  assert.match(items[1].label, /voorraadmodellen.*31 december/);
  assert.match(html(), offer.kind === 'vat' ? /btw-voordeel/ : /50% korting/);
  const badge = element('badge');
  api.renderBadge(badge, p, api.getCatalogAction(p, stockData));
  assert.equal(badge.dataset.promoKind, offer.kind);
  assert.match(badge.innerHTML, /<svg/);
}
for (const [id, inner, cabinet] of [
  ['myspa-nashville','Pure White','graphite'],
  ['myspa-quebec','Silver Marble','graphite'],
  ['myspa-double-dutch','Silver Marble','graphite'],
  ['myspa-double-dutch','Oceanwave','grey']
]) {
  const p = byId(id);
  configure(p,{inner,cabinet});
  assert.equal(actual(), p.price, id + ' wrong shell × cabinet');
  assert.ok(!lines().some(line => line.price < 0));
}
for (const data of [null, {...stockData, generatedAt:'2026-01-01T10:00:00Z'},
  {...stockData, models:[{key:'nashville',currentTotal:0,incomingTotal:20,cabinets:[
    {color:'graphite',currentTotal:0,innerColors:[{color:'Silver Marble',count:20}]}
  ]}]}]) {
  configure(byId('myspa-nashville'),{data});
  assert.equal(actual(),7250,'stale/incoming stock must not grant action');
}
const noCampaign = ['barrelsauna-tr170','barrelsauna-tr400-–-half-glas','bullfrog-a8l-select','bullfrog-m9','myspa-houston','traditionele-combi-sauna-chaleur'];
for (const id of noCampaign) assert.equal(api.getOffer(byId(id)), null, id);
for (const [id, amount] of [
  ['i100-infrarood-sauna',3250],['i120-infrarood-sauna',3495],['130-infrarood-sauna',3895],
  ['i150-infrarood-sauna',3950],['160-infrarood-sauna',4495],['i170-infrarood-sauna',4450],['i160c-infrarood-sauna',4950],
  ['full-spectrum-exclusive-9101c',1145],['sauna-full-spectrum-black-front-9101c',1145]
]) {
  assert.equal(api.getOffer(byId(id)),null,id);
  assert.equal(byId(id).price,amount,id);
}
const demos = context.window.SunspaShowroomModels.createProducts(products);
for (const p of demos) {
  configure(p,{confirm:true});
  assert.equal(api.getAction(p), null);
  const items = lines();
  assert.equal(Math.round(items.reduce((sum, line) => sum + line.price, 0) * 100) / 100, p.showroomOffer.total);
  assert.ok(!items.some(line => /btw-voordeel/.test(line.label)));
  const badge = element('demoBadge');
  api.renderBadge(badge,p);
  assert.equal(badge.hidden, Boolean(p.showroomOffer.sold));
}
assert.equal(api.price(demos.find(p => p.id === 'showroom::bullfrog-a7d-select-brugge')), 18895);
assert.equal(api.price(byId('sunspa-serenza')), 5395);
const jan = Date.parse('2027-01-01T00:00:00+01:00');
for(const p of campaign) {
  assert.ok(api.getOffer(p, jan - 1));
  assert.equal(api.getOffer(p, jan),null);
}
clock = jan;
configure(byId('bullfrog-a8l-choice'),{confirm:true});
assert.equal(actual(),22808.5);
assert.ok(!lines().some(line => line.price < 0));
for (const name of ['index.html','category.html','actie.html','product.html']) {
  const html = read(name);
  assert.ok(html.indexOf('src="promotions.js?') < html.search(/src="(?:app|category|product)\.js/));
  assert.match(html,/data-promo-badge/);
}
console.log('PASS: 26 verified campaign prices, exact current inventory, manual gate, date, ordinary IR prices, fixed showroom totals and overlays.');
