# 🍺 Kroegentocht Brugge

Web-app voor een kroegentocht in Brugge tijdens een vriendenweekend. Werkt op elke telefoon, zonder installatie of build-stap.

## Functies
- **Route**: 9 kroegen in wandelvolgorde op een kaart (OpenStreetMap), met tips en een opdracht per kroeg
- **Navigatie**: één tik opent Google Maps met wandelroute naar de volgende stop
- **Afvinken, overslaan, herschikken** en **eigen kroegen toevoegen** (locatie kiezen via de kaart)
- **Scores**: per deelnemer bier 🍺, water 💧 en punten ⭐ bijhouden, met een 👑 voor de leider
- **Spelletjes**: "wie betaalt het rondje"-roulette en willekeurige opdrachten

Gegevens worden opgeslagen in de browser (localStorage) van het toestel. Laat één persoon de "kapitein" zijn die de scores bijhoudt.

## Lokaal openen
Open `index.html` in een browser, of:
```
python3 -m http.server 8000
```

## Online zetten (gratis)
- **Netlify Drop**: sleep de map naar https://app.netlify.com/drop
- **GitHub Pages**: Settings → Pages → Deploy from branch → kies de branch en `/ (root)`

## Kroegen aanpassen
Bewerk `data.js`. Openingsuren wisselen, check ze vooraf!
