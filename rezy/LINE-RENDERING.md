# Přímky na celé ploše – společný renderer

Délka přímky je matematicky neomezená. Rovnoběžky ani kolmice se proto
nezkracují na vzdálenost mezi použitými body či na pomocný rozsah
`displaySpan`. Úsečky naopak zachovávají koncové body a případné
polopřímky v pravoúhlém průhledu za rovinou svůj počátek.

Renderer spočítá ořez přímo z reálného obdélníku SVG a inverzní
transformace do souřadnic výkresu. Funguje i v bílém prostoru mimo
nominální viewBox, při přiblížení, otevření postupu, změně rozměrů,
otáčení tělesa, různých školních pohledech a v anaglyfu. Totéž platí pro
dané přímky v náčrtku a přímky v pravoúhlém pohledu. Export JPG používá
stejný skutečný obdélník místo původního pevného rámu 720×520.

Plné a skryté čárkované části se dělí na analyticky určených průchodech
projekcemi hran a rovinami stěn. Části na sebe bez mezer navazují.
Prostorový průsečík se počítá nezávisle na tom, zda je momentálně viditelný
ve výřezu. Mimoběžky nejsou průsečíky a úsečka se samovolně neprodlužuje.
Při velmi vzdáleném pomocném průsečíku se výkres automaticky přizpůsobí,
aby zadané i sestrojené body byly vidět; značky a popisky zůstávají čitelné.

Test `tools/test-native-lines.cjs` ověřuje celý katalog včetně
interních úloh: matematické souřadnice, zapsané průsečíky, ořez skutečných
přímek na okraje, návaznost čárkovaných částí, incidence bod–přímka,
projekce, zoom, rotace, obě anaglyfické projekce, náčrtek, export JPG
a PC/mobilní vykreslení. Nezměněný katalog je kontrolován otiskem.
Po ověření testu a požadavku na opravu celé aplikace byla stejná
oprava rendereru přenesena do `index.html`. Testovací odchylky a
neschválené testové změny zůstávají výhradně v `test.html`.
Produkční variantu auditujeme pomocí `NATIVE_LINES_TARGET=production
node tools/test-native-lines.cjs`.
