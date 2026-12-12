// Dagplanning: 14:00 middagronde (noord → zuid, eindigt vlak bij De Halve Maan),
// 17:00 brouwerij (gereserveerd), daarna eten en de avondkroegen richting Eiermarkt.
// Tijden zijn richtlijnen, behalve de reservering.
// Coördinaten zijn bij benadering; openingsuren wisselen, check ze vooraf!
const DEFAULT_BARS = [
  {
    id: "republiek",
    highlight: "Groot café met binnenplaats en terras, genoeg plek voor de hele groep",
    time: "14:00",
    phase: "middag",
    name: "De Republiek",
    address: "Sint-Jakobsstraat 36",
    lat: 51.2099, lng: 3.2212,
    tip: "Startpunt! Ruim café met binnenplaats; met vijf man vind je hier makkelijk een tafel. Rose Red is een paar minuten lopen.",
    challenge: "Startfoto met de hele ploeg! Iedereen voorspelt wie vandaag als eerste een kutbier (6) trekt. Goed geraden = punt.",
  },
  {
    id: "rose-red",
    highlight: "Rozen aan het plafond en een sterke selectie trappisten",
    time: "14:50",
    phase: "middag",
    name: "Café Rose Red",
    address: "Cordoeaniersstraat 16",
    lat: 51.2093, lng: 3.2257,
    tip: "Gezellig café met rozen aan het plafond en een sterke selectie trappisten.",
    challenge: "Tel de rozen boven je tafel. Wie het verst ernaast zit, haalt de chips.",
  },
  {
    id: "garre",
    highlight: "Verstopt in een steegje bij de Markt; huisbier Tripel van de Garre (11%) met kaasblokjes",
    time: "15:35",
    phase: "middag",
    name: "Staminee De Garre",
    address: "De Garre 1",
    lat: 51.2079, lng: 3.2257,
    tip: "Verstopt steegje bij de Markt. Het huisbier Tripel van de Garre (11%) wordt geserveerd met kaasblokjes.",
    challenge: "Max. 3 glazen Tripel van de Garre in de hele tocht, zegt de traditie. Wie verzint de beste toast?",
  },
  {
    id: "2be",
    highlight: "Muur vol Belgische bieren en een terras aan het water",
    time: "16:15",
    phase: "middag",
    name: "2be Beer Wall",
    address: "Wollestraat 53",
    lat: 51.2063, lng: 3.2268,
    tip: "Muur vol Belgische bieren en terras aan de Dijver. Laatste stop voor de brouwerij: De Halve Maan is ± 6 min lopen.",
    challenge: "Groepsfoto met de bierenmuur. Iedereen wijst naar het bier dat hij of zij als volgende neemt.",
  },
  {
    id: "halve-maan",
    highlight: "Brouwerij van Brugse Zot en Straffe Hendrik, bekend van de bierpijpleiding onder de stad",
    time: "17:00",
    phase: "brouwerij",
    name: "Brouwerij De Halve Maan",
    address: "Walplein 26",
    lat: 51.2026, lng: 3.2249,
    reserved: true,
    tip: "Jullie reservering is om 17:00, dus kom op tijd! Brugse Zot of Straffe Hendrik, vers van de brouwerij.",
    challenge: "Laat iedereen raden hoeveel kilometer de bierpijpleiding onder Brugge lang is. Wie het dichtst zit, wint.",
  },
  {
    // Etenstop: kies een restaurant, dan nemen naam/adres/locatie de waarden van die keuze over.
    id: "eten",
    type: "food",
    time: "18:45",
    phase: "brouwerij",
    name: "🍽️ Avondeten (kies een restaurant)",
    address: "Nog te kiezen",
    lat: null, lng: null,
    challenge: "Wie het laatst zijn bord leeg heeft, kiest het eerste bier in de volgende kroeg… voor de hele groep.",
  },
  {
    id: "cambrinus",
    highlight: "Bierkaart met honderden bieren",
    time: "20:30",
    phase: "avond",
    name: "Bierbrasserie Cambrinus",
    address: "Philipstockstraat 19",
    lat: 51.2096, lng: 3.2266,
    tip: "Bierkaart met honderden bieren. De avond kan beginnen!",
    challenge: "Iedereen kiest blind een bier door een willekeurige pagina en regel van de bierkaart aan te wijzen.",
  },
  {
    id: "trappiste",
    highlight: "Sfeervolle middeleeuwse kelder uit de 13e eeuw",
    time: "21:30",
    phase: "avond",
    name: "Le Trappiste",
    address: "Kuipersstraat 33",
    lat: 51.2097, lng: 3.2234,
    tip: "Middeleeuwse kelder uit de 13e eeuw. Sfeervol en ruim.",
    challenge: "Bestel je bier in het Frans. Lukt het niet? Strafpunt.",
  },
  {
    id: "poatersgat",
    highlight: "Kelderbar achter een klein deurtje: goed zoeken!",
    time: "22:30",
    phase: "avond",
    name: "'t Poatersgat",
    address: "Vlamingstraat 82",
    lat: 51.2111, lng: 3.2233,
    tip: "Kelderbar via een klein deurtje (een 'paterspoortje'). Goed letten, je loopt er makkelijk voorbij.",
    challenge: "Wie het deurtje als eerste vindt, wijst iemand aan die een rondje water haalt.",
  },
  {
    id: "eiermarkt",
    highlight: "Pleintje met cafés naast elkaar die laat open zijn",
    time: "23:30",
    phase: "avond",
    name: "Eiermarkt (afsluiter)",
    address: "Eiermarkt",
    lat: 51.2097, lng: 3.2247,
    tip: "Pleintje met meerdere cafés naast elkaar die laat open zijn. Perfecte eindhalte.",
    challenge: "Iedereen vertelt het hoogtepunt van de avond in maximaal 5 woorden.",
  },
];

const GENERIC_CHALLENGES = [
  "Spreek de rest van deze stop alleen in het West-Vlaams (of probeer het).",
  "Proost met een onbekende aan de bar.",
  "Laat de barman een bier voor je kiezen.",
  "Leg in 30 seconden uit waarom jouw bier het beste is.",
  "Niemand mag 'bier' zeggen tot de volgende stop. Wie het toch doet: strafpunt.",
  "Maak een selfie met iets dat met zwanen te maken heeft.",
  "Raad het alcoholpercentage van je bier. Het dichtst erbij krijgt een punt.",
  "Wissel van plek met degene tegenover je.",
  "Iedereen drinkt deze ronde een glas water erbij. 💧",
  "Doe een toast in een taal die je niet spreekt.",
  "Vertel een gênant verhaal over de persoon links van je.",
  "Bedenk een bijnaam voor deze kroeg. De groep stemt over de beste.",
];

// De ploeg. "name" is de korte naam in de app (twee Nicks, dus met initiaal).
const DEFAULT_PLAYERS = [
  { id: "rick",   name: "Rick",    full: "Rick",               emoji: "🦁", color: "#c0392b" },
  { id: "nick-l", name: "Nick L.", full: "Nick Liebregts",     emoji: "🦊", color: "#d35400" },
  { id: "nick-m", name: "Nick M.", full: "Nick Moelands",      emoji: "🐻", color: "#8e5b2c" },
  { id: "dennis", name: "Dennis",  full: "Dennis van Engelen", emoji: "🐺", color: "#2c6e9e" },
  { id: "kevin",  name: "Kevin",   full: "Kevin Nijmeijer",    emoji: "🦅", color: "#2e7d4f" },
];

// Suggesties voor het bierlogboek
const BEER_SUGGESTIONS = [
  "Brugse Zot Blond", "Brugse Zot Dubbel", "Straffe Hendrik Tripel", "Straffe Hendrik Quadrupel",
  "Tripel van de Garre", "Brugge Tripel", "Westmalle Tripel", "Westmalle Dubbel", "Westvleteren 12",
  "Rochefort 10", "Orval", "Chimay Blauw", "Duvel", "Kwak", "Tripel Karmeliet", "Gulden Draak",
  "La Chouffe", "St. Bernardus Abt 12", "Kriek", "Jupiler", "Leffe Blond",
];

// Geheime missies: iedereen krijgt er één, alleen hij mag 'm zien. Voltooid = 3 punten.
const SECRET_MISSIONS = [
  "Laat iemand anders een foto van jou maken zonder dat hij doorheeft dat het jouw idee was.",
  "Krijg iemand zover dat hij 'Brugse Zot' zegt zonder dat je het woord zelf noemt.",
  "Zorg dat de hele groep tegelijk proost, op jouw initiatief, minstens 3 keer vanavond.",
  "Laat een barman of serveerster jouw naam onthouden en die later terug gebruiken.",
  "Verwerk het woord 'zwaan' 5 keer onopgemerkt in gesprekken.",
  "Krijg een van de anderen zover dat hij jouw bier betaalt, zonder dat het zijn beurt is.",
  "Laat iemand van de groep een liedje zingen (al is het maar één regel).",
  "Zorg dat iemand anders zijn jas of trui laat liggen en jij hem 'redt'.",
  "Krijg een high five van een onbekende.",
  "Laat de groep een kroeg kiezen die jij stiekem al in gedachten had: noteer 'm vooraf.",
  "Steel iemands plek aan tafel, minstens 3 keer zonder dat het opvalt.",
  "Laat iemand anders een bier bestellen dat jij hebt aangeraden.",
];

// Restaurantopties voor de etenstop, allemaal op loopafstand van De Halve Maan of de route.
// Op een weekendavond met 5 personen: reserveer vooraf!
const FOOD_OPTIONS = [
  {
    id: "brasserie-halve-maan",
    highlight: "Na de brouwerij gewoon blijven zitten",
    name: "Brasserie De Halve Maan",
    address: "Walplein 26",
    lat: 51.2026, lng: 3.2249,
    kind: "Belgische brasserie",
    tip: "Gewoon blijven zitten na de brouwerij: 0 minuten lopen. Stoofvlees met Brugse Zot is een klassieker.",
  },
  {
    id: "cambrinus",
    highlight: "Eten en meteen door met de enorme bierkaart",
    name: "Bierbrasserie Cambrinus",
    address: "Philipstockstraat 19",
    lat: 51.2096, lng: 3.2266,
    kind: "Bierbrasserie",
    tip: "Eten en daarna gewoon doorgaan met de enorme bierkaart. Telt meteen als kroegstop.",
    barId: "cambrinus",
  },
  {
    id: "vlaamsche-pot",
    highlight: "Stoverij, waterzooi en mosselen in Vlaamse potten",
    name: "De Vlaamsche Pot",
    address: "Helmstraat 3",
    lat: 51.2068, lng: 3.2219,
    kind: "Vlaamse keuken",
    tip: "Traditionele Vlaamse potten: stoverij, waterzooi en mosselen.",
  },
  {
    id: "den-dyver",
    highlight: "Gerechten met bier, per gang een bijpassend bier",
    name: "Den Dyver",
    address: "Dijver 5",
    lat: 51.2065, lng: 3.2273,
    kind: "Koken met bier (iets chiquer)",
    tip: "Gerechten bereid met bier en per gang een bijpassend bier.",
  },
  {
    id: "frituur",
    highlight: "Echte Belgische frieten, snel en goedkoop",
    name: "Frituur Chez Vincent",
    address: "Sint-Salvatorskerkhof 1",
    lat: 51.2055, lng: 3.2216,
    kind: "Frietkot (snel en goedkoop)",
    tip: "Echte Belgische frieten met stoofvleessaus. Snel gegeten, meer tijd voor bier.",
  },
];

// Kopjes boven de delen van de dag in de routelijst
const PHASES = {
  middag: "☀️ Middag",
  brouwerij: "🍺 Brouwerij & eten",
  avond: "🌙 Avond",
};

// Alcoholpercentages (bij benadering) voor "trapje op, trapje af"
const BEER_ABV = {
  "brugse zot blond": 6.0, "brugse zot dubbel": 7.5, "straffe hendrik tripel": 9.0,
  "straffe hendrik quadrupel": 11.0, "tripel van de garre": 11.0, "brugge tripel": 8.7,
  "westmalle tripel": 9.5, "westmalle dubbel": 7.0, "westvleteren 12": 10.2, "rochefort 10": 11.3,
  "orval": 6.2, "chimay blauw": 9.0, "duvel": 8.5, "kwak": 8.4, "tripel karmeliet": 8.4,
  "gulden draak": 10.5, "la chouffe": 8.0, "st. bernardus abt 12": 10.0, "kriek": 4.0,
  "jupiler": 5.2, "leffe blond": 6.6,
};

// ---------- De Brugse Kaart ----------
// In elke kroeg trekt iedereen één kaart; de regel geldt voor wie hem trekt, alleen in die kroeg.
const CARD_RULES = {
  "2":  { icon: "🟤", name: "Dubbel",          rule: "Je drinkt een dubbel." },
  "3":  { icon: "🟡", name: "Tripel",          rule: "Je drinkt een tripel." },
  "4":  { icon: "⚫", name: "Quadrupel",       rule: "Je drinkt een quadrupel." },
  "5":  { icon: "🤝", name: "Buddy",           rule: "Kies een buddy. Jullie drinken hetzelfde bier en drinken tegelijkertijd." },
  "6":  { icon: "🤢", name: "Kutbier",         rule: "Je drinkt een kutbier: de groep kiest het bier van de kaart dat jij het minst lekker vindt." },
  "7":  { icon: "📏", name: "Drankregel",      rule: "Je verzint een drankregel die deze kroeg voor iedereen geldt, en je drinkt hetzelfde bier als degene rechts van jou." },
  "8":  { icon: "📜", name: "Allerlaatste",    rule: "Je drinkt het allerlaatste bier van de kaart." },
  "9":  { icon: "🎯", name: "Nummer",          rule: "De groep roept een nummer. Je telt op de bierkaart en kiest dat bier." },
  "10": { icon: "💎", name: "Duurste",         rule: "Je drinkt het duurste van de kaart (1 drankje)." },
  "B":  { icon: "🍺", name: "Barman kiest",    rule: "De barman kiest je bier." },
  "V":  { icon: "👥", name: "Groep kiest",     rule: "De groep kiest je bier." },
  "H":  { icon: "🤴", name: "Koning",          rule: "Jij kiest het bier voor een ander, en jij krijgt zijn bier: wat hij volgens zijn eigen kaart had moeten drinken." },
  "A":  { icon: "🎫", name: "Vrije keus",      rule: "Je drinkt wat je wilt." },
  "JOKER": { icon: "🃏", name: "Joker",        rule: "Je drinkt 2 biertjes: één kies je zelf, voor het andere trek je opnieuw een kaart." },
};

const CARD_TIP = "🤷 Heeft de kroeg geen bier dat bij je kaart past? Dan kiest de groep het dichtstbijzijnde alternatief.";
