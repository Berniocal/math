# Math — matematické aplikace Bernio

Tento repozitář je zdrojovým místem matematických aplikací. Úpravy prováděj zde, nikoliv v historických repozitářích. Veřejné odkazy existujících aplikací a jejich nastavení se musí zachovat. Neměň původní adresy samotného editoru, rýsování ani grafů.

| Aplikace | Umístění v Math | Původní veřejná adresa |
|---|---|---|
| Rozcestník matematických aplikací | / | /math/ |
| Matematický editor a generátor rovnic | rovnice/ | /math/rovnice/; staré odkazy s eq z /math/ jsou zachovány |
| Rýsování | geometry/ | /math/geometry/ |
| Grafy | grafy/ | /math/grafy/ |
| Zlomky, procenta, celá a racionální čísla | zlomky/ | /zlomky/ |
| Mocniny a odmocniny | mocniny/ | /mocniny/ |
| Lineární, kvadratické a absolutní funkce | funkce/ | /funkce/, /kvadrfce/, /fceabs/ |
| Stereometrie | stereometrie/ | /stereometrie/ |
| Řezy | rezy/ | /rezy/ |
| Válec | valec/ | /valec/ |
| Výukové matematické aplikace 3A8 | 3A8/ | /3A8/ |
| Výukové matematické aplikace 6A8 | 6A8/ | /6A8/ |
| Číselné soustavy | soustavy/ | /pocitadla/soustavy/ |
| Vektory | vektory/ | /matematika/vektory/ |
| Zvuk a funkce | zvuk-funkce/ | /matematika/zvuk-funkce/ |

Původní repozitáře a jejich historie zůstávají zachované. Než se změní historické vstupní odkazy, musí být nasazené a ověřené odpovídající cíle v Math. Tato migrace nemění žádný klíč localStorage, manifest, scope nebo service worker existujících PWA; kalkulačky Bernio s vlastním nasazením a aplikace z Google Play zůstávají samostatné. U výukových aplikací 6A8 se zachovávají všechny dosavadní klíče pro postup a vzhled na stejném originu bernio.cz.

Soubor `migration/math-sources.json` je evidence přesných zdrojových revizí a SHA-256 importovaných souborů při migraci. Kontrola `python3 tools/verify-math-import.py` ověřuje původní import; při budoucích změnách se mohou jednotlivé aplikace oprávněně od původního snapshotu lišit.

Atlas trojúhelníků z 3A8 byl původně načítán z historického raw URL. Připnutá revize je zde uložena jako `3A8/atlas-trojuhelniku-pinned.html` a načítá se lokálně; jediná změna původního vstupního HTML je tato relativní cesta. Historická revize i původní hash jsou v evidenci.

Rozcestník je na /math/. Starý rozcestník /math/aplikace/ se přesměruje na /math/. Dříve sdílené odkazy editoru s parametrem nebo fragmentem eq se automaticky přesměrují na /math/rovnice/ se zachováním všech parametrů; běžný /math/ bez eq otevře nabídku nástrojů. Starý /math/test-dopocet.html zůstává funkční přesměrováním na testovací generátor v rovnice/.
