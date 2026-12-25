# Abnahme und Kalibrierung

## Executive Summary

Zuerst Preise und Graphgrößen exakt prüfen. Dann einen einzelnen Stab und eine leere Brücke, danach freie Fahrt auf ebenem Boden und zuletzt die Überfahrt. So lässt sich unterscheiden, ob ein zu früher Bruch von der Konstruktion, dem Solver oder vom Radkontakt kommt. Die folgenden Werte stammen aus isolierten Messläufen der untersuchten Spielfunktionen mit selbst definierten Eingaben. Sie sind unabhängig von Modellen, Texturen, Menüs und Kampagnendaten verwendbar.

[Übersicht](README.md) · [Physik](03-physik.md) · [Fahrzeugmodell](04-verkehr-und-phasen.md) · [Zusätzliche Aufgaben](07-eigene-aufgaben.md)

## 1. Kurze Prüfungen für Editor und Netzaufbau

| Versuch | Erwartung |
|---|---|
| Freier Punkt vorhanden, neuer Punkt in 2,5 m Abstand | Vorhandener Punkt wird wiederverwendet. Bei exakt 5 m entsteht ein zweiter. |
| Eisenstab mit 22,5 m Länge | Abgewiesen. Mit den Achsenanteilen 20 und 10 m akzeptiert. |
| A–B gefolgt von B–A | Einmalige Kosten. Ein gewöhnlicher zweiter Stab überschreibt den ersten nicht. |
| Ein Eisenrahmen, vier freie Ecken, 20 × 10 m | 6 Kanten, Preis 442. Mit X aus 4 Kanten, 275. Als Stahlrahmen mit X 885. |
| Eisenrahmen, festes Startpaar und freies Endpaar | 5 Kanten, 405. Endquerstab zwischen Festlagern entfällt. |
| Eisenfahrbahn, 20 × 10 m, freies Endpaar | 4 Punkte, 2 bezahlte Kanten, 6 dynamische Verbindungen, 1 Kontaktfläche, 600 Kosten. Pro Ecke 18 000 plus Knotenbasis. |
| Drei direkt benachbarte Eisenfelder à 15 m | 8 Punkte, 6 bezahlte Kanten, 16 dynamische Verbindungen, 3 Flächen, 1350 Kosten. |
| Ein Feld bei 599 bzw. 600 Budget, 20 m Eisen | Zuerst vollständige Ablehnung, dann Annahme. Der Vorrat muss mindestens zwei Einträge enthalten. |
| Zwei einfache Seile von je 20 m | 2 bezahlte Kanten, 160 Kosten, bei vier verschiedenen Enden 6 Partikel und 4 Zugverbindungen. |
| Zwei gespiegelte Antriebe à 20 m | 800 Kosten, 2 Einträge. Danach bei insgesamt 3 erlaubten Antrieben ein weiteres Paar auch in Gegenrichtung ablehnen. |
| Dreieck mit einem Anker kopieren, X spiegeln, in die Luft setzen | Kein neuer Anker. Überlagert ein Endpunkt ein bestehendes Festlager, wird es benutzt. |
| Simulation bis zum Bruch, `Esc`, Undo, Redo | Der unverformte Entwurf kehrt zurück. Die Historie enthält nur Bauhandlungen. Das identisch wiederhergestellte Modell hat wieder denselben Preis. |

## 2. Kleinstversuche für den Solver

**Axialer Impuls.** Ein Ende fest, das andere frei. Länge und Sollweite 20 m entlang +X. Am freien Ende eine Bewegung von 0,1 m/Tick in positiver X-Richtung vorgeben, sonst null. Ausschließlich Abstandsausgleich und anschließende Bruchprüfung ausführen. Keine Integration davor, keine Schwerkraft, kein Wind, kein anderer Stab. Die Eingangsbewegung ist parallel zur Achse und erzeugt keinen Querwiderstand.

| Material | Ausgehende X-Bewegung | Auslastung |
|---|---:|---:|
| Eisen | 0,040960 | 68,27 % |
| Eisen dünn | 0,040960 | 91,02 % |
| Stahl | 0,016777 | 33,55 % |
| Stahl dünn | 0,016777 | 44,74 % |
| Schwerstahl | 0,016777 | 27,96 % |
| Antrieb | 0,016777 | 20,97 % |

**Weitere analytische Grenzfälle.** Bei 0,15 m/Tick in derselben Versuchsanordnung bleiben beim Eisen rechnerisch 0,06144 m Restfehler. Es bricht. Ein schlaffes Zugseil unter reiner Stauchung bleibt unbelastet. Für die isolierte Bruchprüfung eines Eisenstabs gilt bei 0,059 m noch intakt und bei 0,061 m gerissen. Für einen Gleichheitstest direkt den gespeicherten Schwellenwert verwenden, damit die Subtraktion zweier großer Weltkoordinaten den Test nicht verfälscht.

**Freie Drehung.** Ein einzelnes horizontales 20-m-Eisendeck, ein Endpaar fest auf Y = 320, das andere frei, Terrain bei 250, Wasser bei 260, Wind und Strömung null. Beginn in Ruhe. Gemessene Y-Position des freien vorderen Punkts bei Tick 1, 20, 60, 100, 140 und 200 ist jeweils 319,9961 / 319,1774 / 313,0331 / 303,7580 / 300,1338 / 310,2323 m. Es fällt wie ein um die Ankerkante drehbarer Flügel und schwingt zurück. Kein Bruch bis Tick 200. Wenn der Flügel horizontal bleibt, ist die Verbindung am Anker zu starr.

**Hydraulik.** Ohne Schwerkraft und Strömung, nur ein Stab mit einem freien und einem festen Ende. Die Öffnungsphase direkt aktivieren, also die Anlaufzeit für Phase 1 auslassen. Nach 501 Ticks hat ein 20-m-Antrieb in der ziehenden Variante die Sollweite 10,0111 m, in der drückenden 29,9889 m. Nach weiteren 501 Ticks Rücklauf wieder 20 m. Für die Einrastprüfung getrennte, ruhende Enden ohne weitere Kräfte bei 0,04 m, 0,06 m und 2,01 m Abstand testen. Sofortige Verbindung, Einfanghilfe beziehungsweise Warten sind drei verschiedene Ergebnisse.

## 3. Ebene Teststrecke

Ein Fahrzeug ohne Wagen, horizontaler Boden auf Y = 0, keine Brücke, Wind null, Wasser deutlich unter dem Boden. Aus dem Stand bei X = 0 in Richtung +X mit erstem Wegpunkt am Start und zweitem bei X = 300 m. Die seitlichen Offsets von Straßenfahrzeug und Zielen sind gleich. Zeit null ist hier der **Einsatz des Fahrzeugs**, ohne Vorlauf. Die Zielbedingung ist horizontaler Abstand kleiner 5 m. Die Spalten enthalten den Weg des Körpermittelpunkts in Metern.

| Fahrzeug | 1 s | 2 s | 4 s | 6 s | 8 s | 10 s | Ziel erreicht nach Ticks |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pkw, kräftig | 1,42 | 5,59 | 21,60 | 46,98 | 80,75 | 121,98 | 821 |
| Lkw | 1,20 | 5,00 | 19,86 | 43,20 | 72,72 | 106,89 | 954 |
| Standardlok | 3,35 | 13,14 | 49,89 | 101,37 | 161,08 | 225,43 | 604 |
| Schwere Lok | 3,35 | 13,15 | 49,89 | 101,38 | 161,09 | 225,46 | 604 |
| Schnelles Triebfahrzeug | 3,35 | 13,15 | 50,89 | 111,15 | 192,01 | 291,58 | 504 |

Nach zwei Sekunden liegt die Mitte des kräftigen Pkw rund 1,15 m über dem Boden, die des Lkw bei 1,65 m und die der Standardlok bei 2,188 m. Falls die Beschleunigung kaum von der Motorleistung abhängt, zuerst die Haftgrenze und den Schlupf prüfen. Die beiden Loktypen mit A = 60 und A = 100 legen trotz unterschiedlicher Antriebe zu Beginn praktisch dieselbe Strecke zurück.

**Zug auf derselben ebenen Strecke.** Standardlok, pro Wagen 250 000 und eine eigene Kupplung. Der letzte Wagen hat die zusätzliche Raddämpfung. Wie oben zählt der Weg der Lok seit dem Einsatz.

| Wagen | 1 s | 2 s | 4 s | 6 s | 8 s | 10 s | Ziel erreicht nach Ticks |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 2,55 | 8,41 | 27,24 | 51,24 | 77,47 | 104,78 | 1176 |
| 2 | 2,51 | 6,86 | 22,44 | 43,14 | 66,35 | 90,78 | 1292 |
| 3 | 2,51 | 6,30 | 19,71 | 37,71 | 58,55 | 80,89 | 1397 |
| 4 | 2,51 | 6,23 | 17,60 | 33,24 | 52,30 | 72,99 | 1487 |
| 6 | 2,51 | 6,23 | 14,13 | 28,22 | 43,14 | 61,10 | 1652 |

## 4. Ein parametrischer Aufbau für Lasttests

**Versuchsfeld.** Die folgenden Aufbauten sind neu konstruiert. Lokale X-Achse von 0 bis `15n` m, Y = 0 auf der Fahrbahn, Z = ±5 m. Flache Zufahrten außerhalb der Lücke. Alle 5 m eine Terrainprobe, innerhalb des offenen Intervalls `0 < X < 15n` bei Y = −60 m, an beiden Rändern und außerhalb Y = 0. Wasser bei −44 m, Wind 5 und Strömung 2. Die Referenzmessungen verwenden einen um (1200, 320, 1280) m verschobenen Ursprung. Lokale Koordinaten und höhere Genauigkeit dürfen kleine Unterschiede ergeben.

```text
Seitenansicht für n = 3

       T0────────T1────────T2         Y = H
      ╱  ╲      ╱  ╲      ╱  ╲
     ╱    ╲    ╱    ╲    ╱    ╲
    ╱      ╲  ╱      ╲  ╱      ╲
   A════════B═════════C═════════D      Y = 0
   0       15        30        45      X in m
```

1. Je Ebene untere Knoten `Bᵢ = (15i, 0, ±5)` für i = 0 … n anlegen. Nur die beiden äußeren Paare sind fest. Die n Felder der Fahrbahn sind aus Eisen.
2. Für H > 0 je Feld einen oberen Knoten `Tᵢ = (15i + 7,5, H, ±5)` pro Seite anlegen. Im Spiel braucht das Feinraster diese Zwischenpositionen. Für jedes Feld `Bᵢ–Tᵢ` und `Tᵢ–Bᵢ₊₁` setzen. Ab dem zweiten Feld zusätzlich `Tᵢ₋₁–Tᵢ`.
3. Jeden dieser Striche auf beiden Seiten mit dünnem X derselben Metallfamilie ausführen. Je oberem Paar genau ein dünner Endquerstab. Die unteren Querverbinder liefert das Deck. Keine zusätzliche feste Einspannung. H = 0 bedeutet ausschließlich Deck, keine oberen Punkte.
4. Das Ergebnis mit Oberbau hat `4n + 2` Knoten, `15n − 4` bezahlte Kanten, `18n − 3` dynamische Verbindungen und n Flächen. Ohne Oberbau sind es `2n + 2` Knoten, `2n` bezahlte Kanten und `5n + 1` dynamische Verbindungen.
5. Leere Brücke 100 Ticks laufen lassen. Vor Tick 101 den Test starten. Einsatz am Ende von Tick 150. Eine Verkehrsphase von X = −45 bis `15n + 45`, gespeicherte Spurmitte Z = 0, Y = 0. Ein einzelner kräftiger Pkw, eine Standardlok allein oder dieselbe Lok mit zwei Wagen zu je 250 000. Die zwei Kupplungen sind zusätzlich einzurechnen. Keine sonstigen Eingriffe.

**Auswertung.** Alle folgenden Ticks zählen ab Beginn der Eigengewichtssimulation. „Spitze“ ist das größte s im gesamten Brückennetz einschließlich interner Deckverbindungen bis einschließlich Testende, bei einem Bruch nur bis zum Tick davor. Die Fahrzeugkörper und Kupplungen zählen nicht. „Senkung“ ist die größte Abwärtsverschiebung am vorderen unteren Knoten mit Index `ceil(n/2)`, bei drei Feldern also X = 30 m. Ein Riss ist eine Messmarke, kein Synonym für den endgültigen Teststatus.

| Länge | H | Oberbau | Verkehr | Preis | Spitze | Senkung in m | Ereignis und Tick |
|---:|---:|---|---|---:|---:|---:|---|
| 45 | 0 | keiner | beliebig | 1350 | 96,52 % | 1,234 | Riss 26 |
| 45 | 10 | Eisen | Pkw | 3503 | 70,72 % | 0,126 | Ziel 668 |
| 45 | 10 | Eisen | Lok | 3503 | 87,84 % | 0,161 | Ziel 508 |
| 45 | 10 | Eisen | Zug | 3503 | 99,98 % | 0,167 | Riss 562 |
| 45 | 12,5 | Eisen | Zug | 3703 | 82,33 % | 0,143 | Ziel 855 |
| 45 | 15 | Eisen | Zug | 3917 | 65,20 % | 0,109 | Ziel 854 |
| 45 | 15 | Stahl | Zug | 6485 | 35,67 % | 0,058 | Ziel 853 |
| 60 | 10 | Eisen | beliebig | 4766 | 98,29 % | 0,249 | Riss 13 |
| 60 | 15 | Eisen | Pkw | 5318 | 88,09 % | 0,195 | Ziel 700 |
| 60 | 15 | Eisen | Zug | 5318 | 99,60 % | 0,230 | Riss 641 |
| 60 | 17,5 | Eisen | Zug | 5619 | 85,49 % | 0,190 | Ziel 922 |
| 60 | 15 | Stahl | Zug | 8837 | 57,46 % | 0,119 | Ziel 923 |
| 75 | 15 | Eisen | beliebig | 6719 | 93,84 % | 0,243 | Riss 13 |
| 75 | 15 | Stahl | Zug | 11189 | 81,22 % | 0,208 | Ziel 993 |
| 90 | 15 | Stahl | beliebig | 13541 | 94,71 % | 0,281 | Riss 14 |

**Wind-Gegenprobe.** 45 m, H = 15, Oberbau Stahl, Eisenfahrbahn, Zug mit zwei Wagen. Nur das diagonale X abschalten, obere Endquerstäbe belassen. Kosten 4187. Bei Wind 0 erreicht die Gruppe das Ziel an Tick 861, bei Wind 5 entsteht der erste Riss an Tick 252. Mit eingeschaltetem X besteht die Brücke auch bei Wind 5. Das ist ein guter Test dafür, ob tatsächlich räumlich simuliert wird.

### Ort und Ursache des ersten Risses

Für drei Fälle zusätzlich die unmittelbar vor dem Bruch am stärksten beanspruchte Verbindung und die im Bruchtick entfernten Verbindungen prüfen. Die folgenden X-Bereiche bezeichnen ihre Lage im unverformten Entwurf. Die beiden Seiten eines Paars versagen in diesen Läufen im selben Tick.

| Aufbau | Erstes betroffenes Paar | Zuletzt gemessene Belastungsart | Lage der Fahrzeugmitten in X beim Bruch |
|---|---|---|---|
| 45 m, nur Deck | Mittlere Decklängskanten von 15 bis 30 m | Zug, Tick 25 | Bruch an Tick 26 vor dem Einsatz |
| 45 m, Eisen, H = 10, Zug | Obere Längsstäbe von 7,5 bis 22,5 m | Druck, Tick 561 | Tick 562 bei 20,03 / 7,24 / −5,40 m |
| 60 m, Eisen, H = 15, Zug | Mittlere obere Längsstäbe von 22,5 bis 37,5 m | Druck, Tick 640 | Tick 641 bei 35,43 / 22,68 / 10,18 m |

Beim höheren 60-m-Fachwerk mit H = 17,5 m erreicht derselbe obere Abschnitt an Tick 641 die größte Auslastung, jetzt nur noch 85,49 %. Die Anzeige soll die Verstärkung genau dort nachvollziehbar machen. Beim 30-m-Einstieg aus [Kapitel 07](07-eigene-aufgaben.md) liegt die höchste Auslastung der erfolgreichen Lösung bereits an Tick 9 im oberen Gurt. Wer nur ab Verkehrsbeginn misst, übersieht sie.

### Maschinenlesbare Kurzform

Im folgenden selbst definierten Testformat bezeichnet `panels` die Anzahl der 15-m-Felder. `top` benennt das Material der Tragkonstruktion, das Deck ist durchgehend Eisen. `wagons` zählt die 250 000er Wagen einer Standardlok. `event` spezifiziert die zu beobachtende Marke. Die Daten sind ein Prüfdatensatz für die obige Konstruktionsvorschrift.

```json
{
  "stepSeconds": 0.02,
  "startAfterTicks": 100,
  "panelLength": 15,
  "laneWidth": 10,
  "approach": 45,
  "wind": 5,
  "current": 2,
  "cases": [
    {"panels":3, "height":0, "top":null, "wagons":0, "cost":1350, "event":"break", "tick":26},
    {"panels":3, "height":10, "top":"iron", "wagons":0, "cost":3503, "event":"pass", "tick":508},
    {"panels":3, "height":10, "top":"iron", "wagons":2, "cost":3503, "event":"break", "tick":562},
    {"panels":3, "height":12.5, "top":"iron", "wagons":2, "cost":3703, "event":"pass", "tick":855},
    {"panels":4, "height":15, "top":"iron", "wagons":2, "cost":5318, "event":"break", "tick":641},
    {"panels":4, "height":17.5, "top":"iron", "wagons":2, "cost":5619, "event":"pass", "tick":922},
    {"panels":4, "height":15, "top":"steel", "wagons":2, "cost":8837, "event":"pass", "tick":923}
  ]
}
```

## 5. Was beim Nachbau als Treffer zählt

**Gegenprobe dieser Analyse.** Ein separat formulierter Rechenversuch mit lokalen Koordinaten und doppelter Genauigkeit traf bei 24 Aufbauten unter Eigengewicht den ersten Riss oder den rissfreien Ablauf der ersten 100 Ticks. Die maximale Differenz beim Spitzenwert bis dahin lag unter 0,04 Prozentpunkten. Auf flacher Strecke stimmte der Zieltick für kräftigen Pkw, Lkw und Standardlok überein. Für acht gekoppelte Läufe mit jeweils Pkw oder Lok ohne Wagen über 45 und 60 m gab es sieben identische Zielticks und einmal einen Tick Differenz. Die Abweichung der gemessenen Senkung blieb unter 0,1 mm. Die Gegenprobe deckt weder die gesamte Kollisionsphysik noch die vollständige Kampagne ab.

**Erweiterung auf gekuppelte Züge.** Für die beiden 45-m-Eisenvarianten mit H = 10 und 12,5 m, die 45-m-Eisenvariante mit H = 15 m, beide 60-m-Eisenvarianten mit H = 15 und 17,5 m sowie die 60- und 75-m-Stahlvarianten mit H = 15 m wurde der Test mit zwei Wagen separat nachgerechnet. In den zwei Schadensfällen trat der erste Riss genau im selben Tick auf wie in der Referenz. Auch die fünf erfolgreichen Ankünfte lagen jeweils im selben Tick. Die Auslastungsmaxima wichen um höchstens 0,07 Prozentpunkte ab.

**Entwurf für die Abnahme.** Folgende Toleranzen dienen der Entwicklung eines neuen Spiels, sie sind keine Garantien des Referenzprogramms.

- Preise, Anzahl der Knoten, Querverbindungen, Phasenfolge und Kontingente exakt prüfen. Bei Grenzfällen mit Gleitkommasummen zuerst die Reihenfolge der Summierung überprüfen.
- Unter Eigengewicht erster Riss innerhalb ±1 Tick, Auslastung innerhalb ±2 Prozentpunkten. Bei rissfreien Überfahrten Zielzeit innerhalb ±5 %, maximale Senkung innerhalb ±10 % oder 1 cm, je nachdem, was größer ist.
- Bei Lastversagen zuerst die Ursache treffen. Ein Zug darf an einem geschwächten Feld scheitern, soll aber nicht schon an einer künstlichen Kante der Zufahrt hängen. Die Positionen einzelner Trümmer dürfen nach dem ersten Riss abweichen.
- Gleicher Entwurf, Starttick und Zufallsstartwert müssen im neuen Spiel bei 30, 60 und 144 Bildern/s, mit und ohne Darstellung, dieselben Ereignisse an denselben Simulationsticks liefern. Pause darf keine Physikzeit verbrauchen. Zum Vergleich nur auf dieselbe **Simulationszeit** vorspulen.
- Wiederholte erfolgreiche Tests müssen das Budget, die Verfügbarkeit von Material und den Entwurf unverändert lassen. Beim Speichern und Laden bleiben Endpunktbeziehungen, Trennstellen und getrennte Fortschrittsdaten erhalten.
