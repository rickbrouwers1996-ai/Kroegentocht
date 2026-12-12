# 🍺 Kroegentocht Brugge

Web-app voor een kroegentocht in Brugge tijdens een vriendenweekend. Werkt op elke telefoon, zonder installatie of build-stap.

## Functies
Ingesteld voor de ploeg: 🦁 Rick, 🦊 Nick L., 🐻 Nick M., 🐺 Dennis en 🦅 Kevin.

- **⏰ Dagplanning**: 14:00 start met een middagronde (De Republiek → Rose Red → De Garre → 2be), 17:00 reservering bij De Halve Maan, daarna avondeten (kies uit 5 restaurants) en de avondkroegen tot de Eiermarkt. Aftelling per stop en een waarschuwing wanneer je moet vertrekken om de reservering te halen.
- **🗺️ Route**: 9 kroegen + etenstop in wandelvolgorde, verdeeld in middag / brouwerij & eten / avond op een kaart, met tip, opdracht en geschatte looptijd naar de volgende stop. Navigeren via Google Maps, afvinken, overslaan, herschikken en eigen kroegen toevoegen.
- **🍻 Ploeg**: tellers voor bier, water en punten per persoon, met een waterherinnering bij 3 bier meer dan water.
- **🃏 De Brugse Kaart** (hoofdspel): in elke kroeg trekt iedereen een kaart die bepaalt welk bier je drinkt.
  2 Dubbel · 3 Tripel · 4 Quadrupel · 5 Buddy (zelfde bier, tegelijk drinken) · 6 Kutbier · 7 Drankregel + zelfde bier als rechts · 8 Allerlaatste van de kaart · 9 Groep roept een nummer · 10 Duurste van de kaart · Boer: barman kiest · Vrouw: groep kiest · Koning: kies voor een ander en krijg zijn bier · Aas: drink wat je wilt · Joker: 2 biertjes, trek opnieuw voor het tweede.
- **📝 Bier**: bierlogboek met sterrenscore per persoon en een top 10 van de beste bieren.
- **🎲 Spel**: geheime missies (telefoon doorgeven, alleen de eigenaar kijkt), roulette en willekeurige opdrachten (inclusief Nick-duel).
- **🏆 Eindstand**: de avond in cijfers (bieren, rondjes, km gelopen…) en awards zoals Koning van Brugge, Gulle Gever en Waterkampioen.
- **📋 Kopieer overzicht**: knop onder de route die de actuele route (tijden, adressen, gekozen restaurant) met per stop wat hem bijzonder maakt als tekst kopieert voor de groepsapp.
- **🔗 Stand delen**: één link naar de groepsapp; wie hem opent, krijgt dezelfde stand.
- **📱 Installeerbaar en offline**: "Zet op beginscherm"; werkt ook bij slecht bereik (na één keer laden).

Gegevens worden in de browser van het toestel bewaard. Laat één persoon de "kapitein" zijn die de stand bijhoudt en af en toe deelt.

## Lokaal openen
Start een lokale server (nodig voor offline-modus):
```
python3 -m http.server 8000
```

## Online zetten (gratis)
- **Netlify Drop**: sleep de map naar https://app.netlify.com/drop
- **GitHub Pages**: Settings → Pages → Deploy from branch → kies de branch en `/ (root)`

## Kroegen aanpassen
Bewerk `data.js` (kroegen, ploeg, biersuggesties, missies). Openingsuren wisselen, check ze vooraf!
