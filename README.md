# Pierushakki

Oikea shakki, jossa jokainen siirto kulkee pierun voimalla. Pierupelin tussihahmot (Tussit) pelaavat Kick Boxingin pikselihahmoja (Pikselit) vastaan.

Pelaa: https://pierupojat.fi/pierushakki/

- **Moninpeli netissä:** toinen tekee pelin, toinen liittyy koodilla, linkillä tai QR-koodilla. Jos yhteys pätkii tai sivu latautuu uudestaan, peli jatkuu samasta kohdasta.
- **Kaksi pelaajaa samalla laitteella** tai **kuusi eritasoista bottia**.
- Napauta tai raahaa. Tietokoneella toimivat myös nuolet ja Enter.
- Säännöt ovat oikean shakin: tornitus, ohestalyönti, korotus, patti, kolme toistoa ja 50 siirtoa.

## Muokkaaminen

Peli on pelkkiä staattisia tiedostoja, eikä sitä tarvitse kääntää. Säännöt ovat tiedostossa `js/shakki.js`, botti ja sen tasot `js/botti.js`, nappulat ja taustat `js/kuvat.js`, pierut ja muut äänet `js/aanet.js` (Pierupelistä), moninpeli `js/verkko.js` ja itse peli animaatioineen `js/main.js`. Kun moninpelin viestit muuttuvat, kasvata `V`-numeroa tiedostossa `js/verkko.js`.

Kokeile omalla koneella: `python3 -m http.server`. Testit: `node test/saannot.mjs` (säännöt ja botti) ja `node test/selain.js` (peli selaimessa, ohje tiedoston alussa).

Moninpelissä [PeerJS](https://peerjs.com/) yhdistää laitteet suoraan toisiinsa. Jos suora yhteys ei aukea, `js/vara.js` kuljettaa samat viestit salattuina julkisen viestipalvelun kautta (testi: `node test/reitti.js`). QR-koodin piirtää [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator).
