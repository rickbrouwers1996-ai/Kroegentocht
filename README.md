# 🍺 Kroegentocht Brugge

Web-app voor een kroegentocht in Brugge tijdens een vriendenweekend. Werkt op elke telefoon, zonder installatie of build-stap.

## Functies
Ingesteld voor de ploeg: 🦁 Rick, 🦊 Nick L., 🐻 Nick M., 🐺 Dennis en 🦅 Kevin.

- **⏰ Dagplanning**: 14:00 start met een middagronde (Vlissinghe → Rose Red → De Garre → 2be), 17:00 reservering bij De Halve Maan, daarna avondeten (kies uit 5 restaurants) en de avondkroegen tot de Eiermarkt. Aftelling per stop en een waarschuwing wanneer je moet vertrekken om de reservering te halen.
- **🗺️ Route**: 9 kroegen + etenstop in wandelvolgorde, verdeeld in middag / brouwerij & eten / avond op een kaart, met tip, opdracht en geschatte looptijd naar de volgende stop. Navigeren via Google Maps, afvinken, overslaan, herschikken en eigen kroegen toevoegen.
- **🍻 Ploeg**: rondjessysteem (wie de minste rondjes gaf, is aan de beurt; iedereen krijgt +1 🍺), tellers voor bier, water en punten, en een waterherinnering bij 3 bier meer dan water.
- **📝 Bier**: bierlogboek met sterrenscore per persoon en een top 10 van de beste bieren.
- **📜 Huisregels**: kies zelf welke drankspelregels gelden, zoals 🪜 trapje op/trapje af (de app checkt het alcoholpercentage), 🤴 kroegkoning met decreet, 🚫 verboden woord per kroeg, 🦊 Welke Nick?, 🕐 klokslag, 🃏 joker en meer. Strafpunten 🟥 per persoon; de Regelbreker haalt de koffiekoeken.
- **🎲 Spel**: geheime missies (telefoon doorgeven, alleen de eigenaar kijkt), roulette en willekeurige opdrachten (inclusief Nick-duel).
- **🏆 Eindstand**: de avond in cijfers (bieren, rondjes, km gelopen…) en awards zoals Koning van Brugge, Gulle Gever en Waterkampioen.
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
