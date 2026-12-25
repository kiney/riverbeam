# Aufgabendesign und Schwierigkeitskurve

## Executive Summary

Die untersuchten 40 Aufgaben wechseln zwischen **größerer Spannweite, weniger hilfreichen Auflagern, höherer Verkehrslast, knapperem Material und räumlich komplexeren Strecken**. Diese Schwierigkeiten steigen selten gleichzeitig. Ein höheres Budget kann eine schwierigere Aufgabe begleiten. Der aussagekräftigste Budgettest für neue Level ist der Abstand zu mehreren nachweislich funktionierenden Eigenkonstruktionen. Die Originaldaten liefern dafür Größenordnungen, aber keine Erfolgsquoten oder optimalen Lösungskosten.

[Übersicht](README.md) · [Prüfphasen](04-verkehr-und-phasen.md) · [Eigene, getestete Aufgaben](07-eigene-aufgaben.md)

## 1. Was die Daten belegen

Die fünf Pakete enthalten 6, 8, 8, 8 und 10 Aufgaben. Die vier Tutorials sind separat. Alle 40 Paketaufgaben beginnen ohne eingebaute Stäbe, insgesamt mit 342 festen Ankerpunkten. Die Gruppe in den Tabellen bezeichnet jeweils die Funktion eines Pakets. Die Zahlen sind aggregierte Befunde. Die neue Kampagne kann andere Gruppengrößen und eine eigene Reihenfolge verwenden.

| Gruppe | n | Budget min / Median / max | Anker min / Median / max | Größte Geländelücke in m, min / Median / max | Median der groben Deckkostenquote |
|---|---:|---|---|---|---:|
| Einstieg | 6 | 5 000 / 15 500 / 25 000 | 4 / 8 / 8 | 40 / 80 / 110 | 15,8 % |
| Ausbau | 8 | 15 000 / 25 000 / 85 000 | 8 / 8 / 12 | 80 / 120 / 300 | 14,1 % |
| Anspruchsvoll | 8 | 8 000 / 40 000 / 200 000 | 8 / 10 / 12 | 110 / 155 / 800 | 12,4 % |
| Räumlich | 8 | 5 500 / 40 000 / 250 000 | 4 / 8 / 14 | 80 / 150 / 670 | 22,5 % |
| Sonderaufgaben | 10 | 25 000 / 45 000 / 220 000 | 2 / 6 / 20 | 85 / 142,5 / 280 | 9,7 % |

**Messmethode.** Für horizontale Landrouten auf Standardhöhe das Gelände entlang der im Level gespeicherten Spurmitte in 5-m-Schritten abtasten. Zusammenhängende Folgen mehr als 1 m unter Standardhöhe als Lücke betrachten. Die Breite ist die Distanz der beidseitig anschließenden Rasterpunkte. Bei mehreren Lücken ist für die Längenspalte die größte einzelne relevant. Für die Quote dagegen alle Längen je verschiedener Spur summieren, Gegenverkehr auf derselben Achse nur einmal zählen und mit dem Preis einer geraden Eisenfahrbahn von 30 pro Meter multiplizieren. Durch das jeweilige Budget teilen und erst dann den Gruppenmedian bilden.

Dies ist ein **Vergleichswert**. Zurückgesetzte Auflager, Inseln, Bögen, schräges Terrain und andere Fahrhöhen beeinflussen die tatsächlich zu überbrückende Länge. Der größte Abstand zwischen Ankern wäre ebenfalls irreführend. Im Sonderpaket gibt es sogar eine Aufgabe mit nur einem Ankerpaar an derselben X-Position. Die Stichprobe enthält keine gespeicherten Spielergebnisse.

### Lage der Auflager und Länge der Zufahrten

Die Höhe eines Punkts wird relativ zur Standardfahrbahn gemessen. „Darunter“, „darüber“ und „unter Wasser“ zählen jeweils Aufgaben mit mindestens einem entsprechenden Festpunkt. Die Gruppen können sich überschneiden. Für die beiden letzten Spalten je Aufgabe unter den horizontalen Landrouten auf Standardhöhe den kürzesten Anlauf bis zum ersten Lückenrand und den kürzesten Auslauf ab dem letzten Rand bestimmen. Die Tabelle gibt die Mediane dieser Minima an.

| Gruppe | Anker darunter | darüber | unter Wasser | Anlauf in m | Auslauf in m |
|---|---:|---:|---:|---:|---:|
| Einstieg | 4 | 0 | 4 | 22,5 | 45 |
| Ausbau | 3 | 1 | 2 | 22,5 | 67,5 |
| Anspruchsvoll | 5 | 0 | 3 | 25 | 65 |
| Räumlich | 4 | 0 | 4 | 25 | 65 |
| Sonderaufgaben | 4 | 4 | 3 | 77,5 | 85 |
| **Anzahl Aufgaben** | **20** | **5** | **16** | | |

Alle sechs Einstiegsaufgaben haben genau vier Anker auf Fahrbahnhöhe. In vier Fällen kommen tief liegende Festpunkte hinzu. Die Sonderaufgaben enthalten dagegen sogar zwei Fälle ganz ohne Festpunkt auf Standardhöhe. Die Startflächen sind in den ersten vier Gruppen meist kürzer als der Weg nach der Lücke. Die Fahrzeuge kommen aus dem Stand, und der letzte Wagen braucht am Ende ausreichend Platz. Die [Anfahrkurven](06-abnahme.md) zeigen, wie stark sich dabei ein Zug von einer einzelnen Lok unterscheidet.

**Entwurf.** Für eine frühe Variante die beiden Einfahrten vollständig verankern. Im nächsten Schritt ein zusätzliches, tiefes Auflagerpaar so platzieren, dass es zwei Innenknoten mit zulässigen Streben erreicht. Das Gelände um den Anschluss muss genügend Platz für den Bau lassen. Erst danach die Aufgabe umkehren und ein Auflager auf Straßenhöhe entfernen. Bei jedem Schritt dieselbe Last und sichtbare Zufahrten beibehalten, damit der Spieler die Wirkung der Auflager erkennt. Unterwasserpunkte im Bauzustand deutlich anzeigen.

### Verfügbare Werkzeuge

Jede Zahl bezeichnet Aufgaben mit positivem Kontingent. Die Varianten einer Familie werden gemeinsam angeboten.

| Gruppe | Eisen | Stahl | Zugseil | Haupttragseil | Schwerstahl | Hydraulik |
|---|---:|---:|---:|---:|---:|---:|
| Einstieg | 6 | 4 | 0 | 0 | 0 | 0 |
| Ausbau | 8 | 4 | 4 | 2 | 3 | 2 |
| Anspruchsvoll | 8 | 4 | 5 | 3 | 5 | 1 |
| Räumlich | 8 | 4 | 4 | 4 | 4 | 2 |
| Sonderaufgaben | 10 | 7 | 5 | 1 | 1 | 3 |
| **Gesamt** | **40** | **23** | **18** | **10** | **13** | **8** |

Eisen bleibt immer verfügbar. Nach der Einführung eines Materials wird es häufig wieder entzogen. Der übliche Schalter ist „gesperrt“ oder „praktisch unbegrenzt“. Nur sieben Aufgaben haben mindestens ein positives Kontingent unter 10 000. Konkrete kleine Vorräte betreffen vor allem Stahl und Antriebe. Eine Begrenzung auf vier Antriebe erlaubt beispielsweise zwei spiegelgleiche Antriebspaare. Sie macht eine Entscheidung über die Lage der Hebel nötig.

### Verkehr und Zeit

| Gruppe | Aufgaben mit Zug | mit Pkw | mit Lkw | mit Schiff | Phasenzahl 1 / 2 / 5 / 7, jeweils Anzahl Aufgaben | Median der größten nominellen Landgruppe in Tausend Masseneinheiten |
|---|---:|---:|---:|---:|---|---:|
| Einstieg | 2 | 4 | 0 | 0 | 4 / 2 / 0 / 0 | 6,5 |
| Ausbau | 6 | 2 | 0 | 2 | 1 / 5 / 2 / 0 | 1010 |
| Anspruchsvoll | 7 | 1 | 0 | 2 | 1 / 6 / 1 / 0 | 907,5 |
| Räumlich | 7 | 1 | 2 | 2 | 5 / 1 / 2 / 0 | 1767,5 |
| Sonderaufgaben | 9 | 3 | 2 | 2 | 3 / 4 / 2 / 1 | 629 |

Die Kategorien überschneiden sich. Die nominelle Gruppenmasse ist je Aufgabe die größte Gesamtmasse gleichzeitig gestarteter Landfahrzeuge einschließlich Wagen und je 5000 pro Kupplung. Wie viel davon zu einem bestimmten Zeitpunkt auf ein einzelnes Feld wirkt, hängt von den Radkontakten und der aktuellen Position ab.

- 14 Aufgaben haben eine einzige Verkehrsphase, 18 haben zwei. Bei sieben Aufgaben verläuft der Test über Verkehr → Öffnen → Verkehr → Schließen → Verkehr. Eine weitere hängt Öffnen → Verkehr an. Es gibt keine automatische Bebenphase in den Paketen.
- Von 40 Aufgaben haben 24 höchstens eine aktive Startgruppe gleichzeitig, 15 bis zu zwei und eine bis zu fünf. Ein Zug mit Wagen ist hier eine Gruppe. Gezählt wurden 93 Startdatensätze und 119 angehängte Wagen, ohne erneute Zählung bei Wiederverwendung desselben Datensatzes.
- Die acht Aufgaben mit Schiff und die acht mit Antrieben sind nicht deckungsgleich. Eine Schiffspassage kann durch feste Durchfahrtshöhe gelöst werden. Ein bewegliches Deck kann auch zwei verschiedene Landwege bedienen.
- 35 Aufgaben haben 10 m Abstand zwischen äußersten Ankerebenen, vier haben 20 m und eine 30 m. Alle fünf breiteren Anordnungen liegen in der räumlichen Gruppe. Dort sinkt die Zahl der Phasen häufig, während mehr Verkehr gleichzeitig fährt.
- In 34 Aufgaben beträgt Wind/Strömung 5/2, in vier 0/0, je einmal 4/2 und 5/0. Hohe Schwierigkeit wird also nicht primär durch immer stärkeres Wetter erzeugt.

## 2. Die Lernkurve neu gestalten

**Referenz.** Alle vier Tutorials speichern neben der Aufgabe eine vollständige Konstruktion. Beim Eintritt kopiert das Spiel die Vorlage separat, lässt im Bauzustand nur Festpunkte zurück und führt anhand von Fortschrittsbedingungen durch den Bau. Dazu gehören die erste Punktauswahl, erreichte Kantenzahlen, die Auswahl eines Seils, ein gesetztes Trenngelenk und der Übergang in die Kurvenformung. Die vorbereiteten Beispiele verbrauchen bei gemessenen Kosten von 4822, 5174, 14 273 und 43 942 rund 69 %, 52 %, 71 % und 88 % ihrer Budgets. Diese Verhältnisse sind keine optimalen Lösungen und nicht direkt auf die Kampagne übertragbar.

**Entwurf.** Eine eigenständige Einführung in vier kurzen Werkstattversuchen. Nach dem ersten Versuch soll der Spieler auch ohne vollständige Anleitung bauen können. Jeder Versuch beginnt mit einer Frage, die in der Simulation sichtbar beantwortet wird.

| Versuch | Handlung | Aha-Moment | Robuste Fortschrittsbedingung |
|---|---|---|---|
| Zwei Gelenke zu viel | Kurze Fahrbahn spannen, leeren Test starten, zurückgehen, Dreiecke ergänzen | Gewicht wirkt schon vor dem Fahrzeug. | Fahrbahn verbunden, Test einmal gestartet, anschließend stabile Verbindung bei leerem Lauf. |
| Last wandert | Ein Deck mit oberen Auflagern an Zugseilen aufhängen, Zug zuerst in Zeitlupe sehen | Lastspitzen bleiben nach der Überfahrt sichtbar. Seile werden bei Druck locker. | Mindestens ein gespannter Hänger, Verkehr erfolgreich, Spitzendarstellung angeboten. |
| Getrennt und wieder vereint | Trennstelle markieren, zwei bewegliche Teile abstützen, Antriebsrichtung wählen | Öffnen und zuverlässiges Schließen sind zwei Aufgaben. | Ein Paar getrennt und wieder verriegelt, abschließender Fahrzeugtest bestanden. |
| Tragkurve | Zwei hohe Punkte mit einer selbst gewählten Kurve verbinden, Hänger setzen | Der Kontrollpunkt verändert Durchhang, Hängerlängen und Preis. | Mehrgliedrige Kurve und ein angeschlossener Hänger vorhanden oder eigenständige erfolgreiche Alternativlösung. |

Schrittweise Hinweise an **Eigenschaften** des Entwurfs binden. Eine andere erfolgreiche Lösung darf die Lektion beenden. Nach zwei ähnlichen Einstürzen erst den Ort des ersten Bruchs zeigen. Dann einen fehlenden Lastpfad erklären, zuletzt eine lokale Ergänzung als Vorschau anbieten. Die Konstruktion bleibt in der Hand des Spielers.

### Schwierigkeit pro Aufgabe einstellen

| Stellgröße | Leichter | Schwieriger | Zu kontrollierende Wechselwirkung |
|---|---|---|---|
| Lücke und Anschlüsse | Kurze Strecke, gleich hohe Einfahrten, gleichmäßig geteilte Felder | Längerer freier Abschnitt, ungleiche Höhen oder nur mittige Auflager | Bei zu großen Abständen scheitert schon das Zeichnen an der Längengrenze. |
| Hilfspunkte | Zusätzliche Auflager unter den Knoten, hohe Punkte für Seile | Seitlich versetzte, weit zurückliegende oder unter Wasser liegende Punkte | Ein fehlender Partner in Z verlangt räumlichen Bau. Früh als solchen ankündigen. |
| Last | Einzelner Pkw, Ziel hinter der Ausfahrt | Lok, mehr Wagen, Gegenrichtung, gleichzeitige Züge | Mehr Anlauf verändert Geschwindigkeit und Anregung. Gleichzeitig gestartete Gruppen müssen sich nicht auf dem Deck treffen. |
| Material | Ein klar passendes Material und großzügige Reserve | Wenige teure Verstärkungen, begrenzte Antriebe, fehlende Standardlösung | Gelernte Strategie gezielt variieren. Genügend Budget für die Fahrbahn und den notwendigen Rückschluss lassen. |
| Durchfahrt | Fester hoher Bogen möglich | Niedriges Deck, breiter Rumpf, nachfolgende Last nach dem Schließen | Ein Schiff kann an Seilen hängen. Durchfahrt über den ganzen Bewegungsablauf prüfen. |
| Wind und Tiefe | Symmetrische 10-m-Spur, automatisch ausgesteift | Gemeinsame Mittelkante, seitlich einseitige Last, Querstrom | Null Wind kann instabile Lösungen verdecken. Eine einzelne Windänderung als Lernexperiment ist aussagekräftig. |
| Phasen | Ein kurzer Lauf | Nutzlast, Umbau, Passage, Rückbau, erneute Nutzlast | Lange Fahrzeiten verlangsamen die Fehlersuche. Zeitraffer und Ereignismarken vor komplexen Aufgaben einführen. |

Für eine neue Kampagne bietet sich ein Wechsel zwischen Einführung, Anwendung, Kombination und einer freien Sparaufgabe an. Nach einem langen Mechanikrätsel eine kurze Aufgabe mit denselben Werkzeugen einstreuen. Die erste Mehrspuraufgabe auf eine einzelne Phase beschränken. Die erste bewegliche Brücke mit gut sichtbaren Auflagern und Platz für zwei unabhängige Flügel ausstatten. Erst danach Stücklimits und lange Spannweiten kombinieren.

## 3. Budget und Spieltests

**Entwurf, Startwerte für das Tuning.** Ein Budget ist erst dann aussagekräftig, wenn mindestens ein Lösungsweg unter echten Lasten nachgewiesen wurde.

1. Kosten `C_deck` für einen zulässigen Weg ermitteln. Die Geländequote von oben ist nur eine grobe Frühwarnung. Prüfen, ob passende Anschlusspunkte und eine gültige Feldteilung überhaupt existieren.
2. Mindestens eine leicht erklärbare Konstruktion und eine sparsamere Variante mit denselben Werkzeugen bauen. `C_ref` ist der Preis des verständlichen, robusten Entwurfs. `C_spar` ist der niedrigste tatsächlich gefundene robuste Preis. Dies ist keine untere Schranke.
3. Budget für neue Lernaufgaben zunächst auf `1,3–1,6 · C_ref` setzen, für Anwendungsaufgaben auf `1,1–1,3 · C_ref`. Für freiwillige Sparziele `1,03–1,12 · C_spar` ausprobieren. Auf handliche Beträge aufrunden. Diese Faktoren sind Vorschläge, keine aus dem Altspiel abgelesenen Erfolgsquoten.
4. Preisänderung und strukturelle Änderung getrennt prüfen. Wenn mehr Geld die Aufgabe nicht löst, fehlen möglicherweise nutzbare Auflager, Material oder Durchfahrtshöhe. Wenn teures Material jede Strategie ersetzt, zuerst dessen Bestand reduzieren.
5. Mindestens drei Teststarts auslösen, sofort sowie nach 2 und 5 s Eigengewicht. Mit normalem und beschleunigtem Takt wiederholen. Erfolg und erster Bruch dürfen bei identischem Starttick nicht von der Bildrate abhängen. Bei wechselndem Startzeitpunkt darf sich der Messwert ändern. Eine Pflichtlösung, die nur in einem versteckten Zeitfenster hält, braucht mehr Reserve.
6. Mit menschlichen Testern die Zeit bis zur ersten gültigen Verbindung, Zahl der Versuche, erste Bruchstelle, Häufigkeit von Budgetabweisungen, Zahl erfolgreicher Bauweisen und tatsächliche Wartezeit messen. Erfolg allein trennt ein Zeichenproblem nicht von einem Statikproblem. Erst mit solchen Daten die Zielgruppen bewerten.

### Gemessene Budgetwirkung bei der 60-m-Aufgabe

Wie viel Freiheit bleibt bei einem bestimmten Budget? Für die [Aufgabe „Zusatzwagen“](07-eigene-aufgaben.md) wurden 48 regulär baubare Fachwerke jeweils aus drei Startzeiten geprüft. Die 144 Durchläufe verwenden Wind 5 und eine Standardlok mit zwei Wagen zu je 250 000. Die folgende Variation lässt sich mit dem [parametrischen Aufbau](06-abnahme.md) wiederholen.

1. Vier Deckfelder à 15 m, alle schrägen Stäbe und ihre Aussteifung aus Eisen. Zuerst die Fahrbahn und anschließend alle vier Dreiecke bauen. So stehen die dünnen Querverbinder an allen Spitzen bereits fest.
2. Beide äußeren Spitzen auf dieselbe Höhe aus 10 / 12,5 / 15 / 17,5 m legen. Beide inneren Spitzen unabhängig davon auf 12,5 / 15 / 17,5 / 20 m legen.
3. Die drei Verbindungen der Spitzen zuletzt ziehen. Entweder alle aus Eisen, nur die mittlere aus Stahl oder alle drei aus Stahl. Jede Stahlverbindung ergibt zwei volle Seitenstäbe und zwei dünne Raumdiagonalen. Die bereits vorhandenen Querverbinder bleiben Eisen. Das ergibt `4 × 4 × 3 = 48` Kombinationen.
4. Für diesen Vergleich zählt eine Konstruktion als zuverlässig, wenn sie bei allen drei Startzeiten ohne Riss besteht. Die letzte Spalte zählt davon nur die Fälle, deren höchste Auslastung in jedem Lauf unter 90 % bleibt. Diese Reserve ist ein gewählter Orientierungswert für das Leveldesign.

| Budget | Bezahlbare Varianten von 48 | Davon zuverlässig | Davon mit mehr als 10 % Reserve |
|---:|---:|---:|---:|
| 5300 | 7 | 0 | 0 |
| 5400 | 12 | 1 | 0 |
| 5500 | 17 | 3 | 1 |
| 5700 | 24 | 9 | 5 |
| 6000 | 34 | 18 | 14 |
| 6200 | 39 | 23 | 18 |
| 6800 | 48 | 32 | 26 |

Der günstigste zuverlässig funktionierende Aufbau dieser Stichprobe kostet 5352. Seine äußeren Spitzen stehen auf 12,5 m, die inneren auf 17,5 m. Er benötigt ausschließlich Eisen und erreicht bis zu 96,37 % Auslastung. Für nur 123 mehr senkt eine äußere Höhe von 15 m die Spitze auf höchstens 84,57 %. Die vollständige Umrüstung des Oberbaus auf Stahl bei 15 m kostet mit Eisenfahrbahn 8837 und liegt außerhalb dieser Variantenreihe.

**Entwurf.** 6800 als reguläres Budget lässt verschiedene Geometrien und gezielte Materialwechsel zu. 5700 eignet sich als freiwilliges Sparziel. 5400 würde schon innerhalb einer naheliegenden Bauweise viel Ausprobieren bei sehr kleiner Reserve erfordern. Die Tabelle zählt Varianten innerhalb einer begrenzten Familie. Sie liefert weder ein globales Kostenminimum noch eine Erfolgswahrscheinlichkeit für Menschen.

### Typische Fehldiagnosen

- **Der Zug ist zu schwer.** Prüfen, ob die Brücke schon bei der ersten Eigengewichtsschwingung bricht. Ein schwereres Fahrzeug ändert diesen Zeitpunkt nicht.
- **Die Fahrbahn sieht vollständig aus.** Prüfen, ob es auf beiden Seiten zueinander passende Deckkanten und wirklich aktive Kontaktflächen gibt. Eine dünne Traverse oder eine optische Straßenmarkierung trägt kein Rad.
- **Gleich große Budgets sollten gleich schwer sein.** Zwei Spuren teilen Bauteile, aber nicht die gesamte Konstruktion. Bei unserem 45-m-Versuch kosten zwei symmetrische Eisenfachwerke mit gemeinsamer Mittelebene 6507 gegenüber 3917 für eine Spur.
- **Die steifere Variante muss günstiger bestehen.** Mehr Material bringt auch Eigengewicht und kann Schwingungen umlenken. Ein anderes Verhältnis von Turmhöhe, Durchhang und Hängerlänge kann einen stärkeren Effekt haben.

## 4. Eigene Aufgaben erstellen

**Referenz.** Der freie Bauzustand bietet einen eigenen Leveleditor. Festpunkte setzt man im Bauzustand der freien Aufgabe mit gedrückter Taste `.` und Linksklick, entfernt sie mit `.` und Rechtsklick. Das Paketspiel schützt sie. Spiegelung und Tiefenlagen gelten auch dabei.

| Arbeitsbereich | Funktionen der Referenz |
|---|---|
| Landschaft, `F1` | `1/2/3` heben, senken, auf Referenzhöhe setzen. `H/I` Höhe und Größe. `G` greift Höhe auf, `R/F` ändern die Ebene, `L` setzt den Wasserspiegel. `B` ändert Budget. Materialbestände, Wind, Strömung und vier Höhenfarbstufen sind separat editierbar. |
| Fahrzeuge, `F2` | `O` wählt ein Objekt aus, Klick setzt es. `X` dreht in 90°-Schritten. Bild auf/ab ändert die Höhe um 0,5 m. `Y` fügt Wegpunkte hinzu, Rücktaste entfernt den letzten. Schienenantriebe erlauben Wagen. `Entf` löscht die Auswahl. |
| Phasen | Ohne selektiertes Objekt `P` für die Anzahl und über `1–8` Verkehr, Öffnen, Schließen oder eine Bebenstufe zuweisen. Bei selektiertem Fahrzeug dessen aktive Phasen einstellen. Dieselbe Gruppe kann mehrfach fahren. |
| Dekoration, `F3` | Typ wählen (`N`), mehrfach platzieren (`P`), mit rechts beenden, `X` dreht um 45°, Bild auf/ab verschiebt um 0,5 m. Die Deko ist kein Tragwerk. |
| Speichern | Details der Aufgabe und Autor angeben, `F9` für Speichern unter. Ebene, Verkehrsweg, Bauentwurf und Profilfortschritt haben verschiedene Aufgaben. |

Beim Heben und Senken skaliert der Referenzpinsel bis zu seinem Radius mit `(1 + cos(π · Abstand/Radius))/2`. Die maximale Auslenkung von der Referenzebene entspricht fünfmal der eingestellten Höhe. Das Setzwerkzeug setzt die Höhe im überstrichenen Rasterquadrat direkt. Ein neues Spiel kann größere oder kleinere Ausschnitte anbieten. Für das Verhalten zählt die Bodenform in der Nähe von Einfahrten, Auflagern und Wasser.

**Entwurf für die Validierung.** Vor dem Freigeben prüfen, ob alle Gruppen eine Richtung und ein erreichbares Ziel haben, mindestens eine Verkehrsphase belegt ist, der letzte Wagen Platz hat, Schiffe schwimmen, beide Fahrbahnseiten erkannt werden und ein vollständiger Test unter Budget bestanden wurde. Bei einer leeren Verkehrsphase warnen. Für Öffnen und Schließen eine Vorschau der erwarteten Abfolge anzeigen. Gelände und Dekoration getrennt halten, damit ein optischer Pfeiler keine unsichtbare zusätzliche Stütze erzeugt.
