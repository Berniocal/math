# Původní úlohy ze stereometrie v aplikaci Prostorové rýsování

Testovací katalog obsahuje 53 zdrojových položek ze složky
`stereometrie/`: 44 postupů s více snímky a 9 předloh. Všechny 301
zdrojové GeoGebra soubory odpovídají původnímu katalogu a revizi
`9fd2360cfa7bc553aaa0ae3dd360ad1e5b5ac2f1`. Zpracováno je 11 668
viditelných konečných vektorových prvků (čáry, body, oblouky, kružnice
a krátká označení). 19 nekonečných bodů s homogenní souřadnicí z=0
nelze v rovině vykreslit; nejde o vynechanou konstrukční hranu.

V těchto původních úlohách se zachovává skutečný rovinný průmět i pomocné
výpočty (včetně nepravidelných, troj-, pěti- a šestibokých těles).
Nevytváříme domnělé nové 3D souřadnice z nejednoznačného průmětu.
Postup lze přehrát i procházet po jednotlivých zdrojových krocích,
nové viditelné úsečky/přímky se rýsují pomocí pravítka, rovnoběžky
se přenášejí pomocí dvojice pravítek, kolmice pomocí rysky jen při
skutečně kolmém průmětu a osově orientované referenci. Původní
zdrojový soubor GGB zůstává dostupný pro plnou editaci. U zadání
lze do výkresu samostatně doplnit body a úsečky a vrátit poslední
doplnění. To není náhrada nativního 3D konstrukčního modelu ani
automatická kontrola řešení žáka.

Původních 42 prostorových úloh se nemaže, nemění se jejich identifikátory
ani pořadí. Další úlohy jsou na konci stejné kapitoly a jsou označeny
jako původní stereometrie. Nejsou zkopírovány jako odkazy na starou
stránku: celý zdrojový postup se přehrává uvnitř této aplikace. 873
matematických výrazů je převedeno do MathML pro offline režim (a při
připojení je sazba stejně jako v nativních úlohách přes MathJax).
Datový soubor je zkomprimovaný deterministickým gzipem, přibalený
fflate 0.8.2 pod licencí MIT ho rozbalí beze ztráty dat. Stažené
samostatné HTML obsahuje celou databázi, přehrávač i styly.

Opravy zjevně rozporných zadání podle skutečných zdrojových souřadnic:
3.74 – K není střed AV, je ve zadaném poměru |AK| : |KV| = 1 : 2;
3.68c – v zadaném výkresu jsou M a X středy EH a BC;
3.68d – šest skutečně zakreslených středů K, L, M, X, Y, Z odpovídá
AB, EF, EH, BC, CD, FG. U posledního vzorce 2.73 byla doplněna
jednoznačně chybějící uzavírací složená závorka odmocniny. Jinak
podklady a výsledky zachovávají existující autorský postup.

Obnova dat: stáhni zip z uvedené revize repozitáře. V kořeni repozitáře
spusť `python tools/import-stereometrie.py cesta/k/repo.zip`.
Nainstaluj `latex2mathml` (např. `python -m pip install --target deps
latex2mathml`) a spusť `python tools/stereo-mathml.py`. Pro
komprimaci `npm install --prefix browser-npm fflate@0.8.2`, následně
`python tools/pack-stereometrie.py`. Regresní test
`CHROMIUM=/cesta/k/chromiu node tools/test-stereometrie-archive.cjs`
ověřuje všech 53 položek, 301 kroků, počet vektorů, příslušné zdrojové
GGB, samostatné doplňování bodů/úseček, původní nativní úlohu, mobil
a stažené offline HTML. 
