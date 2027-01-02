(function () {
  const optionPrices = Object.freeze({
    install_bullfrog: 895,
    bullfrog_cover_trap_unit: 699,
    coverlift_unit: 189,
    spa_balancer_package_unit: 189
  });
  const includedOptionsTotal = Object.values(optionPrices).reduce((sum, price) => sum + price, 0);
  const offers = [
    {
      id: 'showroom::lucca-finse-sauna-kortrijk',
      productId: 'sauna::lucca-finse-sauna-cabine',
      title: 'Lucca Finse Sauna',
      location: 'Kortrijk',
      total: 5950,
      configurableHeater: { defaultId: 'kip-45', defaultPrice: 310, installation: 695, defaultLabel: 'Harvia KIP 4,5 kW', allowedIds: ['vega-35', 'kip-45'] }
    },
    {
      id: 'showroom::infra4health-i160c-kortrijk',
      productId: 'sauna::i160c-infrarood-sauna',
      title: 'Infra4Health i160C hoekcabine',
      location: 'Kortrijk',
      basePrice: 2500,
      total: 2500,
      pickupOnly: true
    },
    {
      id: 'showroom::traditionele-combi-sauna-brugge',
      productId: 'sauna::traditionele-combi-sauna',
      location: 'Brugge',
      basePrice: 3000,
      total: 3000,
      pickupOnly: true
    },
    {
      id: 'showroom::traditionele-combi-sauna-kortrijk',
      productId: 'sauna::traditionele-combi-sauna',
      location: 'Kortrijk',
      basePrice: 3000,
      total: 3000,
      pickupOnly: true
    },
    {
      id: 'showroom::barrelsauna-tr230-x-panorama-gent',
      productId: 'sauna::barrelsauna-tr230-x-–-panorama',
      location: 'Gent',
      basePrice: 6795,
      total: 6795,
      fixedPackage: { installation: 995, radiusKm: 50, heater: 495, shingles: 375 },
      images: [
        { src: 'images/showroom/barrelsauna-tr230-x-gent-vooraanzicht.webp', label: 'TR230-X Panorama showroommodel Gent — vooraanzicht' },
        { src: 'images/showroom/barrelsauna-tr230-x-gent-zijaanzicht.webp', label: 'TR230-X Panorama showroommodel Gent — zijaanzicht' }
      ]
    },
    { id: 'showroom::bullfrog-m7-gent', productId: 'spa::bullfrog-m7', location: 'Gent', sold: true, innerColor: 'Solitude', cabinetColor: 'Ebony', total: 21495,
      images: [
        { src: 'images/showroom/bullfrog-m7-gent-vooraanzicht.jpeg', label: 'M7 showroommodel Gent — vooraanzicht' },
        { src: 'images/showroom/bullfrog-m7-gent-binnenzijde.jpeg', label: 'M7 showroommodel Gent — binnenzijde' }
      ]
    },
    { id: 'showroom::bullfrog-a7d-select-brugge', productId: 'spa::bullfrog-a7d-select', location: 'Brugge', innerColor: 'Snow', cabinetColor: 'Ebony', total: 18895 },
    { id: 'showroom::bullfrog-a7l-choice-gent', productId: 'spa::bullfrog-a7l-choice', location: 'Gent', innerColor: 'Mist', cabinetColor: 'Coastal Grey', total: 16995,
      images: [
        { src: 'images/showroom/bullfrog-a7l-choice-gent-vooraanzicht.jpeg', label: 'A7L Choice showroommodel Gent — vooraanzicht' },
        { src: 'images/showroom/bullfrog-a7l-choice-gent-binnenzijde.jpeg', label: 'A7L Choice showroommodel Gent — binnenzijde' }
      ]
    }
  ];

  function createProducts(products) {
    return offers.map(offer => {
      const source = products.find(product => product.id === offer.productId);
      if (!source) throw new Error(`Showroommodel niet gevonden: ${offer.productId}`);
      const specs = Array.isArray(source.specs)
        ? source.specs
        : Object.entries(source.specs || {}).map(([label, value]) => ({ label, value }));
      return {
        ...source,
        ...(offer.images?.length ? { image: offer.images[0].src, gallery_images: offer.images, images: [], secondary_image: null } : {}),
        id: offer.id,
        title: `${offer.title ?? source.title} — showroommodel ${offer.location}`,
        showroom: offer.location,
        showroom_extra: [],
        showroomOffer: offer,
        price: offer.basePrice ?? source.price,
        price_display: '',
        sale_price: null,
        specs: [
          { label: 'Showroom', value: offer.location },
          ...(offer.innerColor && offer.cabinetColor
            ? [{ label: 'Kleur', value: `${offer.innerColor} / ${offer.cabinetColor}` }] : []),
          ...specs.filter(spec => {
            const label = String(spec.label).trim().toLowerCase();
            return !['showroom', 'kleur'].includes(label) &&
              !(offer.pickupOnly && label === 'garantie') &&
              !(offer.fixedPackage && label === 'exclusief' && /dakafwerking/i.test(spec.value));
          })
        ]
      };
    });
  }

  function getPackageLines(product, french = false) {
    const offer = product?.showroomOffer;
    const pack = offer?.fixedPackage;
    if (!pack) return [];
    return [
      {
        label: french
          ? `Montage (dans un rayon de ${pack.radiusKm} km du showroom de Gand à Lievegem)`
          : `Montage (binnen een straal van ${pack.radiusKm} km rond showroom Gent in Lievegem)`,
        price: pack.installation
      },
      { label: french ? 'Poêle de sauna' : 'Saunakachel', price: pack.heater },
      { label: french ? 'Bardeaux de toiture' : 'Dakshingles', price: pack.shingles }
    ];
  }

  function getPickupLabel(product) {
    const offer = product?.showroomOffer;
    if (!offer?.pickupOnly) return '';
    return window.SunspaI18n?.isFrench?.()
      ? `À retirer sur place à ${offer.location}`
      : `Zelf afhalen in ${offer.location}`;
  }

  function getPricing(product, selectedHeaterPrice) {
    const offer = product?.showroomOffer;
    if (!offer) return null;
    if (offer.pickupOnly) return { originalTotal: offer.total, total: offer.total, discount: 0, percentage: 0 };
    if (offer.configurableHeater) {
      const pack = offer.configurableHeater;
      const heater = Number.isFinite(selectedHeaterPrice) ? selectedHeaterPrice : pack.defaultPrice;
      const baseline = Math.round((Number(product.price) + pack.installation + pack.defaultPrice) * 100) / 100;
      const discount = Math.round((baseline - offer.total) * 100) / 100;
      const originalTotal = Math.round((Number(product.price) + pack.installation + heater) * 100) / 100;
      const total = Math.round((offer.total + heater - pack.defaultPrice) * 100) / 100;
      return { originalTotal, total, discount, percentage: discount / originalTotal * 100 };
    }
    const packageLines = getPackageLines(product);
    const optionTotal = packageLines.length
      ? packageLines.reduce((sum, line) => sum + line.price, 0)
      : includedOptionsTotal;
    const originalTotal = Math.round((Number(product.price) + optionTotal) * 100) / 100;
    const total = product.showroomOffer.total;
    const discount = Math.round((originalTotal - total) * 100) / 100;
    return { originalTotal, total, discount, percentage: discount / originalTotal * 100 };
  }

  window.SunspaShowroomModels = { optionPrices, createProducts, getPackageLines, getPickupLabel, getPricing };
})();
