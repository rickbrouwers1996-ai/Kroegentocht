// Kroegen in Brugge, in een logische wandelvolgorde (zuid → centrum → noord → Eiermarkt).
// Coördinaten zijn bij benadering; openingsuren wisselen, check ze vooraf!
const DEFAULT_BARS = [
  {
    id: "halve-maan",
    name: "Brouwerij De Halve Maan",
    address: "Walplein 26",
    lat: 51.2026, lng: 3.2249,
    tip: "Brugse Zot of Straffe Hendrik, vers van de brouwerij. Ideaal als start (rondleiding mogelijk, vooraf reserveren).",
    challenge: "Laat iedereen raden hoeveel kilometer de bierpijpleiding onder Brugge lang is. Wie het dichtst zit, wint.",
  },
  {
    id: "2be",
    name: "2be Beer Wall",
    address: "Wollestraat 53",
    lat: 51.2063, lng: 3.2268,
    tip: "Muur vol Belgische bieren en terras aan de Dijver. Mooie groepsfoto-plek.",
    challenge: "Groepsfoto met de bierenmuur. Iedereen wijst naar het bier dat hij of zij als volgende neemt.",
  },
  {
    id: "garre",
    name: "Staminee De Garre",
    address: "De Garre 1",
    lat: 51.2079, lng: 3.2257,
    tip: "Verstopt steegje bij de Markt. Het huisbier Tripel van de Garre (11%) wordt geserveerd met kaasblokjes.",
    challenge: "Max. 3 glazen Tripel van de Garre in de hele tocht, zegt de traditie. Wie verzint de beste toast?",
  },
  {
    id: "cambrinus",
    name: "Bierbrasserie Cambrinus",
    address: "Philipstockstraat 19",
    lat: 51.2096, lng: 3.2266,
    tip: "Bierkaart met honderden bieren. Goede plek om ook iets te eten.",
    challenge: "Iedereen kiest blind een bier door een willekeurige pagina en regel van de bierkaart aan te wijzen.",
  },
  {
    id: "rose-red",
    name: "Café Rose Red",
    address: "Cordoeaniersstraat 16",
    lat: 51.2093, lng: 3.2257,
    tip: "Gezellig café met rozen aan het plafond en een sterke selectie trappisten.",
    challenge: "Tel de rozen boven je tafel. Wie het verst ernaast zit, haalt de chips.",
  },
  {
    id: "trappiste",
    name: "Le Trappiste",
    address: "Kuipersstraat 33",
    lat: 51.2097, lng: 3.2234,
    tip: "Middeleeuwse kelder uit de 13e eeuw. Sfeervol en ruim.",
    challenge: "Bestel je bier in het Frans. Lukt het niet? Strafpunt.",
  },
  {
    id: "poatersgat",
    name: "'t Poatersgat",
    address: "Vlamingstraat 82",
    lat: 51.2111, lng: 3.2233,
    tip: "Kelderbar via een klein deurtje (een 'paterspoortje'). Goed letten, je loopt er makkelijk voorbij.",
    challenge: "Wie het deurtje als eerste vindt, wijst iemand aan die een rondje water haalt.",
  },
  {
    id: "vlissinghe",
    name: "Herberg Vlissinghe",
    address: "Blekersstraat 2",
    lat: 51.2132, lng: 3.2306,
    tip: "Een van de oudste cafés van Brugge (sinds 1515). Achteraan een tuin met petanquebaan.",
    challenge: "Potje petanque: verliezend team trakteert op de volgende stop.",
  },
  {
    id: "eiermarkt",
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
