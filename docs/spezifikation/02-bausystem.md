# Vom Mauszeiger zum räumlichen Tragwerk

## Executive Summary

Entwurf, Kosten und Physik brauchen unterschiedliche Darstellungen. Ein Stahlstrich kann sechs abrechenbare Stäbe ergeben. Ein Deck besteht im Entwurf aus zwei teureren Seitenkanten und erzeugt beim Test zusätzliche Verbindungen. Ein einfaches Seil wird erst im Test unterteilt. Wer für alle drei Fälle einfach die sichtbaren Linien zählt, verändert gleichzeitig Budget, Schwierigkeit und Tragfähigkeit.

[Übersicht](README.md) · [Bedienung](01-bedienung.md) · [Solver](03-physik.md) · [Messfälle](06-abnahme.md)

## 1. Positionen und Anschlussregeln

**Referenz.** Entfernungen in Metern. X entlang der Brücke, Y nach oben, Z in die Tiefe mit positivem Vorzeichen zur Startkamera. Der gemeinsame Bezugspunkt liegt im Bestand bei (1280, 320, 1280). In den folgenden Regeln ist dieser Ursprung abgezogen. Nullhöhe bedeutet die Standardfahrbahn. Die Konstruktion bleibt dreidimensional, auch wenn der erste Blick wie ein Seitenriss wirkt.

1. Kamerastrahl mit der aktiven Z-Ebene schneiden. X und Y mit `s · floor(x/s + 0,5)` runden. Standard `s = 5`, fein `s = 2,5`. Z bleibt im 5-m-Raster. Ein Strich hat die euklidische Länge seiner tatsächlichen Endpunkte in 3D.
2. Beim Erzeugen vorhandene Punkte der Reihe nach prüfen. Erster Punkt mit Abstand **kleiner als 5 m** gewinnt. Bei genau 5 m darf ein neuer Punkt entstehen. Für zwei innere Hauptseilpunkte untereinander gilt die engere Grenze 1,25 m. Die normale Suche beim Anklicken verwendet wieder 5 m.
3. Der Bau eines neuen freien Punkts scheitert, wenn Terrain darüber liegt. Die Referenz prüft vier vertikale Strecken aus 200 m Höhe bis zum Ziel, seitlich um ±0,1 m in X oder Z versetzt. Vorhandene Punkte haben Vorrang. Frei gesetzte Levelanker sind davon ausgenommen. Wasser allein hindert den Bau nicht.
4. Eine gewöhnliche Verbindung braucht gültige Endpunkte und mindestens ein bewegliches Ende. Die direkte Verbindung zweier Festpunkte wird abgewiesen. Eine normale neue Kante ersetzt keine bestehende zwischen demselben Paar, auch in umgekehrter Richtung. Für einen Materialwechsel deshalb typischerweise erst löschen. Ein Kreuzungspunkt ohne gemeinsamen Knoten überträgt keine Last.
5. Die Längengrenze ist **exklusiv**. Ein 15×15-m-Dreiecksbein von 21,213 m passt für Eisen, ein 20×10-m-Bein von 22,361 m ebenfalls. Ein 20×15-m-Bein mit 25 m scheitert. Auch für die automatisch erzeugten Diagonalen gilt eine eigene Längenprüfung.

**Entwurf.** Knoten mit stabilen IDs, explizite Verbindungspaare und nachvollziehbare Vorschau verwenden. Selbstkanten, leere Restpunkte und verschwindend kurze Verbindungen unterbinden. Bei mehreren Fangzielen die Wahl sichtbar machen. Den kleineren 2,5-m-Schritt nicht unbemerkt zum neuen Fangradius machen. Bei einer Verschiebung um 2,5 m entlang X rastet der Cursor wieder am Start ein. Eine Halbzellenposition 7,5 m entfernt bleibt nutzbar.

## 2. Materialdaten für den Entwurf

**Referenz, aus den Tabellen der Anwendung und Messläufen.** Preise sind Geldeinheiten pro Meter einer einzelnen Kante. μ ist der numerische Massenfaktor pro Meter im Solver. Die Tabelle gibt gerundete Werte wieder. Die typischen Stäbe bestehen jeweils aus einer einzigen axialen Verbindung.

| Familie | Preis/m | μ | Längenlimit in m | Preis für 20 m | Einsatz |
|---|---:|---:|---:|---:|---|
| Eisen | 5 | 600 | 22,5 | 100 | Günstiger Standard, auch als Deck |
| Eisen dünn | 3,75 | 450 | 25 | 75 | Querstreben, leichte Verbände |
| Stahl | 10 | 640 | 22,5 | 200 | Häufiger korrigiert, auch als Deck |
| Stahl dünn | 7,5 | 480 | 25 | 150 | Zwischenlösung für räumliche Verstärkung |
| Zugseil | 4 | 392,6991 | 1600 | 80 | Hänger, Abspannung, segmentiert |
| Haupttragseil | 15 | 6283,1855 | 1600 je geprüfter Kante | 300 | Vorgeformter, schwerer Seilzug |
| Schwerstahl | 20 | 1960 | 45 | 400 | Lange Druck- und Zugstäbe |
| Schwerstahl dünn | 15 | 1470 | 50 | 300 | Räumliche Verbände mit großer Reichweite |
| Hydraulik, beide Richtungen | 20 | 640 | 22,5 | 400 | Veränderliche Sollweite, gemeinsames Kontingent |

Bei dünnen Stäben gilt eine Besonderheit. Die erste Zielprüfung im Editor benutzt vor der Umstellung auf die dünne Variante noch das Limit der Grundfamilie. Die höheren Grenzen 25 und 50 m sind vor allem bei automatisch erzeugten Querverbindungen relevant. Das Handbuch bezeichnet Gewichte als Werte für einen ganzen 20-m-Abschnitt. In der untersuchten Linux-Version wird der tabellierte Zahlenwert **mit der Länge in Metern multipliziert**. Für die Spielbalance zählt dieses Verhältnis zu den Fahrzeugmassen. Die Werte taugen nicht als technische Daten realer Profile.

## 3. Was ein Strich anlegt

Die folgenden Skizzen zeigen einen einzelnen Rahmen in seiner eigenen Ebene. A und B sind die angeklickten Punkte. A′ und B′ liegen jeweils bei gleicher X/Y-Position auf der zweiten Ebene.

```text
 Hauptkanten          mit Endquerstäben       mit diagonaler Aussteifung
 A ───────── B        A ───────── B           A ───────── B
                      │           │           │ ╲       ╱ │
                      │           │           │     ╳     │
                      │           │           │ ╱       ╲ │
 A′───────── B′       A′───────── B′          A′───────── B′
```

**Metall.** A–B ist die Primärkante. Bei aktiver Spiegelung folgen A′–B′ sowie die dünnen A–A′ und B–B′ derselben Familie. Nur bei eingeschaltetem X kommen A–B′ und A′–B hinzu. Doppelte Kanten, zwei feste Enden, bereits vom Deck belegte Bereiche und zu große Längen reduzieren die Zahl. Im Dünnmodus sind auch beide Längskanten dünn. Die Referenz prüft Teilkanten separat. Der Schalter für die Diagonalen beseitigt also nicht alle Querverbindungen.

**Seil und Antrieb.** Normale Spiegelung legt zwei parallel geführte Elemente an. Für diese Familien gibt es keine dünnen Querstäbe. Ein Seil oder Antrieb verbindet die beiden Seiten daher nicht automatisch. Die Unterteilung im Solver ändert weder Preis noch Vorrat. Bei ausgeschalteter Spiegelung bleibt bei einem normalen Strich nur A–B.

**Deck.** In der einfachen Bedienung machen Eisen und Stahl automatisch ein Deck, wenn beide Enden im offenen Intervall von −1 bis +1 m um die Standardhöhe liegen. Auf dem Raster bedeutet das Y = 0. Im erweiterten Modus entscheidet der Deckschalter. So sind Steigungen, Bögen und weitere Fahrbahnhöhen möglich. Schwerstahl allein ist kein Fahrbahnbelag.

- Die zweite Kante eines regulären Decks liegt 10 m in negativer Z-Richtung. Im erweiterten Modus muss der zweite Startanschluss dazu passen. Für einen neuen Entwurf die Breite explizit auf 10 m setzen und die beiden Ebenen korrekt anzeigen.
- Es müssen vier verschiedene Punkte vorhanden sein. Mindestens einer ist beweglich. Innere Kurvenpunkte des Hauptseils sind als Deckecken ausgeschlossen. Beide Längskanten müssen unter 22,5 m, beide Raumdiagonalen unter 25 m bleiben.
- Die Deckaktion entfernt schon vorhandene Entwurfskanten innerhalb dieser vier Ecken und speichert zwei markierte Längskanten. Ein nachträglicher Stab wird abgewiesen, wenn er an **beiden** Enden mit vorhandenen Deckkanten überlappt. Dabei gelten in der XY-Projektion praktisch senkrecht zur Zeichenebene verlaufende Stäbe oder Richtungen mit absolutem normierten Skalarprodukt über 0,9 zur jeweiligen Deckkante als überlappend.
- Die Simulation sucht ein gleichartiges, gleich gelegenes Pendant 10 m weiter hinten. Die Endpunktreihenfolge darf vertauscht sein. Erst ein solches Paar ergibt eine Kontaktfläche. Eine einzelne markierte Kante ist keine befahrbare Straße.
- **Entwurf.** Eine Fläche mit vier Verweisen als eigenes Bauteil speichern. Eine gemeinsame Kante zweier Spuren darf beim Entfernen einer Spur die andere nicht zerstören. Keine unvollständig gepaarten Decks stillschweigend zulassen.

## 4. Zwei Arten von Seilen

**Einfaches Zugseil.** Start und Ziel wählen. Das Entwurfssegment ist gerade. Es entsteht keine frei wählbare Durchhanglänge. Unter Eigengewicht entwickelt die im Test erzeugte Kette ihren Durchhang selbst. Ihre inneren Massen sind keine Anschlusspunkte im Editor.

**Haupttragseil.** Einen vorhandenen Anfang wählen, den zweiten Endpunkt festlegen und mit einem dritten Klick die Krümmung bestimmen. Vorschau während der Formwahl. Die Kurve ist eine quadratische Bézierkurve mit Enden P und Q und dem angezeigten Kontrollpunkt C. Die Kontrollposition wird meist nicht von der Kurve selbst durchlaufen.

```text
B(t) = (1−t)² P + 2(1−t)t C + t² Q      0 ≤ t ≤ 1
```

Enden nach X sortieren und C.x auf deren Intervall begrenzen. Für die inneren Knoten bei `roundTo10(P.x) + 10` beginnen, in 10-m-Schritten bis einschließlich `Q.x − 10` gehen. Jeweils `B(t).x = x` lösen und Y sowie Z einsetzen. Nur eine Lösung im Intervall verwenden. Den Endpunkt Q hinzufügen. Die Referenz legt die Kurve aus einzelnen Zugverbindungen an. An diesen Zwischenpunkten können Hänger anschließen. Beim Löschen eines Seilsegments werden betroffene Kurvenpunkte zur Bereinigung markiert.

**Entwurf.** Bei linearer X-Parametrisierung direkt interpolieren und bei identischer X-Position eine verständliche Einschränkung anzeigen. Keine zweite Unterteilung dieser bereits segmentierten Kurve. Beispielsweise ergeben gleich hohe Enden 60 m auseinander und ein mittig 20 m tieferer Kontrollpunkt 10 m Durchhang in der Mitte. Abgerechnet wird die Polygonlänge.

## 5. Kosten und Bestände

**Referenz.** Auf dem vollständigen, deduplizierten Vorschaugraphen rechnen. Die Preisfunktion summiert Gleitkommazahlen und schneidet erst zum Schluss den positiven Nachkommateil ab. Sie rundet weder pro Stab noch auf den nächsten ganzen Betrag.

```text
Kante      = Länge_3D × Preis_pro_Meter × (Deckkante ? 3 : 1)
Gesamt     = floor(Summe aller Kanten)
Vorschau   = Gesamt(neu) − Gesamt(aktuell)
Zulässig   = Gesamt(neu) ≤ Budget und alle Kontingente eingehalten
```

Der Editor zeigt den aktuellen Preis, das Budget, positive Mehrkosten und die Materialzähler. Bei Überziehung wird der temporäre Graph verworfen. Ein Materialbestand zählt Kanten, unabhängig von deren Länge. Dünne und normale Stäbe belasten dieselbe Familie. Beide Hydraulikrichtungen verbrauchen denselben Vorrat. Ein reguläres Deck kostet zwei Einträge. Interne Dynamikverbindungen zählen nicht. Null sperrt das Material. 10 000 ist der häufige praktisch freie Vorrat.

| Konkretes Beispiel, je 20 m Länge und 10 m Breite | Preis | Verbrauch |
|---|---:|---:|
| Einzelner Eisenstab ohne Spiegelung | 100 | 1 |
| Eisenrahmen mit vier freien Ecken, ohne X | 275 | 4 |
| Gleicher Rahmen mit X | 442 | 6 |
| Gleicher Rahmen mit X, Startpaar feste Anker, Endpaar frei | 405 | 5 |
| Stahlrahmen mit vier freien Ecken und X | 885 | 6 |
| Eisenfahrbahn | 600 | 2 |
| Stahlfahrbahn | 1200 | 2 |
| Paar einfacher Zugseile | 160 | 2 |
| Paar gleich langer Antriebe | 800 | 2 |

Für den vollständigen Eisenrahmen ergibt sich `2·20·5 + (2·10 + 2·√500)·3,75 = 442,705…`. Zwei voneinander getrennte solche Rahmen kosten zusammen 885. Bei gemeinsamem Endquerstab verbleiben rechnerisch 847,91 und damit **847**. Ersetzt eine Deckaktion einen bereits bezahlten Einzelrahmen, ist der neue Preis 600 und die Differenz 158. Die zulässige Gestaltung hängt damit auch von der Reihenfolge des Zusammenbauens ab.

**Entwurf.** Im Baumenü pro Werkzeug einen echten Beispielpreis aus der aktuellen Vorschau anzeigen. Den Unterschied zwischen einer 100-Einheiten-Einzelkante und einem 442-Einheiten-Rahmen schon beim ersten Zug erklären. Die Zahl neuer Teile nach dem Zusammenführen zählt, auch wenn ein Material bereits ausgeschöpft ist. Für freie Übungen Budget und Kontingente separat abschaltbar machen und den Lauf als ungewertet markieren.
