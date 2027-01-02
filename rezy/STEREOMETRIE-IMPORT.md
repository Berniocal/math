# Nové řezy ze stereometrie – nativní konstrukce
Pouze nové konstrukce, které v původním katalogu 24 řezů nebyly. Úlohy jsou
nezávisle vytvořeny v nativním 3D konstrukčním jádře `index.html` a `test.html`: nevkládají
obrázky, průměty ani záznamy GeoGebry. Z původních zadání jsou odvozeny
konkrétní poměry a incidence; názvy těles a bodů odpovídají našemu zápisu.

| Zdroj | Nová úloha | Obtížnost |
|---|---|---|
| 2.41a | Pravidelný jehlan, dva body mimo podstavu | Pokročilá |
| 2.43a | Trojboký hranol, pomocná stopa | Pokročilá |
| 2.43b | Hranol s lichoběžníkovou podstavou | Pokročilá |
| 2.43c | Čtyřstěn, řez přes tři hrany | Střední |
| 2.43d | Nepravidelný jehlan, rovina daná přímkou a bodem | Pokročilá |
| 2.72 | Krychle, řez třemi středy hran | Střední |
| 2.73 | Pravidelný jehlan, řez rovnoběžný s hranou | Střední |

Poslední dvě úlohy obsahují pouze konstrukční část, nikoli výpočet obsahu
a obvodu. Nepřidáváme průniky přímek s tělesy a rovinami (2.53a, 2.55a,
2.55b, 2.75) ani jiné kapitoly. Původních 42 řešených úloh zůstává,
celkem 49 a 31 řezů. Tělesa potřebná výhradně v nových úlohách jsou
dostupná v zadání, řešení i upravitelném výkresu a exportu; dosavadní
čtyři ikonky ve výběru těles se nemění.

Každý průsečík se zkonstruuje z již narýsované přímky, průniku se skutečnou
hranou či rovnoběžkou. Výsledný řez je kontrolován nezávislým průnikem
roviny se všemi hranami tělesa. Geometrie, kroky, náčrtek, režim Sam,
přechody a responsivita jsou testovány skriptem
`tools/test-native-stereo.cjs`. Dne 2. 1. 2027 byly po schválení přeneseny pouze tyto řezy do produkce. Ostatní testovací změny zůstávají oddělené.
