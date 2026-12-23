# Matematický editor a generátor rovnic

Řešené úlohy v horní nabídce obsahují 31 parametrických typů rovnic ve čtyřech kapitolách. Každý typ má pevnou výchozí ukázku, nový příklad s náhodným výsledkem nebo variantu s požadovanými kořeny. Postup je rozepisován po ekvivalentních úpravách a řešení se ověřuje nezávisle na tom, jak byly sestaveny koeficienty. Žák může výsledky a postup skrýt, rovnici vložit do stávajícího editoru a pokračovat běžným způsobem. Vlastní generátor pod editorem zůstává beze změny.

- Jedna rovnice: celé i přiměřeně malé racionální kořeny; typy zachovávají zvláštní podmínky (např. nenulový kořen neúplné kvadratické rovnice). U soustav jsou výsledky celá čísla, aby výsledný školní příklad zůstal přehledný. U smíšených soustav se všechna řešení nastavují v knihovně; obecný generátor editoru nadále přijímá jednu dvojici.
- Přímé kapitoly: `/math/rovnice/?ulohy=linear`, `quadratic`, `linearSystems`, `mixedSystems`.
- Testy `node --test rovnice/exercise-library.test.cjs` řeší výslednou rovnici nezávisle od sestavení: numerická kontrola stupně a všech kořenů, eliminace u soustav, kontrola každého přepisu dosazením. Ukázky jsou vlastní parametrické šablony, nikoliv přepis učebnic.

## Školní metodické zdroje pro stupňování obtížnosti

- Umíme matematiku: [Rovnice](https://www.umimematiku.cz/book/cviceni-rovnice) a [Elementární algebra](https://www.umimematiku.cz/book/rovnice_funkce_vyrazy) – jednoduché úpravy, závorky, zlomky, sčítací a dosazovací metoda.
- Realisticky.cz: [Lineární rovnice II](https://www.realisticky.cz/ucebnice/01%20Matematika%20S%C5%A0/02%20Funkce%20a%20rovnice/02%20Line%C3%A1rn%C3%AD%20rovnice%20a%20nerovnice/04%20Line%C3%A1rn%C3%AD%20rovnice%20II.pdf), [Neúplné kvadratické rovnice](https://www.realisticky.cz/ucebnice/01%20Matematika%20S%C5%A0/02%20Funkce%20a%20rovnice/05%20Kvadratick%C3%A1%20funkce%2C%20kvadratick%C3%A9%20rovnice%20a%20nerovnice/07%20Ne%C3%BApln%C3%A9%20kvadratick%C3%A9%20rovnice.pdf) a [Vztahy mezi kořeny a koeficienty kvadratické rovnice](https://www.realisticky.cz/ucebnice/01%20Matematika%20S%C5%A0/02%20Funkce%20a%20rovnice/05%20Kvadratick%C3%A1%20funkce%2C%20kvadratick%C3%A9%20rovnice%20a%20nerovnice/09%20Vztahy%20mezi%20ko%C5%99eny%20a%20koeficienty%20kvadratick%C3%A9%20rovnice.pdf).
