# Kodknäckaren

En skolapp i matematik och teknik för åk 7–9, för elever som vill ha en utmaning: kryptering och kodknäckning. Ren HTML, CSS och JavaScript utan byggsteg, utan konto och utan att något lämnar enheten.

## Stationerna
Varje station börjar med en modell att utforska och en förutsägelse. Sedan kommer sex uppgifter som klättrar från Nivå 1 (åk 7) till **Kluring** (gymnasiet). Ledtrådar i tre steg (knuff → metod → ett löst steg), en förklaring efter varje svar, repetition av missade uppgifter, lättare uppgift efter två missar, extra stjärna utan ledtrådar och "klar" efter fyra rätt i rad.

1. **Caesarhjulet** – ett chifferhjul att vrida (med fingret eller ◀ ▶) och ett eget meddelande. Kryptera, avkryptera, hitta nyckeln, knäck ett meddelande, sammansatta nycklar, varför ROT13 inte finns med 29 bokstäver.
2. **Frekvensjakten** – stapeldiagram över chiffertexten med svensk text som prickar ovanpå; ett reglage provar nycklar. Vanligaste bokstaven, nyckel ur frekvens, mönster av två staplar, korta texter där E inte vinner, blandade alfabet.
3. **Klockräkning** – en klocka med 2–29 platser. Modulo, 24-timmarsklockan, veckodagar, sista siffran i potenser, inverser, rester av produkter och en Utmaning med flera vägar (resten 1 vid delning med 2–6, delbart med 7).
4. **Vigenère** – en tabell där nyckelordet upprepas under meddelandet. Kryptera, avkryptera, nyckelbokstav, vilken nyckelbokstav som används var, Kasiskis metod och attack med känd klartext.
5. **Öppna nycklar** – mini-RSA med n = 33, 51 och 55. Hänglåsmetoden, https, faktorisering (Utmaning, till exempel 899 = 30² − 1²), kryptera och avkryptera, hitta den hemliga nyckeln d.
6. **Blandad utmaning** – åtta uppgifter från alla stationer.

Alfabetet har 29 bokstäver (A–Ö, A = 0). Prickarna i Frekvensjakten bygger på appens egna svenska texter.

## Lgr22
- **MA.7-9.1.1** Reella tal och deras egenskaper samt talens användning i matematiska situationer.
- **MA.7-9.2.4** Mönster i talföljder och geometriska mönster samt hur de konstrueras, beskrivs och uttrycks generellt.
- **MA.7-9.4.3** Tabeller, diagram och grafer samt hur de tolkas och används för att beskriva resultat av egna och andras undersökningar, såväl med som utan digitala verktyg.
- **MA.7-9.6.1** Strategier för att lösa matematiska problem i olika situationer och inom olika ämnesområden samt värdering av valda strategier och metoder.
- **TK.7-9.1.2** Möjligheter, risker och säkerhet vid teknikanvändning i samhället, däribland vid lagring av data.

(Även i `curriculum.json`.)

## Filerna
- `app.js` – innehållet: modellerna, uppgiftsgeneratorerna och omgången med nivåer.
- `core.js` – Skolappars motor för stationer (stjärnor, ljud, resultat). Oförändrad.
- `index.html`, `style.css`, `icon.svg`, `manifest.webmanifest`, `card.png` (kortbild).

Kodsnutten `kotten.js` rapporterar `round_start`, `level`, `hint`, `round_done` och `sound_off`. Ingen talsyntes.
