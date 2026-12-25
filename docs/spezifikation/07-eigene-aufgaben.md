# Sechs eigenständige Spielaufgaben

## Executive Summary

Diese sechs Aufgaben sind neu entworfene, numerisch geprüfte Beispiele. Die ersten beiden eignen sich für einen spielbaren Prototyp. Die weiteren vier prüfen Seilketten, Hydraulik, räumliche Bedienung und Haupttragseile. Für jede Aufgabe gibt es eine Ausgangslage und mindestens eine erfolgreiche Referenzkonstruktion. Die Budgets sind Vorschläge. Der Physiktest allein beantwortet noch nicht, wie leicht Menschen den Lösungsweg entdecken.

[Übersicht](README.md) · [Schwierigkeitskurve](05-leveldesign.md) · [Abnahmeprotokoll](06-abnahme.md)

| Aufgabe | Lernziel | Budgetvorschlag | Geprüfte Kosten | Anteil |
|---|---|---:|---:|---:|
| 1 · Kurze Schlucht | Eigengewicht sehen und triangulieren | 4200 | 2770 | 66 % |
| 2 · Zusatzwagen | Mehr Höhe statt pauschal stärkerer Stäbe | 6800 | 5619 | 83 % |
| 3 · Hochpunkte | Deck von oben abspannen | 5600 | 4376 | 78 % |
| 4 · Tidenfenster | Öffnen, passieren und sicher verriegeln | 6600 | 5068 | 77 % |
| 5 · Begegnung | Eine gemeinsame Mittelebene nutzen | 8000 | 6507 | 81 % |
| 6 · Seilkurve | Geometrie und dynamischen Durchhang abstimmen | 9500 | 8077 | 85 % |

## Gemeinsame Definition für die Entwicklung

- Alle Maße in Metern, Koordinaten als `(X, Y, Z)` mit Dezimalpunkt in den technischen Angaben. L ist die Länge der Lücke. Ein Paar `P(x,y)` meint zwei Punkte bei `(x,y,+5)` und `(x,y,−5)`. Eine Strecke zwischen Paaren ist beidseitig auszuführen. Tragstäbe erhalten die üblichen dünnen Endquerstäbe und X-Diagonalen, Seile und Antriebe nur die beiden Seiten. Bereits vorhandene Kanten werden zusammengeführt. Erst die Fahrbahn bauen.
- Sofern nicht anders angegeben, nur die Paare `P(0,0)` und `P(L,0)` fest verankern. Weitere Festpunkte ausdrücklich in die Ausgangslage aufnehmen. Alle anderen Punkte und alle Verbindungen der Prüflösung bleiben vor dem Spieler verborgen. Die Vorlage im Tutorial bei Bedarf als selbst gestaltete, schrittweise Hilfe anzeigen.
- Wie im [Testfeld](06-abnahme.md) das Gelände auf einem 5-m-Raster bei `0 < X < L` auf −60 m setzen, sonst auf 0. Das ergibt steile Ufer. Für die optische Ausarbeitung eigene Landschaften und sichtbare Auflager ergänzen. Hochpunkte als baulich plausible Pylone oder Felsauflager darstellen. Geänderte Kollisionsflächen erneut prüfen.
- Wind 5 und Strömung 2. Alle Fahrzeuge blicken zum Ziel. Die Liste enthält Start und Ziel als Wegpunkte. Bei Landverkehr ist Y = 0. Straßenversatz erst bei der Erzeugung addieren. Die angegebenen Z-Werte sind die Routenachsen. Keine dekorativen Kollisionskörper. Alle nicht genannten Materialien gesperrt. Freigegebene Materialien ohne angegebenes Limit sind praktisch unbegrenzt.
- Für die Messwerte den Test nach 100 Leerticks starten. Der erste Verkehr erscheint an Tick 150. Die Nummern zählen ab Simulationsbeginn. Die angegebenen Spitzen beziehen sich auf das gesamte Brückennetz. „Bestanden“ meint den Übergang hinter die letzte Phase. Die vorgeschlagenen Budgets und Limits wurden separat gegen die Entwurfskosten und Kanten geprüft.

## 1 · Kurze Schlucht

**Ausgangslage.** L = 30, Wasser −44, Eisen. Ein kräftiger Pkw fährt auf Z = 0 von X = −45 nach 75. Die Aufgabe soll sich im 5-m-Raster ohne erweiterte Funktionen lösen lassen.

**Prüflösung.** Drei je 10 m lange Deckfelder. Je Feld ein oberes Paar über der Mitte, also `P(5,10)`, `P(15,10)` und `P(25,10)`. Jedes davon mit beiden darunterliegenden Feldenden verbinden, die drei oberen Paare untereinander verbinden.

**Ergebnis.** 14 Punkte, 41 bezahlte Kanten, 51 physikalische Verbindungen, drei Flächen. Ziel an Tick 635, kein Riss, Spitze 50,1 %. Nur das Deck kostet 900 und reißt an Tick 23. Ein 5 m hoher Oberbau reißt sogar schon an Tick 14. Bei 15 m Höhe sinkt die Spitze auf 33,2 % und der Preis steigt auf 3215.

**Einführung.** Den ersten Fehlversuch schnell zurücksetzen lassen. Als ersten Hinweis zwei fehlende Verbindungen zu einer einzigen Dreiecksspitze zeigen. Vor der ganzen Lösung erst die Belastungsanzeige anbieten.

**Günstigere Lösung.** Beim selben dreiteiligen Deck nur ein oberes Paar bei `P(15,5)` anlegen und von dort fächerförmig alle vier unteren Paare anbinden. Ergebnis mit automatisch erzeugten Diagonalen und Endquerstab sind 10 Punkte, 23 bezahlte Kanten, 33 physikalische Verbindungen und Kosten von 1859. Trotz derselben geringen Höhe, bei der drei kleine Dreiecke versagen, hält dieser Aufbau bei allen drei Startzeiten mit nur 33,44 % Spitze. Das ist eine gut erreichbare freiwillige Sparaufgabe unter 2000.

## 2 · Zusatzwagen

**Ausgangslage.** L = 60, Wasser −44, Eisen und Stahl. Eine Standardlok mit zwei Wagen zu 250 000 fährt von X = −45 nach 105 auf Z = 0. Die neue Herausforderung ist die Last der nachfolgenden Wagen.

**Prüflösung.** Vier 15-m-Eisenfelder und H = 17,5 m nach der [Fachwerkvorschrift](06-abnahme.md). Der erste obere Punkt liegt bei X = 7,5. Feinraster aktivieren. Auch den gesamten Oberbau aus Eisen bauen.

**Ergebnis.** 18 Punkte, 56 bezahlte Kanten, 69 physikalische Verbindungen, vier Flächen. Ziel an Tick 922, kein Riss, Spitze 85,5 %. Bei H = 15 m reißt eine Verbindung an Tick 641. Die 15 m hohe Stahlvariante mit Eisenfahrbahn hält ebenfalls und kostet 8837. Das vorgegebene Budget lässt sie nicht zu. Einzelne Verstärkungen und andere Geometrien bleiben möglich.

**Variation.** Dieselbe Aufgabe zunächst nur mit der Lok testen lassen. Bei H = 15 m erreicht sie ohne Wagen an Tick 534 das Ziel. Der Vergleich isoliert die Wirkung der zusätzlichen Wagen.

**Gezielte Reparatur.** Bei 15 m Höhe alle unteren Felder und die vier Dreiecke aus Eisen bauen. Die mittlere Verbindung der oberen Spitzen von X = 22,5 bis 37,5 aus Stahl setzen. Nur die beiden seitlichen Stäbe dieser Verbindung und ihre zwei X-Diagonalen bestehen dann aus Stahl. Ergebnis mit 52 Eisen- und vier Stahlkanten, 5604 Kosten, 89,07 % Spitze und Ziel an Tick 925. Der Aufbau hält bei allen drei Startzeiten. Eine zweite Lösung aus reinem Eisen für 5475 und der Vergleich von 48 Varianten stehen in [Kapitel 05](05-leveldesign.md).

## 3 · Hochpunkte

**Ausgangslage.** L = 100, Wasser −11, Eisen und höchstens acht einfache Zugseile. Zusätzliche feste Paare bei `P(0,30)` und `P(100,30)`. Phase 1 ist eine Standardlok mit zwei Wagen zu 250 000 von X = −45 nach 165. Phase 2 beginnt bei X = 145 und endet bei −65 mit einem neuen Zug gleicher Zusammensetzung. Beide Routen liegen auf Z = 0.

**Prüflösung.** Fünf Eisenfelder à 20 m. Die inneren Paare bei X = 20 und 40 mit dem linken Hochpunkt verbinden, die bei 60 und 80 mit dem rechten. Jedes Seilpaar verbraucht zwei Einträge. Keine zusätzlichen Stäbe.

**Ergebnis.** 16 Entwurfspunkte und 18 bezahlte Kanten. Nach der Seilunterteilung 32 Partikel und 50 Verbindungen. Wechsel zur Rückfahrt an Tick 1203, Ziel an Tick 2256, kein Riss, Spitze 39,1 %. Unter Last sinkt der vordere Fahrbahnknoten bei X = 60 m um bis zu 0,235 m. Der Spieler soll selbst herausfinden, wie sich die Last auf beide Hochpunkte verteilen lässt.

## 4 · Tidenfenster

**Ausgangslage.** L = 60, Wasser −6. Feste Paare zusätzlich bei `P(5,−15)` und `P(55,−15)`. Eisen und insgesamt vier Antriebe. Zwei in der Nähe der Ufer verankerte Mechanismen müssen die Wasserstraße in der Mitte freigeben.

| Phase | Aufgabe | Ende im Versuch |
|---:|---|---:|
| 1 | Lkw von (−35, 0, 0) nach (95, 0, 0) | 700 |
| 2 | Öffnen | 1151 |
| 3 | Schiff von (30, −6, 70) nach (30, −6, −70) | 1857 |
| 4 | Schließen | 2309 |
| 5 | Schwerer Pkw von (95, 0, 0) nach (−35, 0, 0) | 2817 |

**Prüflösung.** Vier 15-m-Eisenfelder und an X = 30 beide Deckpunkte als lösbar markieren. Pro Flügel gibt es ein oberes Paar über seinem mittleren Deckpunkt. Links `P(15,10)` mit den unteren Paaren bei X = 0, 15 und 30 verbinden. Rechts `P(45,10)` entsprechend mit X = 30, 45 und 60 verbinden. Keine durchgehende obere Strebe über die Trennstelle. Pro Seite der Brücke zwei drückende Antriebe von den Unterwasserankern zu den Punkten bei X = 15 bzw. 45 auf Fahrbahnhöhe.

```text
  0         15        30        45        60     X in m
            ●                   ●                Y = 10
         ╱  │  ╲             ╱  │  ╲
      ╱     │     ╲       ╱     │     ╲
  ▣═════════●═════════◇═════════●═════════▣      Y = 0
         ╱                         ╲
     ▣                                 ▣         Y = −15
   X = 5                             X = 55
```

Skizze einer Seite, schematisch. Das mittlere Gelenk verbindet im geschlossenen Zustand beide Deckhälften.

**Ergebnis.** 18 Punkte, 38 bezahlte Kanten, 51 Verbindungen, vier Flächen vor dem Trennen. Der Aufbau besteht ohne Riss, Spitze 52,7 %. Ohne Markierung erster Riss an Tick 784 während des Öffnens. Ohne Antriebe bricht die Konstruktion schon an Tick 31.

**Alternative.** Alle vier Antriebe auf Zug umstellen. Die beweglichen Teile tauchen nach unten. Diese Lösung besteht in der Referenz zu denselben Phasenzeiten mit 47,5 % Spitze. Beide Lösungswege funktionieren auch bei 0 und 250 Leerticks. Die offene Durchfahrt darf deshalb über oder unter dem Schiffsweg entstehen.

**Bewegungsprofil.** Kontrollwerte für die vordere linke Spitze, die vor dem Test bei X = 30 und Y = 0 liegt. L ist hier die Sollweite **eines Antriebs**. Alle Werte in Metern, Vorlauf 100 Ticks.

| Tick | Ereignis | Drückend, L | Drückend, X / Y | Ziehend, L | Ziehend, X / Y |
|---:|---|---:|---|---:|---|
| 700 | Lkw am Ziel | 18,03 | 30,00 / −0,08 | 18,03 | 30,00 / −0,08 |
| 925 | Etwa halber Hub | 22,48 | 27,90 / 11,02 | 13,57 | 28,35 / −9,85 |
| 1151 | Schiff eingesetzt | 27,02 | 18,96 / 23,24 | 9,03 | 23,74 / −18,35 |
| 1509 | Schiffsmitte kreuzt Z = 0 | 27,02 | 18,93 / 23,26 | 9,03 | 23,73 / −18,36 |
| 2082 | Rücklauf | 22,53 | 27,69 / 11,52 | 13,53 | 28,17 / −10,31 |
| 2309 | Pkw eingesetzt | 18,03 | 29,99 / −0,09 | 18,03 | 29,99 / −0,08 |

Beim Kreuzen an Tick 1509 erstreckt sich die physikalische Schiffshülle ungefähr von Y = −11,24 bis +2,75. Die hochgeklappten Spitzen liegen rund 22,14 m auseinander. Die abgetauchten Spitzen haben horizontal nur **12,55 m** Abstand. Das 16 m breite Schiff kann dennoch passieren, weil beide Spitzen erheblich tiefer als der Kiel liegen.

Für eine zusätzliche Abschätzung die Stabachsen auf den aktuellen Höhenbereich der Schiffshülle beschränken. Während der Rumpf den Z-Bereich der Brücke überstreicht, liegt der kleinste horizontale Abstand zwischen diesen Achsen und der seitlichen Hüllgrenze bei der abgetauchten Variante bei rund **0,64 m**. Der Wert vernachlässigt Materialstärken und ist kein exakter räumlicher Mindestabstand. Ein neues Spiel mit dicken Kollisionskörpern muss diese enge Variante erneut prüfen. Eine reine Prüfung der Lücke zwischen den Deckspitzen würde die Lösung fälschlich verwerfen.

## 5 · Begegnung

**Ausgangslage.** L = 45, Wasser −12, nur Eisen. An beiden Ufern liegen jeweils drei feste Punkte bei Z = +10, 0 und −10, alle auf Y = 0. Gleichzeitig starten eine Standardlok mit zwei 250 000er Wagen bei X = −45 auf Z = +5 zum Ziel X = 110 und ein schnelles Triebfahrzeug mit zwei 200 000er Wagen bei X = 90 auf Z = −5 zum Ziel X = −65.

**Prüflösung.** Zwei parallele Fachwerke aus je drei 15-m-Feldern und H = 15 m, jeweils auf der eigenen Spurmitte. Die erste Konstruktion über die Ebenen +10 und 0 ziehen. Für die zweite die Ebenen auf 0 und −10 stellen. Bereits vorhandene Kanten und Knoten auf der Mittelebene gemeinsam nutzen. Beide Spuren brauchen eigene Flächen und eigene Raumdiagonalen.

**Ergebnis.** 21 Punkte, 71 bezahlte Kanten, 91 Verbindungen und sechs Flächen. Ziel an Tick 922, Spitze 57,2 %, keine Brüche. Wird auf der zweiten Spur nur das Deck gebaut und die Aussteifung des ersten Fachwerks mitbenutzt, sinken die Kosten auf 4592. Der erste Riss folgt an Tick 29. Diese Gegenprobe erkennt eine fälschlich über die ganze Breite starr gekoppelte Fahrbahn.

## 6 · Seilkurve

**Ausgangslage.** L = 120, Wasser −14. Zusätzlich feste obere Paare `P(0,30)` und `P(120,30)`. Eisen, Haupttragseile und einfache Zugseile. Eine Standardlok ohne Wagen von X = −45 nach 165 auf Z = 0.

**Prüflösung.** Sechs Eisenfelder à 20 m. Auf beiden Seiten je eine quadratische Tragkurve zwischen den oberen Ankern mit Kontrollpunkt bei X = 60, Y = 0. Die Kurve liegt in der Mitte vor dem Test auf Y = 15. Ihre Zwischenpunkte liegen alle 10 m in X. An jeder inneren Feldgrenze einen senkrechten Hänger je Seite zur Kurve setzen. Das sind 24 Hauptseilsegmente, zehn einfache Zugseile und zwölf bezahlte Deckkanten.

**Ergebnis.** 40 Entwurfspunkte, 46 bezahlte Kanten, 50 Partikel, 75 Verbindungen, sechs Flächen. Ziel an Tick 657 ohne Bruch, Spitze 79,3 %. Die vordere Mitte sinkt maximal rund 1,09 m ab. Ohne Lok liegt die Spitze in den ersten 100 Ticks bei nur 8,3 %. Eine Beurteilung anhand des ruhenden Bildes würde die Reserve überschätzen.

**Gegenprobe zur Wertung.** Beide Hochpunkte auf 35 m verschieben, den Kontrollpunkt auf −5 m legen. Der geometrische Tiefpunkt bleibt auf Y = 15. Die Form des Tragseils ändert sich trotzdem. Kosten 8227, erster Riss an Tick 543. Die Lok erreicht in diesem Messlauf den Zielbereich an Tick 784 trotz fünf gezählter Brüche. Bei anderen Startzeiten unterscheiden sich die Folgeschäden. Gerade dieser Grenzfall prüft, ob die Zielbedingung von der Schadensanzeige getrennt ist.

## Wie empfindlich sind die Prüflösungen gegenüber dem Startzeitpunkt?

Die drei Spalten geben jeweils den absoluten Zieltick und die höchste Auslastung an. Der Startbefehl erfolgt vor dem ersten Tick, nach 100 oder nach 250 Ticks. Entsprechend wird das erste Fahrzeug am Ende von Tick 50, 150 oder 300 eingesetzt. Alle 18 Läufe enden ohne Bruch.

| Aufgabe | Sofort | Nach 2 s | Nach 5 s |
|---|---:|---:|---:|
| Kurze Schlucht | 535 · 50,10 % | 635 · 50,10 % | 785 · 50,10 % |
| Zusatzwagen | 822 · 85,54 % | 922 · 85,49 % | 1072 · 85,54 % |
| Hochpunkte | 2156 · 38,70 % | 2256 · 39,14 % | 2406 · 38,93 % |
| Tidenfenster | 2717 · 52,71 % | 2817 · 52,70 % | 2967 · 52,69 % |
| Begegnung | 822 · 57,15 % | 922 · 57,17 % | 1072 · 57,14 % |
| Seilkurve | 557 · 80,44 % | 657 · 79,27 % | 808 · 81,50 % |

Eine weitere Gegenprobe vertauscht die Enden aller Deckkanten bei 2 s Vorlauf. Alle sechs Lösungen bleiben befahrbar und erreichen jeweils denselben Zieltick. Bei der beschädigten Variante der Seilkurve ist der erste Riss weiterhin an Tick 543, die Ankunft verschiebt sich auf Tick 786. Das macht sie als Test für die Robustheit nach einem Bruch nützlich.
