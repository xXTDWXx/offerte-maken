(function () {
  const STORAGE_KEY = "sunspa-language";
  const SUPPORTED_LANGUAGES = new Set(["nl", "fr"]);

  const exactFr = new Map(Object.entries({
    "Sunspa Catalogus": "Catalogue Sunspa",
    "Sunspa Categorie": "Catégorie Sunspa",
    "Product | Sunspa Catalogus": "Produit | Catalogue Sunspa",
    "Sunspa actie banner": "Bannière promotionnelle Sunspa",
    "Elektrische aansluiting | Sunspa Catalogus": "Raccordement électrique | Catalogue Sunspa",
    "Keuzehulp | Sunspa Catalogus": "Aide au choix | Catalogue Sunspa",
    "Stel je hottub samen": "Configurez votre bain nordique",

    "KASSA": "CAISSE",
    "Kassa": "Caisse",
    "SPA": "SPA",
    "Spa": "Spa",
    "ZWEMSPA": "SPA DE NAGE",
    "Zwemspa": "Spa de nage",
    "INFRAROOD": "INFRAROUGE",
    "Infrarood": "Infrarouge",
    "FINSE SAUNA": "SAUNA FINLANDAIS",
    "Finse sauna": "Sauna finlandais",
    "SAUNA POD": "SAUNA POD",
    "Sauna pod": "Sauna pod",
    "HOTTUB": "BAIN NORDIQUE",
    "Hottub": "Bain nordique",
    "OVERKAPPINGEN": "PERGOLAS",
    "Overkappingen": "Pergolas",
    "KEUZEHULP": "AIDE AU CHOIX",
    "Keuzehulp": "Aide au choix",
    "IN DE SHOWROOM": "EN SHOWROOM",
    "STROOMVEREISTEN": "EXIGENCES ÉLECTRIQUES",
    "ONZE ACTIES": "NOS PROMOTIONS",
    "Onze acties": "Nos promotions",
    "SHOWROOMMODELLEN": "MODÈLES D’EXPOSITION",
    "Showroommodellen | Sunspa Catalogus": "Modèles d’exposition | Catalogue Sunspa",
    "Showroommodel": "Modèle d’exposition",
    "Levering in overleg": "Livraison à convenir",
    "In overleg": "À convenir",
    "Inclusief levering & installatie, cover & trap, coverlift en Spa Balancer pakket.": "Livraison et installation, couverture et escalier, lève-couverture et pack Spa Balancer inclus.",
    "Menu": "Menu",
    "Snelle acties": "Actions rapides",
    "Categorieen": "Catégories",
    "Categorieën": "Catégories",
    "Extra": "Extra",

    "Bekijk details": "Voir les détails",
    "👉 Bekijk details": "👉 Voir les détails",
    "Bekijk product": "Voir le produit",
    "Bekijk op website": "Voir sur le site",
    "Bon printen": "Imprimer le ticket",
    "Technische gegevens": "Données techniques",
    "Print dit schema": "Imprimer ce schéma",
    "Opnieuw beginnen": "Recommencer",
    "Reset": "Réinitialiser",
    "Vorige": "Précédent",
    "Verder": "Continuer",
    "Vorige stap": "Étape précédente",
    "Samenvatting bekijken": "Voir le récapitulatif",

    "Fout": "Erreur",
    "Fout bij laden": "Erreur lors du chargement",
    "Controleer of products.json bestaat en bereikbaar is.": "Vérifiez que products.json existe et est accessible.",
    "Controleer of": "Vérifiez que",
    "bestaat en bereikbaar is.": "existe et est accessible.",
    "Geen specificaties beschikbaar.": "Aucune spécification disponible.",
    "Geen product-id in de URL.": "Aucun identifiant de produit dans l'URL.",
    "Product niet gevonden.": "Produit introuvable.",
    "Er staan nog geen producten in de bon.": "Aucun produit n'a encore été ajouté au ticket.",
    "Popup geblokkeerd door de browser.": "Fenêtre pop-up bloquée par le navigateur.",
    "Pop-up geblokkeerd. Sta pop-ups toe om de technische gegevens te printen.": "Fenêtre pop-up bloquée. Autorisez les pop-ups pour imprimer les données techniques.",
    "Pop-up geblokkeerd. Sta pop-ups toe om dit schema te printen.": "Fenêtre pop-up bloquée. Autorisez les pop-ups pour imprimer ce schéma.",

    "Categorie": "Catégorie",
    "Zoeken": "Rechercher",
    "Zoek product...": "Rechercher un produit...",
    "Product zoeken": "Rechercher un produit",
    "Reeks": "Gamme",
    "Sorteren": "Trier",
    "Relevantie": "Pertinence",
    "Prijs (laag → hoog)": "Prix (croissant)",
    "Prijs (hoog → laag)": "Prix (décroissant)",
    "Titel (A → Z)": "Titre (A → Z)",
    "Wissen": "Effacer",
    "Alle types": "Tous les types",
    "Alle merken": "Toutes les marques",
    "Type": "Type",
    "Merk": "Marque",
    "Personen": "Personnes",
    "Zoek": "Recherche",
    "Sortering": "Tri",
    "Prijs laag → hoog": "Prix croissant",
    "Prijs hoog → laag": "Prix décroissant",
    "Titel A → Z": "Titre A → Z",

    "Prijs": "Prix",
    "Product": "Produit",
    "Opties": "Options",
    "Totaal": "Total",
    "Totaal:": "Total :",
    "Totaalprijs": "Prix total",
    "Alle bedragen incl. btw & excl. kraankosten.": "Tous les montants s'entendent TVA comprise et hors frais de grue.",
    "Specificaties": "Spécifications",
    "Binnenkleur": "Couleur intérieure",
    "Omkastingkleur": "Couleur de l'habillage",
    "Afmeting": "Dimensions",
    "Afmetingen": "Dimensions",
    "Levering & installatie": "Livraison et installation",
    "Montage: gelijkvloers of verdieping *": "Montage : rez-de-chaussée ou étage *",
    "Gelijkvloers": "Rez-de-chaussée",
    "Verdieping": "Étage",
    "Cover & trap inclusief": "Couverture et escalier inclus",
    "Gratis bij bestelling": "Offert à la commande",
    "Gratis": "Offert",
    "Onderhoudspakket": "Kit d'entretien",
    "Filterset (zwemspa)": "Kit de filtres (spa de nage)",
    "Warmtepomp incl. afstelling*": "Pompe à chaleur avec réglage inclus*",
    "Houtkachel + rookafvoer": "Poêle à bois + conduit de fumée",
    "Elektrische kachel": "Poêle électrique",
    "Design dak": "Toiture design",
    "Infrarood module": "Module infrarouge",
    "-10% actie": "Action -10 %",
    "-10% op de Vogue spa": "-10 % sur le spa Vogue",
    "-10% op Myspa": "-10 % sur Myspa",

    "Datum": "Date",
    "Geldig tot": "Valable jusqu'au",
    "Kassabon": "Ticket de caisse",
    "Overzicht van de producten.": "Aperçu des produits.",
    "Particuliere verkoop": "Vente aux particuliers",
    "Totaal kassabedrag": "Montant total du ticket",
    "Geselecteerd product": "Produit sélectionné",
    "Klantgegevens": "Coordonnées du client",
    "Naam": "Nom",
    "Telefoon": "Téléphone",
    "Telefoon 2": "Téléphone 2",
    "Adres": "Adresse",
    "Plaats": "Localité",
    "Email": "E-mail",
    "Omschrijving": "Description",
    "Subtotaal": "Sous-total",
    "Subtotaal excl. btw": "Sous-total hors TVA",
    "21% BTW": "TVA 21 %",
    "21% btw": "TVA 21 %",
    "Voorschot": "Acompte",
    "Leveringstermijn": "Délai de livraison",
    "Naam koper": "Nom de l'acheteur",
    "Handtekening koper": "Signature de l'acheteur",
    "Naam verkoper": "Nom du vendeur",
    "Handtekening verkoper": "Signature du vendeur",
    "Opmerkingen": "Remarques",
    "Met vriendelijke groeten,": "Cordialement,",

    "Actie": "Promotion",
    "ACTIE OP MYSPA": "PROMOTION MYSPA",
    "Alleen op de MySpa-reeks geldt momenteel een actieprijs. De korting is direct verwerkt in de catalogus en op de offerte.": "Seule la gamme MySpa bénéficie actuellement d'un prix promotionnel. La réduction est directement intégrée au catalogue et à l'offre.",
    "21% btw-actie": "Action TVA 21 %",
    "De actieprijs wordt uitsluitend toegepast op de MySpa-reeks.": "Le prix promotionnel s'applique uniquement à la gamme MySpa.",
    "10% KORTING OP ALLE VOGUE & MYSPA MODELLEN": "10 % DE RÉDUCTION SUR TOUS LES MODÈLES VOGUE ET MYSPA",
    "Profiteer tijdelijk van extra voordeel op onze Vogue en MySpa modellen.": "Profitez temporairement d'un avantage supplémentaire sur nos modèles Vogue et MySpa.",
    "Tijdelijk voordeel": "Avantage temporaire",
    "Bekijk onze spa's": "Voir nos spas",
    "Extra voordeel": "Avantage supplémentaire",
    "Maak van uw tuin een complete wellnessplek": "Transformez votre jardin en véritable espace bien-être",
    "Kies uw ideale spa en geniet thuis van een luxueuze wellnessbeleving.": "Choisissez le spa idéal et profitez chez vous d'une expérience bien-être luxueuse.",
    "€ 1.000 KORTING OP MYSPA": "1 000 € DE REMISE SUR MYSPA",
    "Op alle MySpa spa's wordt tijdelijk € 1.000,00 korting op de originele prijs verrekend.": "Sur tous les spas MySpa, une remise temporaire de 1 000,00 € est déduite du prix d'origine.",
    "MySpa 1000 euro korting actie": "Promotion MySpa remise de 1 000 euros",
    "ACTIE OP MYSPA & VOGUE": "PROMOTION SUR MYSPA & VOGUE",
    "Op alle MySpa spa's wordt tijdelijk € 1.000,00 korting verrekend. Op alle Vogue modellen geldt tijdelijk 11% korting op de originele prijs.": "Sur tous les spas MySpa, une remise temporaire de 1 000,00 € est déduite. Tous les modèles Vogue bénéficient temporairement de 11 % de remise sur le prix d'origine.",
    "MySpa en Vogue actie": "Promotion MySpa et Vogue",
    "ACTIES OP SPA'S": "PROMOTIONS SUR LES SPAS",
    "Op alle MySpa spa's wordt tijdelijk € 1.000,00 korting verrekend. Op alle Vogue modellen geldt tijdelijk 11% korting. Voor Bullfrog staan de actuele actieprijzen per model direct verwerkt.": "Sur tous les spas MySpa, une remise temporaire de 1 000,00 € est déduite. Tous les modèles Vogue bénéficient temporairement de 11 % de remise. Pour Bullfrog, les prix promotionnels actuels sont directement intégrés par modèle.",
    "Alle MySpa spa's": "Tous les spas MySpa",
    "Alle Vogue modellen": "Tous les modèles Vogue",
    "Bullfrog actieprijzen": "Prix promotionnels Bullfrog",
    "Korting direct verrekend": "Remise déduite directement",
    "Tijdelijke actie": "Promotion temporaire",
    "Bekijk onze Myspa modellen": "Voir nos modèles MySpa",
    "Bekijk onze Vogue modellen": "Voir nos modèles Vogue",
    "Bekijk onze Bullfrog modellen": "Voir nos modèles Bullfrog",
    "MySpa actie": "Promotion MySpa",
    "€ 1.000 korting op de originele prijs": "1 000 € de remise sur le prix d'origine",
    "De korting wordt direct in de getoonde actieprijs verwerkt.": "La remise est directement intégrée dans le prix promotionnel affiché.",
    "MySpa & Vogue actie": "Promotion MySpa & Vogue",
    "Direct voordeel op de originele prijs": "Avantage direct sur le prix d'origine",
    "MySpa krijgt € 1.000,00 korting. Vogue krijgt 11% korting.": "MySpa bénéficie de 1 000,00 € de remise. Vogue bénéficie de 11 % de remise.",
    "MySpa krijgt € 1.000,00 korting. Vogue krijgt 11% korting. Bullfrog actieprijzen verschillen per model.": "MySpa bénéficie de 1 000,00 € de remise. Vogue bénéficie de 11 % de remise. Les prix promotionnels Bullfrog varient selon le modèle.",

    "Selecteer showroom": "Sélectionner un showroom",
    "Andere showroom": "Autre showroom",
    "Voorraad laden...": "Chargement du stock...",
    "Voorraad vernieuwen": "Actualiser le stock",
    "Voorraadbeheer": "Gestion du stock",
    "Gebruiker": "Utilisateur",
    "Wachtwoord": "Mot de passe",
    "Aanmelden": "Se connecter",
    "Aanmelden vereist.": "Connexion requise.",
    "Showroom": "Showroom",
    "Vernieuwen": "Actualiser",
    "Alles opslaan": "Tout enregistrer",
    "Afmelden": "Se déconnecter",
    "Bon maken en voorraad aftrekken...": "Création du ticket et déduction du stock...",
    "Bon gemaakt.": "Ticket créé.",
    "Producten en voorraad laden...": "Chargement des produits et du stock...",
    "Er ging iets mis bij het laden.": "Une erreur est survenue lors du chargement.",
    "kleineproducten.json kon niet geladen worden": "kleineproducten.json n'a pas pu être chargé",
    "voorbeeld-stock.json kon niet geladen worden": "voorbeeld-stock.json n'a pas pu être chargé",
    "Voorraad kon niet geladen worden.": "Le stock n'a pas pu être chargé.",
    "Voorraad kon niet bijgewerkt worden.": "Le stock n'a pas pu être mis à jour.",
    "Voorraad kon niet opgeslagen worden.": "Le stock n'a pas pu être enregistré.",
    "Supabase is niet beschikbaar voor voorraadbeheer.": "Supabase n'est pas disponible pour la gestion du stock.",
    "Aanmelden...": "Connexion...",
    "Aanmelden mislukt.": "Échec de la connexion.",
    "Huidige voorraad": "Stock actuel",
    "Huidige voorraad:": "Stock actuel :",
    "Voorraad": "Stock",
    "is bijgewerkt.": "a été mis à jour.",

    "Technische info": "Informations techniques",
    "Elektrische aansluiting spa’s en zwemspa’s": "Raccordement électrique des spas et spas de nage",
    "Sunspa Spa’s": "Spas Sunspa",
    "Sunspa Zwemspa’s": "Spas de nage Sunspa",
    "MySpa Spa’s": "Spas MySpa",
    "Vogue Spa's": "Spas Vogue",
    "Overige Spa's": "Autres spas",
    "Alle modellen": "Tous les modèles",
    "Voor het spa gedeelte:": "Pour la partie spa :",
    "Voor het zwemgedeelte:": "Pour la partie nage :",
    "OF": "OU",

    "Stap 1": "Étape 1",
    "Stap 2": "Étape 2",
    "Stap 3": "Étape 3",
    "Stap 4": "Étape 4",
    "Wat zoekt u?": "Que recherchez-vous ?",
    "Kies eerst het producttype waarin u wilt zoeken.": "Choisissez d'abord le type de produit que vous souhaitez rechercher.",
    "Welke afmeting wenst u?": "Quelles dimensions souhaitez-vous ?",
    "Kies de afmetingscategorie die het best bij uw ruimte past.": "Choisissez la catégorie de dimensions qui convient le mieux à votre espace.",
    "Laatste voorkeur": "Dernière préférence",
    "Kies een extra voorkeur om uw selectie verder te verfijnen.": "Choisissez une préférence supplémentaire pour affiner votre sélection.",
    "Uw resultaten": "Vos résultats",
    "Hier verschijnen de modellen die passen bij uw keuze.": "Les modèles correspondant à votre choix s'afficheront ici.",
    "Pas één van uw keuzes aan of ga een stap terug.": "Modifiez l'un de vos choix ou revenez à l'étape précédente.",
    "Een jacuzzi": "Un jacuzzi",
    "Massage, wellness en comfort voor thuis.": "Massage, bien-être et confort à domicile.",
    "Compacte buitensauna met warme natuurlijke uitstraling.": "Sauna extérieur compact à l'aspect naturel et chaleureux.",
    "Infrarood sauna": "Sauna infrarouge",
    "Snelle opwarming en ontspanning binnenshuis.": "Montée en température rapide et détente à l'intérieur.",
    "Zwemspa": "Spa de nage",
    "Zwemmen, trainen en ontspannen in één product.": "Nager, s'entraîner et se détendre dans un seul produit.",
    "Geen voorkeur": "Aucune préférence",
    "Geen extra voorkeur": "Aucune préférence supplémentaire",
    "1 ligplaats": "1 place allongée",
    "2 ligplaatsen": "2 places allongées",
    "Met één ligplaats.": "Avec une place allongée.",
    "Met twee ligplaatsen.": "Avec deux places allongées.",
    "Dichte achterzijde": "Arrière fermé",
    "Volledig gesloten achterzijde.": "Arrière entièrement fermé.",
    "Halfglas achterzijde": "Arrière semi-vitré",
    "Model met halfglas achteraan.": "Modèle avec vitrage partiel à l'arrière.",
    "Enkel ontspanning": "Détente uniquement",
    "Voor rust, warmte en algemeen welzijn.": "Pour le repos, la chaleur et le bien-être général.",
    "Spiertherapie": "Thérapie musculaire",
    "Gericht op herstel en verlichting van spierklachten.": "Axé sur la récupération et le soulagement des douleurs musculaires.",
    "Kies of u één of twee ligplaatsen wenst.": "Choisissez si vous souhaitez une ou deux places allongées.",
    "Kies of u een dichte achterzijde of halfglas achteraan wenst.": "Choisissez un arrière fermé ou semi-vitré.",
    "Wat is voor u het belangrijkste gebruik?": "Quelle est votre utilisation principale ?",
    "Geen extra voorkeur nodig. Laat dit op geen voorkeur staan of kies verder.": "Aucune préférence supplémentaire n'est nécessaire. Laissez ce choix sur aucune préférence ou continuez.",
    "Geen exacte match gevonden voor uw selectie.": "Aucune correspondance exacte trouvée pour votre sélection.",

    "Kies stap voor stap het model, de afwerking, het formaat en alle gewenste opties. Na de laatste keuze krijg je een volledige samenvatting met totaalprijs.": "Choisissez étape par étape le modèle, la finition, le format et toutes les options souhaitées. Après le dernier choix, vous obtenez un récapitulatif complet avec le prix total.",
    "200 of 220 cm diameter": "200 ou 220 cm de diamètre",
    "1. Kies je model": "1. Choisissez votre modèle",
    "2. Kies je houtsoort": "2. Choisissez l'essence de bois",
    "3. Kies je diameter / formaat": "3. Choisissez le diamètre / format",
    "4. Kies je kuipkleur": "4. Choisissez la couleur de la cuve",
    "5. Kies je kachel": "5. Choisissez le poêle",
    "6. Kies je massage": "6. Choisissez le massage",
    "7. Kies je verlichting": "7. Choisissez l'éclairage",
    "8. Kies je filter": "8. Choisissez le filtre",
    "9. Kies je cover": "9. Choisissez le couvercle",
    "10. Kies je extra accessoires": "10. Choisissez les accessoires supplémentaires",
    "Start met de vorm van je hottub.": "Commencez par la forme de votre bain nordique.",
    "De prijs wordt later exact bepaald op basis van model en gekozen formaat.": "Le prix exact est ensuite déterminé selon le modèle et le format choisis.",
    "De beschikbare afmetingen hangen af van het gekozen model.": "Les dimensions disponibles dépendent du modèle choisi.",
    "Geen prijsverschil tussen deze kleuren.": "Ces couleurs sont proposées sans supplément.",
    "Extern, intern, elektrisch of hybride volgens de Sunspa configurator.": "Externe, interne, électrique ou hybride selon le configurateur Sunspa.",
    "Kies het gewenste jetsysteem.": "Choisissez le système de jets souhaité.",
    "Sfeerverlichting in de hottub. Meerdere keuzes mogelijk.": "Éclairage d'ambiance dans le bain nordique. Plusieurs choix possibles.",
    "Voor helderder en proper water.": "Pour une eau plus claire et plus propre.",
    "Kies de gewenste afdekking.": "Choisissez la couverture souhaitée.",
    "Werk je hottub verder af met extra opties.": "Complétez votre bain nordique avec des options supplémentaires.",
    "Onze hottubs worden standaard geleverd met 2 m RVS rookkanaal, trapje, minibar, thermometer en waterafvoer.": "Nos bains nordiques sont livrés de série avec 2 m de conduit de fumée en inox, un escalier, un minibar, un thermomètre et une évacuation d'eau.",
    "Je samenstelling": "Votre configuration",
    "Controleer hieronder alle gekozen opties.": "Vérifiez ci-dessous toutes les options sélectionnées.",
    "Rond model": "Modèle rond",
    "Ovaal model": "Modèle ovale",
    "Vierkant model": "Modèle carré",
    "Afwerking / houtsoort": "Finition / essence de bois",
    "Houtsoort": "Essence de bois",
    "Formaat": "Format",
    "Kuipkleur": "Couleur de la cuve",
    "Kachel": "Poêle",
    "Massage": "Massage",
    "Verlichting": "Éclairage",
    "Cover": "Couverture",
    "Geen massage": "Sans massage",
    "Geen filter": "Sans filtre",
    "Geen cover": "Sans couverture",
    "Zonder jets": "Sans jets",
    "Zonder filtersysteem": "Sans système de filtration",
    "Zonder extra cover": "Sans couverture supplémentaire",
    "Standaard": "Standard",
    "Combinatie": "Combinaison",
    "Houtkachel extern": "Poêle à bois externe",
    "Houtkachel intern": "Poêle à bois interne",
    "Elektrische Gecko": "Gecko électrique",
    "Hybride systeem": "Système hybride",
    "Extra ruimte in hottub · 304 standaard RVS kachel": "Espace supplémentaire dans le bain nordique · poêle inox 304 standard",
    "Verhoogde zitplek · geïntegreerde houtkachel": "Assise surélevée · poêle à bois intégré",
    "Volledig elektrisch": "Entièrement électrique",
    "Houtkachel + elektrische Gecko": "Poêle à bois + Gecko électrique",
    "Extra uitgebreide watermassage": "Massage à eau extra complet",
    "Combinatie van lucht en water": "Combinaison d'air et d'eau",
    "Fijne sfeerverlichting": "Éclairage d'ambiance subtil",
    "Zandfilter": "Filtre à sable",
    "Zandfilter + UV-filter": "Filtre à sable + filtre UV",
    "Extra filtering van het water": "Filtration supplémentaire de l'eau",
    "Extra waterbehandeling": "Traitement supplémentaire de l'eau",
    "Thermo Cover": "Couverture thermique",
    "Houten Cover": "Couverture en bois",
    "Isolerende cover": "Couverture isolante",
    "Massieve houten afdekking": "Couverture massive en bois",
    "Filterbox": "Boîtier de filtration",
    "Strakke afwerking": "Finition soignée",
    "Beschermende afwerking van het hout": "Finition protectrice du bois",
    "RVS banden": "Cerclages en inox",
    "Strakke metalen afwerking": "Finition métallique soignée",
    "Kachelbescherming": "Protection du poêle",
    "+1 m rookkanaal": "+1 m de conduit de fumée",
    "Extra lengte": "Longueur supplémentaire",
    "Handige lift voor de cover": "Lève-couverture pratique",
    "Gecko Wifi systeem": "Système Gecko Wi-Fi",
    "Bediening via smartphone": "Commande via smartphone",
    "Technische gegevens hottubs": "Données techniques des bains nordiques",
    "Prijzen zijn exclusief kraankosten tenzij anders vermeld. Levering & plaatsing volgens afgesproken voorwaarden (voldoende doorgang, geen obstakels & hulp) Betalingsvoorwaarden: 10% voorschot bij bestelling, restbedrag uiterlijk één week vóór levering.": "Les prix s'entendent hors frais de grue, sauf mention contraire. Livraison et installation selon les conditions convenues (passage suffisant, absence d'obstacles et aide sur place). Conditions de paiement : acompte de 10 % à la commande, solde au plus tard une semaine avant la livraison.",
    "Sunspa Benelux verleent een garantie van 5 jaar op de kuip, 2 jaar op de technische en elektronische onderdelen en 1 jaar op de UV vanaf de datum van levering.": "Sunspa Benelux accorde une garantie de 5 ans sur la cuve, 2 ans sur les pièces techniques et électroniques et 1 an sur l'UV à compter de la date de livraison.",
    "Sunspa Benelux verleent een garantie van 20 jaar op de full spectrum stralers en 2 jaar op de technische en elektronische onderdelen vanaf de dag van levering. Stralers dienen altijd door de klant zelf vervangen te worden, ook tijdens de garantieperiode.": "Sunspa Benelux accorde une garantie de 20 ans sur les émetteurs full spectrum et de 2 ans sur les pièces techniques et électroniques à compter du jour de la livraison. Les émetteurs doivent toujours être remplacés par le client lui-même, y compris pendant la période de garantie.",
    "Sunspa Benelux verleent een garantie van 2 jaar op de technische en elektronische onderdelen vanaf de datum van levering. Door logistieke reden kan het inpakmateriaal niet terug meegenomen worden.": "Sunspa Benelux accorde une garantie de 2 ans sur les pièces techniques et électroniques à compter de la date de livraison. Pour des raisons logistiques, les matériaux d'emballage ne peuvent pas être repris.",

    "Aansluiting": "Raccordement",
    "Aantal banken": "Nombre de bancs",
    "Aantal bekerhouders": "Nombre de porte-gobelets",
    "Aantal jets": "Nombre de jets",
    "Aantal kussens": "Nombre de coussins",
    "Aantal luchtregelaars": "Nombre de régulateurs d'air",
    "Aantal personen": "Nombre de personnes",
    "Aantal ramen": "Nombre de fenêtres",
    "Aantal speakers": "Nombre de haut-parleurs",
    "Aantal waterregelaars": "Nombre de régulateurs d'eau",
    "Accessoires": "Accessoires",
    "Afmeting zitplekken": "Dimensions des assises",
    "Afmetingen poot": "Dimensions des pieds",
    "Bereik": "Portée",
    "Besturingssysteem": "Système de commande",
    "Binnen afwerking": "Finition intérieure",
    "Binnen/buiten gebruik": "Usage intérieur/extérieur",
    "Bodem": "Fond",
    "Breedte": "Largeur",
    "Breedte scherm": "Largeur de l'écran",
    "Buiten afwerking": "Finition extérieure",
    "Bullfrog Serie": "Série Bullfrog",
    "Circulatiepomp": "Pompe de circulation",
    "Dakbedekking": "Revêtement de toiture",
    "Deur": "Porte",
    "Doorloophoogte": "Hauteur de passage",
    "Fontein": "Fontaine",
    "Frame": "Châssis",
    "Garantie": "Garantie",
    "Gevuld gewicht": "Poids rempli",
    "Gewicht": "Poids",
    "Herkomst": "Origine",
    "Hoek verlichting": "Éclairage d'angle",
    "Hoogte": "Hauteur",
    "Inhoud": "Volume",
    "Isolatie": "Isolation",
    "Jet type": "Type de jet",
    "Kantelhoek van de lamellen": "Angle d'inclinaison des lames",
    "Kleurcode (RAL)": "Code couleur (RAL)",
    "Led-verlichting": "Éclairage LED",
    "Leeg gewicht": "Poids à vide",
    "Lengte": "Longueur",
    "Lengte banken": "Longueur des bancs",
    "Lengte banken veranda": "Longueur des bancs de véranda",
    "Levering": "Livraison",
    "Levertermijn": "Délai de livraison",
    "Ligplaatsen": "Places allongées",
    "Massage pomp 1": "Pompe de massage 1",
    "Massage pomp 2": "Pompe de massage 2",
    "Massage pomp 3": "Pompe de massage 3",
    "Massage pomp 4": "Pompe de massage 4",
    "Massage pomp 5": "Pompe de massage 5",
    "Massage pomp 6": "Pompe de massage 6",
    "Materiaal": "Matériau",
    "Materiaal dak": "Matériau du toit",
    "Materiaal kuip": "Matériau de la cuve",
    "Materiaal lamellen": "Matériau des lames",
    "Maximale temperatuur": "Température maximale",
    "Met of zonder spa": "Avec ou sans spa",
    "Mini-LED verlichting": "Éclairage mini-LED",
    "Nokhoogte": "Hauteur au faîtage",
    "Oppervlakte": "Surface",
    "Ozonator": "Ozonateur",
    "Pomp 1": "Pompe 1",
    "Pomp 2": "Pompe 2",
    "Pomp 3": "Pompe 3",
    "Premium JetPak® Seats": "Sièges Premium JetPak®",
    "Prijs categorie": "Catégorie de prix",
    "Productcode": "Code produit",
    "Producttype": "Type de produit",
    "Sneeuwbelasting": "Charge de neige",
    "Stralers": "Émetteurs",
    "Stroom": "Alimentation électrique",
    "Subwoofer": "Subwoofer",
    "Therapievormen": "Types de thérapie",
    "Totaal vermogen": "Puissance totale",
    "Trap": "Escalier",
    "Type sauna": "Type de sauna",
    "Type stralers": "Type d'émetteurs",
    "Uitvoering": "Version",
    "Uitvoering (Bullfrog)": "Version (Bullfrog)",
    "Ventilatie": "Ventilation",
    "Vloer": "Sol",
    "Voorportaal": "Sas d'entrée",
    "Vorm": "Forme",
    "Watergordijn": "Rideau d'eau",
    "Waterval": "Cascade",
    "WiFi": "Wi-Fi",

    "Ja": "Oui",
    "Nee": "Non",
    "Hout": "Bois",
    "Belgisch bedrijf": "Entreprise belge",
    "Gratis vanaf €1000": "Gratuit à partir de 1 000 €",
    "2 Jaar": "2 ans",
    "Antraciet": "Anthracite",
    "Zandgrijs": "Gris sable",
    "Wit": "Blanc",
    "Zwart": "Noir",
    "Grijs": "Gris",

    // Shared labels, customer-facing text and catalogue terminology.
    "Kassa kleine producten": "Caisse des petits articles",
    "Sunspa Benelux logo": "Logo Sunspa Benelux",
    "Open menu": "Ouvrir le menu",
    "Sluit menu": "Fermer le menu",
    "Sluiten": "Fermer",
    "Acties": "Promotions",
    "ACTIES": "PROMOTIONS",
    "VERKOCHT": "VENDU",
    "Verkocht": "Vendu",
    "Offre showroom": "Offre sur un modèle d’exposition",
    "Showroomkorting": "Remise sur le modèle d’exposition",
    "Showroommodel · pakketprijs": "Modèle d’exposition · prix de l’ensemble",
    "Modèle d’exposition · prix du pack": "Modèle d’exposition · prix de l’ensemble",
    "Op voorraad": "En stock",
    "Niet op voorraad": "En rupture de stock",
    "Voorraad onbekend": "Stock non confirmé",
    "Op aanvraag": "Sur demande",
    "Beschikbaarheid en levering op aanvraag": "Disponibilité et délai de livraison sur demande",
    "Basis": "Configuration de base",
    "Vaste onderdelen": "Éléments inclus",
    "Product configuratie": "Configuration du produit",
    "Leveringstermijn per omkasting": "Délai de livraison par coloris d’habillage",
    "Levering & installatie (incl. btw)": "Livraison et installation (TVA comprise)",
    "Montageprijs op aanvraag. Vul het bedrag in vóór je de offerte maakt; vul 0 in bij afhaling of zelfmontage.": "Prix du montage sur demande. Indiquez le montant avant d’établir le devis. Saisissez 0 si le client retire ou monte lui-même le produit.",
    "Vul het afgesproken bedrag in": "Saisissez le montant convenu",
    "pralines": "Pralines",
    "Coverlift": "Lève-couverture",
    "2e Coverlift": "Deuxième lève-couverture",
    "Coverlift beugel": "Support de lève-couverture",
    "+ 50 cm aan één kant spa": "Prévoir 50 cm de dégagement d’un côté du spa",
    "Onderhouds": "Kit",
    "pakket": "d’entretien",
    "Spa Balancer pakket + Ultrashock": "Kit Spa Balancer + Ultrashock",
    "(incl. pH-producten & testers)": "(produits de traitement du pH et tests inclus)",
    "Warmtepomp": "Pompe à chaleur",
    "Verwarming": "Chauffage",
    "Kacheloptie": "Choix du poêle",
    "Incl. stenen & montage": "Pierres et montage inclus",
    "Incl. Saunastenen, WiFi module, controller & safety rail.": "Pierres de sauna, module Wi-Fi, boîtier de commande et garde de protection inclus.",
    "Harvia Linear 16 houtkachel + rookafvoer": "Poêle à bois Harvia Linear 16 avec conduit de fumée",
    "Harvia Linear 16 houtkachel": "Poêle à bois Harvia Linear 16",
    "houtkachel": "Poêle à bois",
    "Dakafwerking": "Revêtement de toiture",
    "Afwerking buitenzijde": "Finition extérieure",
    "shingles": "Bardeaux",
    "heidedak": "Toiture en bruyère",
    "design dak": "Toiture design",
    "Aantal infrarood modules": "Nombre de modules infrarouges",
    "Shingles dak": "Toiture en bardeaux",
    "Heidedak": "Toiture en bruyère",
    "Levering & installatie — Gelijkvloers": "Livraison et installation au rez-de-chaussée",
    "Levering & installatie — Verdieping": "Livraison et installation à l’étage",
    "Voorbeeld offerte": "Aperçu du devis",
    "Aperçu de l'offre": "Aperçu du devis",
    "Print offerte": "Imprimer le devis",
    "Imprimer l'offre": "Imprimer le devis",
    "Offerte": "Devis",
    "Offerte laden...": "Chargement du devis…",
    "Offerte wordt voorbereid...": "Préparation du devis…",
    "Totaal offertebedrag": "Montant total du devis",
    "Verplicht aan te duiden vóór je de offerte maakt.": "Indiquez cette information avant d’établir le devis.",
    "Maak een keuze": "Sélectionnez une option",
    "Alle aantallen personen": "Toutes les capacités",
    "Geen producten gevonden": "Aucun produit trouvé",
    "Pas je filters of zoekterm aan.": "Modifiez les filtres ou votre recherche.",
    "Zitplaatsen": "Places assises",
    "In de showroom": "En showroom",
    "Offres en stock": "Offres sur stock",
    "Spa acties": "Promotions sur les spas",
    "Promotie spa's": "Spas en promotion",
    "Alle reeksen": "Toutes les gammes",
    "Retour à l'aperçu": "Retour au catalogue",
    "Terug naar overzicht": "Retour au catalogue",
    "← Terug naar overzicht": "← Retour au catalogue",
    "← Retour à l'aperçu": "← Retour au catalogue",
    "Kleur": "Couleur",
    "Glas": "Verre",
    "Bediening": "Commandes",
    "Blower": "Soufflerie",
    "Filter": "Filtre",
    "Filter (2)": "Filtre (2)",
    "Pomp 5": "Pompe 5",
    "Pomp 6": "Pompe 6",
    "Muziekinstallatie": "Système audio",
    "muziekinstallatie": "Système audio",
    "Heater": "Réchauffeur",
    "Fabrieksgarantie": "Garantie du fabricant",
    "Exclusief": "Non compris",
    "Inclusief": "Compris",
    "Inbegrepen": "Compris",
    "Geen": "Aucun",
    "geen": "Aucun",
    "Taal kiezen": "Choisir la langue",
    "SELECTEER SHOWROOM": "CHOISISSEZ UN SHOWROOM",
    "Gebruik voorraad van showroom Gent": "Utiliser le stock du showroom de Gand",
    "Gebruik voorraad van showroom Brugge": "Utiliser le stock du showroom de Bruges",
    "Gebruik voorraad van showroom Kortrijk": "Utiliser le stock du showroom de Courtrai",
    "PV overzicht": "Relevé des ventes aux particuliers",
    "Vul het wachtwoord voor het PV overzicht in.": "Saisissez le mot de passe pour consulter le relevé des ventes.",
    "Open overzicht": "Ouvrir le relevé",
    "Lijst afdrukken": "Imprimer le relevé",
    "Kies de periode voor het PV-overzicht. Alle verkopen uit deze periode komen op de afdruk, ook die van volgende pagina’s.": "Choisissez la période du relevé. L’impression reprend toutes les ventes de la période, même celles des pages suivantes.",
    "Van": "Du",
    "Tot en met": "Au",
    "Afdrukken": "Imprimer",
    "Terug naar kassa · vergrendelen": "Retour à la caisse et verrouillage du relevé",
    "Periode": "Période",
    "Maand": "Mois",
    "Week": "Semaine",
    "Aangepaste periode": "Période personnalisée",
    "Alle datums": "Toutes les dates",
    "Maand selecteren": "Choisir un mois",
    "Dag in de gewenste week": "Choisir un jour de la semaine souhaitée",
    "Alle showrooms": "Tous les showrooms",
    "Toon verkopen": "Afficher les ventes",
    "Bij sommige verkopen is de betaalwijze niet geregistreerd.": "Le mode de paiement n’a pas été enregistré pour certaines ventes.",
    "Volgende": "Suivant",
    "Producten in de kassa": "Articles en caisse",
    "Zoek een product": "Rechercher un article",
    "Zoek een product…": "Rechercher un article…",
    "Zoekopdracht wissen": "Effacer la recherche",
    "Productfilters": "Filtres des articles",
    "Afdruk van het PV-overzicht": "Impression du relevé des ventes",
    "Verkooppagina's": "Pages du relevé des ventes",
    "Alles": "Tout",
    "Filters": "Filtres",
    "Onderhoud": "Entretien",
    "Kussens": "Coussins",
    "Aroma": "Arômes",
    "Afrekenen": "Passer au paiement",
    "Overzicht afrekening": "Récapitulatif du ticket",
    "Controleer de producten en kies vervolgens de betaalwijze.": "Vérifiez les articles, puis choisissez le mode de paiement.",
    "Betaalwijze": "Mode de paiement",
    "Betalen via Bancontact": "Payer par Bancontact",
    "Betalen via overschrijving": "Payer par virement",
    "Eigen gebruik": "Usage interne",
    "Cadeau klant": "Cadeau au client",
    "Annuleren": "Annuler",
    "Bon afdrukken & registreren": "Imprimer et enregistrer le ticket",
    "Producten tonen": "Afficher les articles",
    "Actief assortiment": "Assortiment actif",
    "Alle producten": "Tous les articles",
    "Bon registreren en voorraad bijwerken...": "Enregistrement du ticket et mise à jour du stock…",
    "Wachtwoord controleren…": "Vérification du mot de passe…",
    "Aanmelden mislukt. Probeer opnieuw.": "La connexion a échoué. Réessayez.",
    "Verkopen laden…": "Chargement des ventes…",
    "Verkopen konden niet geladen worden. Probeer opnieuw of meld opnieuw aan.": "Impossible de charger les ventes. Réessayez ou reconnectez-vous.",
    "Geen verkopen gevonden voor deze periode en showroom.": "Aucune vente trouvée pour cette période et ce showroom.",
    "Totaal verkopen": "Total des ventes",
    "Aantal verkopen": "Nombre de ventes",
    "Overschrijving": "Virement bancaire",
    "Betaalwijze niet geregistreerd": "Mode de paiement non enregistré",
    "Niet geregistreerd": "Non enregistré",
    "Aantal": "Quantité",
    "Prijs/stuk": "Prix unitaire",
    "Geen productregels beschikbaar.": "Aucun article enregistré.",
    "Vul een geldige begin- en einddatum in.": "Saisissez des dates de début et de fin valides.",
    "De einddatum moet op of na de begindatum liggen.": "La date de fin doit être égale ou postérieure à la date de début.",
    "Afdruk voorbereiden…": "Préparation de l’impression…",
    "Geen verkopen gevonden om af te drukken voor deze periode en showroom.": "Aucune vente à imprimer pour cette période et ce showroom.",
    "Sunspa · Kassa": "Sunspa · Caisse",
    "Particuliere verkopen": "Ventes aux particuliers",
    "Het afdrukvenster kon niet worden geopend. Probeer opnieuw.": "Impossible d’ouvrir la fenêtre d’impression. Réessayez.",
    "De verkopen konden niet geladen worden. Probeer opnieuw.": "Impossible de charger les ventes. Réessayez.",
    "Geen producten gevonden. Pas je zoekterm aan of kies Alle producten.": "Aucun article trouvé. Modifiez votre recherche ou choisissez « Tous les articles ».",
    "De voorraad is ondertussen gewijzigd. Controleer de aantallen en sla opnieuw op.": "Le stock a changé entre-temps. Vérifiez les quantités, puis enregistrez à nouveau.",
    "JSON heeft een ongeldig formaat": "Format JSON incorrect",
    "Betaald met": "Mode de paiement",
    "BETAALD MET": "MODE DE PAIEMENT",
    "5. Kies je opwarming": "5. Choisissez le mode de chauffage",
    "Kies eerst de gewenste manier van opwarmen. De exacte uitvoering kies je in de volgende stap.": "Choisissez d’abord le mode de chauffage. Vous sélectionnerez le modèle précis à l’étape suivante.",
    "Extern": "Poêle à bois externe",
    "Intern": "Poêle à bois intégré",
    "Elektrisch": "Électrique",
    "Geïntegreerde houtkachel met verhoogde zitplek.": "Poêle à bois intégré avec assise surélevée.",
    "Houtkachel buiten de hottub voor extra ruimte binnenin.": "Poêle à bois installé à l’extérieur du bain pour libérer de la place à l’intérieur.",
    "Houtkachel gecombineerd met een elektrische Gecko-verwarmer.": "Poêle à bois associé à un réchauffeur électrique Gecko.",
    "6. Kies je kachel": "6. Choisissez votre poêle",
    "Kies eerst een opwarming in stap 5.": "Choisissez d’abord un mode de chauffage à l’étape 5.",
    "Nog geen opwarming gekozen.": "Aucun mode de chauffage sélectionné.",
    "7. Kies je massage": "7. Choisissez le système de massage",
    "Kies het gewenste jetsysteem. Prijzen worden later toegevoegd.": "Choisissez le système de jets souhaité. Les prix seront ajoutés par la suite.",
    "Uitgebreide luchtmassage": "Massage par jets d’air renforcé",
    "Uitgebreide watermassage": "Massage par jets d’eau renforcé",
    "Gecombineerd 8 waterjets + 4 airjets": "Système combiné : 8 jets d’eau et 4 jets d’air",
    "Combinatie van water- en luchtmassage": "Massage combiné par jets d’eau et jets d’air",
    "Massage à air": "Massage par jets d’air",
    "Massage à eau": "Massage par jets d’eau",
    "Luchtmassage": "Massage par jets d’air",
    "Watermassage": "Massage par jets d’eau",
    "Watermassage met LED-verlichting": "Massage par jets d’eau avec éclairage LED",
    "Uitgebreide watermassage met LED-verlichting": "Massage par jets d’eau renforcé avec éclairage LED",
    "8. Kies je verlichting": "8. Choisissez l’éclairage",
    "Kies maximaal één hoofdledoptie. Je kunt 10 mini leds altijd bijkiezen.": "Choisissez une seule option d’éclairage principal. Vous pouvez ajouter les 10 mini-LED à chaque option.",
    "1 hoofdled": "1 LED principale",
    "2 hoofdleds": "2 LED principales",
    "3 hoofdleds": "3 LED principales",
    "1 hoofdled in hottub": "1 LED principale dans le bain",
    "2 hoofdleds in hottub": "2 LED principales dans le bain",
    "3 hoofdleds in hottub": "3 LED principales dans le bain",
    "10 mini leds": "10 mini-LED",
    "9. Kies je filtering": "9. Choisissez le système de filtration",
    "Geen filtering": "Sans filtration",
    "10. Kies je cover": "10. Choisissez la couverture",
    "11. Kies je extra accessoires": "11. Choisissez les accessoires",
    "Standaard in je hottub": "Inclus de série",
    "2 meter rookkanaal": "Conduit de fumée de 2 m",
    "Trapje": "Marchepied",
    "Mini bar": "Minibar",
    "Water uitlaat": "Évacuation d’eau",
    "Temperatuur meter": "Thermomètre",
    "Kuip isolatie": "Isolation de la cuve",
    "Opwarming": "Mode de chauffage",
    "Instapbeugel": "Barre d’appui",
    "Ronde hottub": "Bain nordique rond",
    "Ovale hottub": "Bain nordique ovale",
    "Vierkante hottub": "Bain nordique carré",
    "Externe kachel": "Poêle externe",
    "Interne kachel": "Poêle intégré",
    "Geïntegreerde houtkachel plus elektrische Gecko-bediening": "Poêle à bois intégré et commande électrique Gecko",
    "Geïntegreerde houtkachel": "Poêle à bois intégré",
    "Elektrische Gecko-bediening": "Commande électrique Gecko",
    "Zandfilter met UV": "Filtre à sable avec traitement UV",
    "Thermocover": "Couverture thermique",
    "Beits": "Lasure",
    "Beitsen": "Lasure",
    "1 meter rookkanaal": "Conduit de fumée de 1 m",
    "Gecko wifi systeem": "Système Wi-Fi Gecko",
    "Fichte": "Épicéa",
    "Thermo": "Bois traité thermiquement",
    "WPC Brown": "Bois composite brun (WPC)",
    "WPC Black": "Bois composite noir (WPC)",
    "Compacte jacuzzi’s tot 205 cm.": "Jacuzzis compacts jusqu’à 205 cm.",
    "Middelgrote jacuzzi’s van 205 tot 220 cm.": "Jacuzzis de taille moyenne, de 205 à 220 cm.",
    "Ruimere jacuzzi’s van 220 tot 240 cm.": "Jacuzzis plus spacieux, de 220 à 240 cm.",
    "XL jacuzzi’s vanaf 240 cm.": "Jacuzzis grand format, à partir de 240 cm.",
    "Compacte barrel sauna’s.": "Saunas tonneaux compacts.",
    "Middelgrote barrel sauna’s.": "Saunas tonneaux de taille moyenne.",
    "Ruime barrel sauna’s.": "Saunas tonneaux spacieux.",
    "XL barrel sauna’s.": "Saunas tonneaux grand format.",
    "Compacte infrarood sauna’s.": "Saunas infrarouges compacts.",
    "Middelgrote infrarood sauna’s.": "Saunas infrarouges de taille moyenne.",
    "Grotere infrarood sauna’s.": "Saunas infrarouges plus spacieux.",
    "Zeer ruime infrarood sauna’s.": "Saunas infrarouges très spacieux.",
    "Compacte zwemspa’s.": "Spas de nage compacts.",
    "Middelgrote zwemspa’s.": "Spas de nage de taille moyenne.",
    "Ruime zwemspa’s.": "Spas de nage spacieux.",
    "XL zwemspa’s.": "Spas de nage grand format.",
    "Toon alle passende barrel sauna’s.": "Afficher les saunas tonneaux qui correspondent à vos critères.",
    "Toon alle passende jacuzzi’s.": "Afficher les jacuzzis qui correspondent à vos critères.",
    "Toon alle passende zwemspa’s.": "Afficher les spas de nage qui correspondent à vos critères.",
    "BARRELSAUNA": "SAUNA TONNEAU",
    "Barrelsauna": "Sauna tonneau",
    "Barrel sauna": "Sauna tonneau",
    "Achterzijde Barrel": "Arrière du sauna tonneau",
    "COMBI SAUNA": "SAUNA COMBINÉ",
    "Combi sauna": "Sauna combiné",
    "Elite Spa's": "Spas Elite",
    "Elite spa's met 1 massagepomp": "Spas Elite avec 1 pompe de massage",
    "Elite spa's met 2 massagepompen": "Spas Elite avec 2 pompes de massage",
    "Elite spa's met 3 massagepompen": "Spas Elite avec 3 pompes de massage",
    "1 massagepomp:": "1 pompe de massage :",
    "2 massagepompen:": "2 pompes de massage :",
    "3 massagepompen:": "3 pompes de massage :",
    "Catana Standaard": "Catana Standard",
    "Totaal af te rekenen": "Total à payer",
    "Prijs nog in te vullen": "Prix à renseigner",
    "Geen producten gevonden.": "Aucun article trouvé.",
    "Geen producten in deze categorie. Kies Alles om breder te zoeken.": "Aucun article trouvé dans cette catégorie. Sélectionnez « Tout » pour élargir la recherche.",
    "Live stock laden...": "Chargement du stock en temps réel…",
    "Kies je externe kachel.": "Choisissez votre poêle à bois externe.",
    "Kies je interne kachel.": "Choisissez votre poêle à bois intégré.",
    "Kies je elektrische kachel en eventueel de touchscreen-upgrade.": "Choisissez le réchauffeur électrique et, si vous le souhaitez, l’option écran tactile.",
    "De elektrische 3 kW heater met display (Gecko) wordt automatisch toegevoegd voor € 990,00. Kies hieronder de houtkachel waarmee je die combineert.": "Le réchauffeur électrique de 3 kW avec afficheur Gecko est ajouté automatiquement pour 990,00 €. Choisissez ci-dessous le poêle à bois à y associer.",
    "Hele dag": "Journée entière",
    "Geen foto": "Aucune photo",
    "jacuzzi in tuin met coverhoes": "Spa de jardin avec housse de protection",
    "Myspa nashville vanaf de zijkant": "MySpa Nashville, vue de côté",
    "Aroma eucalyptus": "Arôme d’eucalyptus",
    "Model": "Modèle",
    "Extras": "Accessoires",
    "Extra's": "Accessoires",
    "Icoon product": "Icône du produit",
    "Couvercle": "Couverture",
    "Fout bij laden van de producten": "Impossible de charger les produits",
    "Geen exacte match gevonden": "Aucun modèle ne correspond à vos critères",
    "Voorraad tijdelijk niet beschikbaar. Beschikbaarheid navragen.": "Stock temporairement indisponible. Veuillez demander confirmation.",
    "Selecteer een maand.": "Sélectionnez un mois.",
    "Selecteer een dag in de gewenste week.": "Sélectionnez un jour de la semaine souhaitée.",
    "Bon (particuliere verkoop)": "Ticket de vente aux particuliers",
    "Afhaling": "Retrait sur place",
    "Zelf afhalen": "Retrait sur place",
    "Toebehoren": "Accessoires",
    "Niva Infrarood Cabine": "Cabine infrarouge Niva",
    "Infrarood Lounge Chair": "Chaise longue infrarouge",
    "Spas promotionnels / spas DELight": "Spas en promotion et spas DELight",
    "Promotie spa's / DELight spa's": "Spas en promotion et spas DELight",
    "Lève-couverture pratique": "Lève-couverture",
    "Onbekend product": "Article inconnu",
    "Electrische opwarming": "Chauffage électrique",
    "Elektrische opwarming": "Chauffage électrique",
    "Hybride opwarming": "Chauffage hybride",
    "Interne houtkachel": "Poêle à bois intégré",
    "Externe houtkachel": "Poêle à bois externe",
    "Fiche techniek": "Fiche technique",
    "ABS vacuüm bodem": "Fond en ABS thermoformé",
    "Acryl getint glas": "Vitrage teinté en acrylique",
    "Afscheidingswand": "Cloison de séparation",
    "Afscheidingswand WPC": "Cloison en bois composite (WPC)",
    "Afstandsbediening": "Télécommande",
    "Aromatherapie": "Aromathérapie",
    "Aromatherapie, Kleurentherapie": "Aromathérapie, chromothérapie",
    "Aromatherapie, Lichttherapie": "Aromathérapie, luminothérapie",
    "Automatische ventilatie": "Ventilation automatique",
    "Behandeld staal": "Acier traité",
    "Binnen bedieningspaneel": "Panneau de commande intérieur",
    "Binnen gebruik": "Utilisation en intérieur",
    "Binnen- en buiten bedieningspaneel": "Panneaux de commande intérieur et extérieur",
    "Bluetooth, Digitaal besturingssysteem": "Bluetooth, système de commande numérique",
    "Bluetooth, USB aansluiting": "Bluetooth, port USB",
    "Bluetooth, Wifi": "Bluetooth, Wi-Fi",
    "Buiten gebruik": "Utilisation en extérieur",
    "CARBON HEATER+FULL SPECTRUM HEATER": "Émetteur en carbone et émetteur à spectre complet",
    "CFC free foam": "Mousse sans CFC",
    "Chromotherapie, 2 mini-LEDs": "Chromothérapie, 2 mini-LED",
    "Combi sauna, Finse sauna, Infrarood sauna": "Sauna combiné, sauna finlandais, sauna infrarouge",
    "Designdak, Heidematten, Zwarte dakshingles": "Toiture design, panneaux de bruyère, bardeaux noirs",
    "Digitaal besturingssysteem": "Système de commande numérique",
    "Drievoudige isolatie": "Triple isolation",
    "Dual port skim filter": "Filtre de surface à deux prises",
    "Dubbel filtersysteem": "Double système de filtration",
    "Elektrisch met afstandsbediening": "Motorisé avec télécommande",
    "Elektrische Harvia 6kW kachel, Elektrische Harvia 8kW kachel, Houtkachel Harvia M1": "Poêle électrique Harvia 6 kW, poêle électrique Harvia 8 kW, poêle à bois Harvia M1",
    "Ergonomische bank, Ergonomische rugleuning": "Banc ergonomique et dossier ergonomique",
    "Ergonomische bank, Ergonomische rugleuning, Sauna accessoires, Saunakachel": "Banc et dossier ergonomiques, accessoires et poêle de sauna",
    "Ergonomische rugleuning": "Dossier ergonomique",
    "Ergonomische rugleuning, Sauna accessoires": "Dossier ergonomique et accessoires de sauna",
    "Extra: shortwave heater, Korte-midden (medisch), Midden-lange (relax)": "En option : émetteur à ondes courtes ; plages courte à moyenne (usage médical) et moyenne à longue (détente)",
    "Full-spectrum infraroodstralers, 3,02 kW": "Émetteurs infrarouges à spectre complet, 3,02 kW",
    "Gegalvaniseerd staal": "Acier galvanisé",
    "Gehard glas": "Verre trempé",
    "Geïmpregneerd hout": "Bois imprégné",
    "Geperst chemisch behandeld hout": "Bois comprimé et traité chimiquement",
    "Glasvezel basis": "Base en fibre de verre",
    "Half Glas Achterzijde": "Arrière semi-vitré",
    "HD schuim": "Mousse haute densité",
    "Hidden in-wall speaker system": "Haut-parleurs dissimulés dans les parois",
    "Horizontale Lamellenwand": "Paroi à lames horizontales",
    "Infraroodcabine": "Cabine infrarouge",
    "Jumbo LED-unit, Accentverlichting in rugleuning": "Module LED Jumbo, éclairage d’accentuation dans le dossier",
    "Keramische stralers, Korte-midden (medisch), Midden-lange (relax)": "Émetteurs en céramique, plages courte à moyenne (usage médical) et moyenne à longue (détente)",
    "Keramische tegels": "Carrelage en céramique",
    "Kies uw eigen Jetpaks™": "Choisissez vos JetPak™",
    "Kleurenlamp": "Lampe multicolore",
    "Kleurentherapie": "Chromothérapie",
    "LED verlichting": "Éclairage LED",
    "LED verlichting, Sterren verlichting in plafond": "Éclairage LED et ciel étoilé au plafond",
    "Manueel Rolgordijn": "Store enrouleur manuel",
    "Mazzi injector, of UV Filter ( optie )": "Injecteur Mazzi ou filtre UV (en option)",
    "Met Spa": "Avec spa",
    "Met Spa, Zonder Spa": "Avec ou sans spa",
    "Overkapping": "Pergola",
    "Ozonator / UV-filter": "Ozonateur / filtre UV",
    "Ozonator / UV-filters": "Ozonateur / filtres UV",
    "Ozonator of UV-filter": "Ozonateur ou filtre UV",
    "Premium geïntegreerde watervallen": "Cascades intégrées haut de gamme",
    "Premium interieurverlichting": "Éclairage intérieur haut de gamme",
    "PU-gevulde sandwichpanelen: 30mm dik": "Panneaux sandwich à âme en polyuréthane, 30 mm d’épaisseur",
    "Radio met USB aansluiting": "Radio avec port USB",
    "Rechthoekig": "Rectangulaire",
    "Sauna accessoires": "Accessoires de sauna",
    "Sauna emmer & sauna lepel, Saunastenen, Thermometer & hygrometer, Zandloper": "Seau et louche de sauna, pierres de sauna, thermomètre et hygromètre, sablier",
    "Saunakachel": "Poêle de sauna",
    "Screens": "Stores",
    "Single-port skim filter": "Filtre de surface à une prise",
    "Skim filter": "Filtre de surface",
    "Smoked glas": "Verre fumé",
    "Top mount skim filter": "Filtre de surface monté en partie haute",
    "UV filter": "Filtre UV",
    "UV Filter": "Filtre UV",
    "UV lamp": "Lampe UV",
    "UV-filter": "Filtre UV",
    "Ventilatierooster": "Grille de ventilation",
    "Vierkant": "Carré",
    "Vloerrooster": "Caillebotis",
    "Volaluminium structuur met verzinkte staalversteviging en PU-sandwichpanelen": "Structure tout aluminium, renforcée en acier galvanisé, avec panneaux sandwich en polyuréthane",
    "Volledig glas": "Entièrement vitré",
    "Vrijstaande overkapping": "Pergola autoportante",
    "Wandoverkapping": "Pergola adossée",
    "Waterdichte binnenverlichting met houten afdekking": "Éclairage intérieur étanche avec cache en bois",
    "Weir top-mount skim filter": "Filtre de surface à volet monté en partie haute",
    "WiFi-bedieningspaneel": "Panneau de commande Wi-Fi",
    "Zonder Spa": "Sans spa",
    "EPDM + dakshingles": "Membrane EPDM et bardeaux de toiture",
    "Alu Lumen Overkapping": "Pergola Alu Lumen",
    "Alu Style Overkapping": "Pergola Alu Style",
    "A Series Premium Interior LED Lighting": "Éclairage intérieur LED haut de gamme de la série A",
    "M Series Premium Exterior Lighting, M Series Premium Interior LED Lighting": "Éclairage extérieur haut de gamme et éclairage intérieur LED haut de gamme de la série M",
    "A-serie": "Série A",
    "M-serie": "Série M",
    "STIL-serie": "Série STIL",
    "Simplicity™ Filtration System": "Système de filtration Simplicity™",
    "Lift deksel": "Lève-couverture",
    "Leverbaar tussen 5 à 9 werkdagen": "Disponible sous 5 à 9 jours ouvrables",
    "Verkoop": "Référence de vente",
    "Rugsteun": "Dossier",
    "Grote rugsteun": "Grand dossier",
    "Sauna Cabine Cedar Outdoor": "Cabine de sauna extérieur Cedar",
    "Lucca Finse Sauna Cabine": "Cabine de sauna finlandais Lucca",
    "Traditionele Combi sauna": "Sauna combiné traditionnel",
    "Traditionele Combi sauna Chaleur": "Sauna combiné traditionnel Chaleur",
    "Traditionele sauna": "Sauna traditionnel",
    "Traditionele sauna Blue Lagoon": "Sauna traditionnel Blue Lagoon",
    "Combi sauna Dreammaker": "Sauna combiné Dreammaker",
    "Design Barrelsauna Nicksen Royal": "Sauna tonneau design Nicksen Royal",
    "Hemlock Magnus 1 persoons Uitschuifbare Sauna": "Sauna extensible Hemlock Magnus, 1 place",
    "Hemlock Magnus 2 persoons uitschuifbare Infrarood Sauna": "Sauna infrarouge extensible Hemlock Magnus, 2 places",
    "Infra4Health i160C hoekcabine": "Cabine infrarouge d’angle Infra4Health i160C",
    "Infrarood Barrelsauna Canopy": "Sauna tonneau infrarouge Canopy",
    "Health Company 5 hoeksauna": "Sauna pentagonal Health Company",
    "Health Company 6 hoeksauna": "Sauna hexagonal Health Company",
    "Sumum Wit 2 persoons Infrarood sauna": "Sauna infrarouge Sumum blanc, 2 places",
    "Sumum Wit 3 persoons Infrarood sauna": "Sauna infrarouge Sumum blanc, 3 places",
    "Aquacheck Teststrips pH & Chloor": "Bandelettes AquaChek pH et chlore",
    "Aquafinesse pakket": "Kit AquaFinesse",
    "Badjas Sunspa": "Peignoir Sunspa",
    "BDS dico jet": "Jet dico BDS",
    "BDS jumbo jet": "Jet jumbo BDS",
    "BDS mini jet": "Mini-jet BDS",
    "Broodkussen wit": "Coussin repose-tête blanc",
    "Broodkussen zwart": "Coussin repose-tête noir",
    "Bullfrog filter": "Filtre Bullfrog",
    "Chloordrijver": "Diffuseur flottant de chlore",
    "Drijvende bartafel": "Table de bar flottante",
    "Easy Water chloorkorrels": "Chlore en granulés Easy Water",
    "Easy Water chloortablet": "Pastille de chlore Easy Water",
    "Easy Water pH min": "Easy Water pH moins",
    "Easy Water pH Plus": "Easy Water pH plus",
    "Filter Explore | san marino | New york": "Filtre Explore / San Marino / New York",
    "Filterset zwemspa": "Jeu de filtres pour spa de nage",
    "Fox spa filter": "Filtre pour spa Fox",
    "Fox spa kussen": "Coussin pour spa Fox",
    "Grote Rugsteun": "Grand dossier",
    "HaLu hoofdsteun": "Appuie-tête HaLu",
    "InSPAration Eucalyptus Mint aroma": "Parfum InSPAration eucalyptus et menthe",
    "Kleine ruggesteun": "Petit dossier",
    "Korte lamp 300w": "Lampe courte de 300 W",
    "Lange Lamp I4H": "Lampe longue I4H",
    "Melpool Chloorkorrels": "Chlore en granulés Melpool",
    "Melpool Chloortabletten 90/20": "Pastilles de chlore Melpool 90/20",
    "Melpool TA + Alkaliteit increaser": "Melpool TA+ (correcteur d’alcalinité)",
    "MySpa & Vogue filter": "Filtre pour spas MySpa et Vogue",
    "Nieuwe zwemspa filter": "Nouveau filtre de spa de nage",
    "Opgietmiddel dennen": "Essence de pin pour sauna",
    "Opgietmiddel klein lavendel": "Essence de lavande pour sauna (petit format)",
    "Spa Balancer Spa Balancer Ultrashock - Chloorvrije": "Spa Balancer Ultrashock, sans chlore",
    "Spa Vac Waterstofzuiger": "Aspirateur de spa Spa Vac",
    "SpaGoedkoop.be Myspa Hoek kussen": "Coussin d’angle MySpa (SpaGoedkoop.be)",
    "Sunspa Filter groot": "Grand filtre Sunspa",
    "Sunspa Filter klein": "Petit filtre Sunspa",
    "Wellness aroma Clary Sage": "Parfum Wellness à la sauge sclarée",
    "Wellness aroma Eucalyptus": "Parfum Wellness à l’eucalyptus",
    "Wellness aroma Lavendel": "Parfum Wellness à la lavande",
  }));

  const prefixFr = new Map(Object.entries({
    "Prijs": "Prix",
    "Categorie": "Catégorie",
    "Merk": "Marque",
    "Zoek": "Recherche",
    "Sortering": "Tri",
    "Type": "Type",
    "Personen": "Personnes",
    "Afmeting": "Dimensions",
    "Afwerking": "Finition",
    "Ligplaatsen": "Places allongées",
    "Model": "Modèle",
    "Houtsoort": "Essence de bois",
    "Formaat": "Format",
    "Kuipkleur": "Couleur de la cuve",
    "Kachel": "Poêle",
    "Verlichting": "Éclairage",
    "Filter": "Filtre",
    "Cover": "Couverture",
    "Extra's": "Extras"
  }));

  const replacementsFr = [
    [/\b(\d+)\s+producten\b/gi, "$1 produits"],
    [/\b(\d+)\s+model gevonden\./gi, "$1 modèle trouvé."],
    [/\b(\d+)\s+modellen gevonden\./gi, "$1 modèles trouvés."],
    [/^Stap\s+(\d+)\s+van\s+(\d+)$/i, "Étape $1 sur $2"],
    [/\bVanaf\s+/g, "À partir de "],
    [/\bProducten\b/g, "Produits"],
    [/\bproducten\b/g, "produits"],
    [/\bpersonen\b/g, "personnes"],
    [/\bpersoon\b/g, "personne"],
    [/\bzitplaatsen\b/g, "places assises"],
    [/\bligplaatsen\b/g, "places allongées"],
    [/\bstuks\b/g, "pièces"],
    [/\bliter\b/g, "litres"],
    [/\bjaar\b/g, "an"],
    [/\bJaar\b/g, "An"],
    [/\bRond model\b/g, "Modèle rond"],
    [/Onderhoudspakket/g, "Kit d'entretien"],
    [/\bOvaal model\b/g, "Modèle ovale"],
    [/\bVierkant model\b/g, "Modèle carré"],
    [/\bDichte achterzijde\b/g, "Arrière fermé"],
    [/\bHalfglas\b/g, "Semi-vitré"],
    [/\bDichte\b/g, "Fermé"],
    [/\bGesloten\b/g, "Fermé"],
    [/\bKrachtstroom\b/g, "Courant triphasé"],
    [/\bkrachtstroom\b/g, "courant triphasé"],
    [/\bkarakteristiek\b/g, "courbe"],
    [/\bnul en aarde\b/g, "neutre et terre"],
    [/\b1x fase\b/g, "1x phase"],
    [/\b2x fase\b/g, "2x phase"],
    [/\b3x fase\b/g, "3x phase"],
    [/\bfase\b/g, "phase"],
    [/\bamp\./g, "A"],
    [/(\d+)\s*A C courbe/g, "$1 A courbe C"],
    [/^Voorraad\s+(.+)\s+vernieuwen\.\.\.$/g, "Actualisation du stock de $1..."],
    [/^Live voorraad voor\s+(.+)\s+geladen\.$/g, "Stock en direct de $1 chargé."],
    [/^Voorraad\s+(.+)\s+laden\.\.\.$/g, "Chargement du stock de $1..."],
    [/^Voorraad\s+(.+)\s+geladen\.$/g, "Stock de $1 chargé."],
    [/^Voorraad\s+(.+)\s+opslaan\.\.\.$/g, "Enregistrement du stock de $1..."],
    [/^Alle voorraad is opgeslagen voor\s+(.+)\.$/g, "Tout le stock est enregistré pour $1."],
    [/^Bon gemaakt\. Voorraad\s+(.+)\s+is bijgewerkt\.$/g, "Ticket créé. Le stock de $1 a été mis à jour."],
    [/^Huidige voorraad:\s*/g, "Stock actuel : "],
    [/\bVoor het spa gedeelte:/g, "Pour la partie spa :"],
    [/\bVoor het zwemgedeelte:/g, "Pour la partie nage :"],
    [/\bAlle modellen\b/g, "Tous les modèles"],
    [/\bPromotie spa's\b/g, "Spas promotionnels"],
    [/\bDELight spa's\b/g, "spas DELight"],
    [/Bedankt voor uw interesse\. Hieronder vindt u een overzicht van de geselecteerde configuratie en bijhorende opties\./g, "Merci pour votre intérêt. Vous trouverez ci-dessous un aperçu de la configuration sélectionnée et des options correspondantes."]
  ];

  // Preserve brand and reference strings; translate named places only as display text.
  const cityFr = { Gent: 'Gand', Brugge: 'Bruges', Kortrijk: 'Courtrai', Lievegem: 'Lievegem' };
  const displayCities = text => text.replace(/\b(Gent|Brugge|Kortrijk)\b/g, city => cityFr[city]);
  const phraseFr = [
    [/^(Gent|Brugge|Kortrijk)$/g, city => cityFr[city]],
    [/^📍\s+.+$/, displayCities],
    [/^(?:Zelf afhalen in|À retirer sur place à) (Gent|Brugge|Kortrijk|Lievegem)$/i, (_, city) => 'À retirer sur place à ' + (cityFr[city] || city)],
    [/^(.+?) showroommodel (Gent|Brugge|Kortrijk)\s+—\s+(vooraanzicht|zijaanzicht|binnenzijde)$/i, (_, name, city, view) => `${name}, modèle d’exposition à ${cityFr[city]} : ${{vooraanzicht:'vue de face',zijaanzicht:'vue de côté',binnenzijde:'vue intérieure'}[view]}`],
    [/^(.+?)\s+[-–—]\s+(binnenkant|interieurdetail|zijaanzicht|foto \d+)$/i, (_, name, view) => `${translateText(name)} : ${{binnenkant:'vue intérieure',interieurdetail:'détail intérieur',zijaanzicht:'vue de côté'}[view] || view.replace(/^foto/i,'photo')}`],
    [/^Showroom (Gent|Brugge|Kortrijk|Lievegem)$/, (_, city) => 'Showroom de ' + (cityFr[city] || city)],
    [/^Voorraad (Gent|Brugge|Kortrijk|Lievegem)$/, (_, city) => 'Stock de ' + (cityFr[city] || city)],
    [/^Voorraad bijgewerkt:\s*(.+)$/i, 'Stock mis à jour : $1'],
    [/^Voorraad verouderd:?\s*(.*)$/i, 'Stock non actualisé : $1'],
    [/^Voorraad laden\.{3}$/, 'Chargement du stock…'],
    [/^\+\/-\s*(\d+)\s+weken onder voorbehoud$/i, 'Environ $1 semaines (sous réserve)'],
    [/^\+\/-\s*1\s+weken?\b/i, 'Environ 1 semaine'],
    [/^Tot en met (\d+ cm)$/i, 'Jusqu’à $1 inclus'],
    [/^(\d+) tot (\d+ cm)$/i, 'De $1 à $2'],
    [/^(\d+ cm) of groter$/i, '$1 ou plus'],
    [/^(\d+)\s+tot\s+(\d+)\s+personen$/i, '$1 à $2 personnes'],
    [/\b(\d+)\s+Personen\b/g, '$1 personnes'],
    [/^0 – enkel zitplaatsen$/i, '0 (places assises uniquement)'],
    [/^1 zitplaats$/i, '1 place assise'],
    [/^1\s+(?:producten|produits)$/i, '1 produit'],
    [/^(\d+)\s+producten gevonden\.$/i, '$1 articles trouvés.'],
    [/^1 product gevonden\.$/i, '1 article trouvé.'],
    [/\b(\d+)\s+registraties?\b/gi, (_, n) => n + (n === '1' ? ' enregistrement' : ' enregistrements')],
    [/^(\d+) bon(?:nen)?$/, (_, n) => n + (n === '1' ? ' ticket' : ' tickets')],
    [/^Pagina (\d+) van (\d+)$/, 'Page $1 sur $2'],
    [/^Verkoop\s+(?=[0-9a-f-]{12,}$)/i, 'Réf. de vente '],
    [/^Producten van verkoop (.+)$/, 'Articles de la vente de $1'],
    [/^BETAALD MET\s*:\s*/i, 'MODE DE PAIEMENT : '],
    [/\/stuk\b/i, ' / pièce'],
    [/^(\d+)\s+jaar garantie op de (cabine|stralers)(?:,\s*(\d+)\s+jaar garantie op de stralers)?$/i,
      (_, n, scope, m) => `${n} ${n === '1' ? 'an' : 'ans'} de garantie sur ${scope === 'cabine' ? 'la cabine' : 'les émetteurs'}${m ? `, ${m} ${m === '1' ? 'an' : 'ans'} sur les émetteurs` : ''}`],
    [/\b(\d+)\s+jaar\b/gi, (_, n) => n + (n === '1' ? ' an' : ' ans')],
    [/\b(\d+)\s+liter\b/gi, '$1 L'],
    [/^(\d+)\s+mm gehard glas$/i, 'Verre trempé de $1 mm'],
    [/\b(\d+)\s+tot\s+(\d+)\b/gi, '$1 à $2'],
    [/\bgraden\b/gi, '°C'],
    [/^(.+?), Ingeschoven: (.+)$/i, '$1 ; replié : $2'],
    [/^(\d+)\s+carbon stralers?,\s*(\d+)\s+dimbare Quartz stralers?$/i, '$1 émetteurs en carbone et $2 émetteurs à quartz réglables'],
    [/^(\d+)\s+carbon stralers?,\s*1\s+Full Spectrum straler$/i, '$1 émetteurs en carbone et 1 émetteur à spectre complet'],
    [/^(\d+)\s+full spectrum stralers?,\s*(\d+)\s+carbon stralers?$/i, '$1 émetteurs à spectre complet et $2 émetteurs en carbone'],
    [/^(\d+)\s+dimbare\s+(Full Spectrum|Quartz)\s+stralers?$/i, (_, n, type) => n + (type.toLowerCase() === 'quartz' ? ' émetteurs à quartz réglables' : ' émetteurs à spectre complet réglables')],
    [/^(\d+)\s+Full Spectrum stralers?$/i, '$1 émetteurs à spectre complet'],
    [/^(\d+)\s+carbon stralers?$/i, '$1 émetteurs en carbone'],
    [/^(\d+)\s+dimbare stralers?$/i, '$1 émetteurs réglables'],
    [/^(\d+) joules?\b/i, '$1 J'],
    [/^(\d+\s*kW), Los verkrijgbaar$/i, '$1, vendu séparément'],
    [/^(\d+(?:[.,]\d+)?)\s*pk$/i, (_, n) => n.replace('.', ',') + ' ch'],
    [/^((?:Air) \d+ jets)$/i, (_, name) => name.replace(/Air (\d+) jets/i,'$1 jets d’air')],
    [/^Water (\d+) jets$/i, '$1 jets d’eau'],
    [/^LED water (\d+) jets$/i, '$1 jets d’eau avec LED'],
    [/^(\d+) technische afbeeldingen voor hottubmodellen\.$/i, '$1 schémas techniques de bains nordiques.'],
    [/^(\d+\. )(Acrylic|Fiberglass) (.+?) (integrated|horizon|external)$/i, (_, n, material, size, kind) => {
      const finish = material === 'Acrylic' ? 'acrylique' : 'fibre de verre';
      const model = size.replace(/(\d)x(\d)/, '$1 × $2').replace(/(\d)cm/, '$1 cm');
      const heater = { integrated: 'poêle intégré', external: 'poêle externe', horizon: 'Horizon' }[kind];
      return n + model + ' – ' + finish + ' – ' + heater;
    }],
    [/^Onderweg(?: container ([\w-]+))?(?: -)? \+\/- (\d+) weken onder voorbehoud$/i,
      (_, container, n) => 'En transit' + (container ? ' (conteneur ' + container + ')' : '') + ' : environ ' + n + (n === '1' ? ' semaine' : ' semaines') + ' (sous réserve)'],
    [/^Foto (\d+)$/i, 'Photo $1'],
    [/^(?:SPA4500CL Goldline) (?:&#8211;|–) Side view1$/i, 'SPA4500CL Goldline : vue de côté'],
    [/\bCatana Standaard\b/gi, 'Catana Standard'],
    [/^Voorraad verouderd \(laatste update (.+?)\)\. Beschikbaarheid navragen\.$/i, 'Stock non actualisé (dernière mise à jour : $1). Veuillez demander confirmation.'],
    [/\b(\d+)\s*x\s*fase\b(?!\s*\d)/gi, (_, n) => n + (n === '1' ? ' phase' : ' phases')],
    [/\b(\d+)\s*x\s*fase\s*(\d+)\s*amp\.\s*C\s+karakteristiek\b/gi,
      (_, n, a) => n + (n === '1' ? ' phase' : ' phases') + ', ' + a + ' A (courbe C)'],
    [/\b(\d+)x\s*(\d+(?:\s*\(\d+\)\s*volt\s*\d+)?)\s*amp\.\s*C\s+karakteristiek\b/gi,
      (_, n, original) => n + ' × ' + original.replace(/\s*volt\s*/i, ' V, ') + ' A (courbe C)'],
    [/\b(\d+)\s*x\s*nul en aarde\b/gi, (_, n) => n + (n === '1' ? ' neutre' : ' neutres') + ' et terre'],
    [/\b(\d+)\s*amp\.\s*C\s+karakteristiek\b/gi, '$1 A (courbe C)'],
    [/\b(\d+)\s+Amp(?:ère)?\b/gi, '$1 A'],
    [/^(?:External|Integrated|Verta) [-–] \d+\s*kW, \d+$/i,
      original => original.replace(/^External/i, 'Poêle externe').replace(/^Integrated/i, 'Poêle intégré').replace(/^Verta/i, 'Poêle Verta').replace(/ -(.*?)(\d+)\s*kW, /, ' – $2 kW, inox ')],
    [/^(.+?) \b(?:showroommodel)\b (Gent|Brugge|Kortrijk)(?=\s|$)/i, (_, name, city) => translateText(name) + ' — modèle d’exposition à ' + cityFr[city]],
    [/^Zwemspa\s+(.+)$/i, (_, name) => 'Spa de nage ' + name.replace(/\bCatana Standaard\b/i,'Catana Standard')],
    [/^Barrelsauna\s+(.+)$/i, (_, name) => 'Sauna tonneau ' + name.replace(/\bHalf\s*glas\b/i,'arrière semi-vitré').replace(/Glazen achterwand/i,'arrière vitré')],
    [/^(.+?)\s+(\d+)\s+persoons\s+Infrarood\s+sauna$/i, 'Sauna infrarouge $1, $2 places'],
    [/^(.+?)\s+(?:Infrarood\s*sauna)$/i, 'Sauna infrarouge $1'],
    [/^(.+?)\s+Outdoor Sauna$/i, 'Sauna extérieur $1'],
    [/^(Alu (?:Lumen|Motion|Style|Wall)|Alusense)\s*-\s*(.*)$/i, (_, model, rest) => model + ' – ' +
      rest.split(/\s+-\s+/).map(part => ({
        'Antraciet':'anthracite', 'Zandgrijs':'gris sable', 'Wit':'blanc', 'Elektrisch':'motorisé',
        'overkapping met lamellen':'pergola à lames', 'Wandoverkapping':'pergola adossée'
      }[part] || part)).join(' – ')],
    [/^Alusense Carport\s*-\s*(.*)$/i, (_, rest) => 'Carport Alusense – ' + rest.replace(/ - /g,' – ').replace(/\bAntraciet\b/gi,'anthracite').replace(/\bWit\b/gi,'blanc')],
    [/^(\d{2}:\d{2})\s+·\s+(Gent|Brugge|Kortrijk)$/, displayCities],
    [/^.*(?:stock|Voorraad).* (?:Gent|Brugge|Kortrijk)\b.*$/i, displayCities]
  ];

  function getLanguageFromUrl() {
    try {
      const value = new URLSearchParams(window.location.search).get("lang");
      return SUPPORTED_LANGUAGES.has(value) ? value : "";
    } catch {
      return "";
    }
  }

  function getStoredLanguage() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return SUPPORTED_LANGUAGES.has(value) ? value : "";
    } catch {
      return "";
    }
  }

  const urlLanguage = getLanguageFromUrl();
  const currentLanguage = urlLanguage || getStoredLanguage() || "nl";

  try {
    window.localStorage.setItem(STORAGE_KEY, currentLanguage);
  } catch {
    // Ignore storage errors in private browsing or restricted contexts.
  }

  function isFrench() {
    return currentLanguage === "fr";
  }

  function preserveWhitespace(original, translated) {
    const leading = String(original).match(/^\s*/)?.[0] || "";
    const trailing = String(original).match(/\s*$/)?.[0] || "";
    return leading + translated + trailing;
  }

  function translateText(value) {
    if (!isFrench()) return value;

    const original = String(value ?? "");
    const trimmed = original.trim();
    if (!trimmed) return original;
    const normalizedKey = trimmed.replace(/\s+/g, " ");

    if (exactFr.has(trimmed) || exactFr.has(normalizedKey)) {
      return preserveWhitespace(original, exactFr.get(trimmed) || exactFr.get(normalizedKey));
    }

    const showroom = trimmed.match(/^(.+?)\s+[-—–]\s+showroommodel (Brugge|Gent|Kortrijk|Lievegem)$/i);
    if (showroom) {
      return preserveWhitespace(original, `${translateText(showroom[1])} — modèle d’exposition à ${cityFr[showroom[2]] || showroom[2]}`);
    }

    const colonMatch = trimmed.match(/^([^:]+):\s*(.*)$/);
    if (colonMatch) {
      const key = colonMatch[1].trim();
      const label = prefixFr.get(key) || exactFr.get(key);
      if (label) {
        const val = translateText(colonMatch[2]);
        return preserveWhitespace(original, `${label} :${val ? ' ' + val : ''}`);
      }
    }

    // Recognize whole phrases and tightly scoped patterns, never change catalogue IDs or data.
    let translated = trimmed;
    for (const [pattern, replacement] of phraseFr) {
      translated = translated.replace(pattern, replacement);
    }
    for (const [pattern, replacement] of replacementsFr) {
      translated = translated.replace(pattern, replacement);
    }
    translated = translated.replace(/€[\s ]*(\d{1,3}(?:[.\s  ]\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)(?![\d])/g,
      (_, amount) => amount.replace(/[.\s ]+/g, ' ') + ' €');
    translated = translated.replace(/^((?:Réduction|Remise)\s+)(?=\d)/, '$1de ');
    return preserveWhitespace(original, translated);
  }

  function translateAttribute(el, attr) {
    if (!el.hasAttribute(attr) || el.closest("[data-no-translate]")) return;
    const current = el.getAttribute(attr);
    const translated = translateText(current);
    if (translated !== current) el.setAttribute(attr, translated);
  }

  function shouldSkipElement(el) {
    if (!el) return false;
    const tag = el.nodeName;
    return tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || Boolean(el.closest("[data-no-translate]"));
  }

  function translateDocument(doc = document) {
    if (!isFrench() || !doc?.body) return;

    doc.documentElement.setAttribute("lang", "fr");
    if (doc.title) doc.title = translateText(doc.title);

    const walker = doc.createTreeWalker(
      doc.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent || shouldSkipElement(parent)) return NodeFilter.FILTER_REJECT;
          return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
      }
    );

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(node => {
      const translated = translateText(node.nodeValue);
      if (translated !== node.nodeValue) {
        const option = node.parentElement.closest('option');
        if (option && !option.hasAttribute('value')) option.value = option.value;
        node.nodeValue = translated;
      }
    });

    doc.querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach(el => {
      translateAttribute(el, "placeholder");
      translateAttribute(el, "aria-label");
      translateAttribute(el, "title");
      translateAttribute(el, "alt");
    });
  }

  function localizeUrl(value, language = currentLanguage) {
    if (!value || value.startsWith("#") || value.startsWith("mailto:") || value.startsWith("tel:") || value.startsWith("javascript:")) {
      return value;
    }

    try {
      const url = new URL(value, window.location.href);
      if (url.origin !== window.location.origin) return value;
      url.searchParams.set("lang", language);
      return url.pathname.split("/").pop() + url.search + url.hash;
    } catch {
      return value;
    }
  }

  function localizeLinks(doc = document) {
    doc.querySelectorAll("a[href]").forEach(link => {
      const href = link.getAttribute("href");
      const localized = localizeUrl(href);
      if (localized !== href) link.setAttribute("href", localized);
    });
  }

  function setLanguage(language) {
    if (!SUPPORTED_LANGUAGES.has(language)) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage errors.
    }

    const url = new URL(window.location.href);
    url.searchParams.set("lang", language);
    window.location.href = url.toString();
  }

  function injectSwitcher(doc = document) {
    if (doc.getElementById("sunspaLanguageSwitcher")) return;

    const style = doc.createElement("style");
    style.textContent = `
      .language-switcher{
        position:fixed;
        top:12px;
        right:12px;
        z-index:9999;
        display:inline-flex;
        align-items:center;
        gap:2px;
        padding:3px;
        border:1px solid rgba(15,23,42,.18);
        border-radius:999px;
        background:rgba(255,255,255,.94);
        box-shadow:0 8px 24px rgba(15,23,42,.12);
        backdrop-filter:blur(8px);
      }
      .language-switcher button{
        min-width:38px;
        height:32px;
        border:0;
        border-radius:999px;
        background:transparent;
        color:#0f172a;
        font:700 13px/1 Arial, Helvetica, sans-serif;
        cursor:pointer;
      }
      .language-switcher button.is-active{
        background:#0f172a;
        color:#fff;
      }
      body.showroom-menu-proposal .showroom-logo-row{
        padding-right:112px;
      }
      body.showroom-menu-proposal .showroom-top-kassa{
        flex:0 0 auto;
      }
      @media (max-width:700px){
        .language-switcher{
          top:8px;
          right:8px;
        }
        body.showroom-menu-proposal .showroom-logo-row{
          padding-right:98px;
        }
      }
      @media (max-width:700px){
        html[lang="fr"] .category-filter-title-wrap{
          width:100%;
          flex-wrap:wrap;
        }
        html[lang="fr"] .category-back-btn{
          width:auto;
          max-width:100%;
          white-space:normal;
        }
      }
      @media print{
        .language-switcher{display:none!important;}
      }
    `;
    doc.head.appendChild(style);

    const switcher = doc.createElement("div");
    switcher.className = "language-switcher";
    switcher.id = "sunspaLanguageSwitcher";
    switcher.setAttribute("aria-label", "Taal kiezen");
    switcher.innerHTML = `
      <button type="button" data-language="nl" class="${currentLanguage === "nl" ? "is-active" : ""}">NL</button>
      <button type="button" data-language="fr" class="${currentLanguage === "fr" ? "is-active" : ""}">FR</button>
    `;

    switcher.querySelectorAll("button").forEach(button => {
      button.addEventListener("click", () => setLanguage(button.dataset.language));
    });

    doc.body.appendChild(switcher);
  }

  function observeTranslations() {
    if (!isFrench() || !window.MutationObserver) return;
    let pending = false;
    const observer = new MutationObserver(() => {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(() => {
        pending = false;
        translateDocument(document);
        localizeLinks(document);
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function translatePrintWindow(win) {
    if (!isFrench() || !win?.document) return;
    translateDocument(win.document);
  }

  window.SunspaI18n = {
    lang: currentLanguage,
    locale: isFrench() ? "fr-BE" : "nl-BE",
    isFrench,
    t: translateText,
    localizeUrl,
    localizeLinks,
    translateDocument,
    translatePrintWindow,
    setLanguage
  };

  document.addEventListener("DOMContentLoaded", () => {
    injectSwitcher(document);
    localizeLinks(document);
    translateDocument(document);
    observeTranslations();
  });
})();
