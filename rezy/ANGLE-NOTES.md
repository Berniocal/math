# Odchylky přímek a rovin – testovací verze 2. 1. 2027

Rozšířeno z pěti na devět úloh. Stávající identifikátory a ostatní
kapitoly zůstávají zachovány. Nové příklady: přenesení směru mimoběžných
úhlopříček, odchylka šikmé přímky mimo podstavu, odchylka rovin se
společnou stěnovou i tělesovou úhlopříčkou.

- V názvu a zadání je skutečná geometrická úloha, postup obsahuje jen
  zadané útvary a nezbytné konstrukce; nové rovnoběžky animujeme dvěma
  pravítky, známé hrany nepřekreslujeme.
- V prostorovém nákresu jsou průsečnice, pomocné body, pravé úhly
  obloučkem s tečkou a obě ramena hledaného úhlu barevně.
- Pokud je úhel sestrojen, existující záložka „Pravoúhlý pohled rovinou“
  se jmenuje „Skutečná velikost úhlu“ (na telefonu „Úhel“). Ukazuje
  skutečnou rovinu úhlu, nikoli odhad z volného rovnoběžného promítání.
  Potřebný trojúhelník, délky, obě modrá ramena a oblouk jsou z reálných
  3D souřadnic; zlomky jako skutečné zlomky. Původní volba obou pohledů
  a zobrazení tělesa za rovinou fungují dál.
- Výpočet je zobrazen ve dvou krátkých řádcích v MathJaxu, s nativním
  MathML pro offline režim. Inverzní funkce jsou ve tvaru cos⁻¹ a tg⁻¹.
  Výsledek se nevypisuje dvakrát.

`tools/test-native-angles.cjs` ověřuje devět skutečných prostorových
úhlů, číselně také jejich pravoúhlý pohled, pravoúhlé značky, dvojici
pravítek, MathML a desktop/mobil. Všechny ostatní úlohy jsou porovnány
s produkcí včetně schválených sedmi nových řezů. Ostrá verze odchylek
zůstává beze změny do výslovného schválení.
