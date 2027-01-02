# Ochrana uložených výkresů mezi testem a ostrou verzí

Obě verze sdílejí klíč `bernio-vpp-saved-drawings-v1`, ale mohou znát
odlišné identifikátory úloh. Dříve se seznam pro zobrazení filtroval podle
katalogu a stejný vyfiltrovaný seznam se po uložení, přejmenování nebo
smazání zapisoval zpět. Tím mohla zmizet práce z druhé verze.

Oprava nemění klíč, formát uložených dat, validaci pro otevření, katalog,
řešení, renderer ani žádné uživatelské výkresy. Seznam pro zobrazení
zůstává filtrovaný; každý zápis pracuje s úplným aktuálním raw seznamem.
Přepis stejného názvu je možný jen pro záznam viditelný v dané verzi.
Přejmenování, smazání i přepis se týkají konkrétního ID. Neznámé nebo
nepodporované záznamy se zachovají beze změny. Při neplatném celém
úložišti žádný zápis neproběhne. Při změně či zániku cílového záznamu
v jiné záložce se operace bezpečně odmítne.

Zápis po potvrzovacím dialogu proběhne v další události a používá
společný Web Lock, je-li v prohlížeči dostupný, aby si obě verze při
současných zápisech navzájem nepřepisovaly změny. Starší prohlížeče bez
Web Locks používají stejnou práci s úplným aktuálním seznamem, ale
bez mezizáložkového zámku.

`tools/test-saved-storage.cjs --repro` reprodukuje původní problém z
commitu 8bf1a88 na lokální kopii. Běžný běh kontroluje opravu v čistém
syntetickém Chromium profilu: čtyři skutečně vytvořené testové úlohy,
opačný směr simulovaný pouze lokálním budoucím katalogem, dva shodné
názvy, nový neznámý formát, mutace podle ID, změnu při otevřeném promptu,
dva souběžné zápisy, JSON import/export, sdílený odkaz i mobilní režim
bez Web Locks. Nikdy nepřistupuje k osobnímu profilu nebo uloženým
výkresům uživatele.

Stejný regresní test lze spustit přímo z ověřených bajtů stažených z
veřejně nasazených stránek nastavením `NATIVE_SAVED_PUBLISHED_DIR`
na adresář s odpovídajícími soubory `index.html` a `test.html`.
