# Fahrzeuge, Kontakte und Prüfphasen

## Executive Summary

Das Spiel prüft, ob der Verkehr seine Ziele erreicht. Die Brücke muss bis dahin ausreichend brauchbar bleiben. Die Radlast entsteht im Kontakt mit der nachgebenden Fahrbahn. Ein Wagenzug belastet nacheinander mehrere Felder und kann noch auf der Brücke stehen, wenn die Lok das Ziel erreicht. Eine Öffnungsphase steuert Antriebslängen, eine Schließphase verlangt zusätzlich den tatsächlichen Zusammenschluss der getrennten Knoten. Diese Unterschiede bestimmen, welche Aufgaben Spaß machen und welche sich unfair anfühlen.

[Übersicht](README.md) · [Physik](03-physik.md) · [Aufgabendesign](05-leveldesign.md) · [Messfälle](06-abnahme.md)

## 1. Ablauf und Wertung der Referenz

Die Phasennummer beginnt bei 0. Das Tragwerk ist bereits dynamisch. `T` setzt die erste Phase. Ihre Objekte erscheinen am Ende des nächsten Ticks mit durch 1000 teilbarer Simulationszeit in Millisekunden. Bei einem Start vor Tick 1 entstehen sie an Tick 50. Bei einem Start unmittelbar nach Tick 100 entstehen sie an Tick 150. Die natürliche Wartezeit verändert den Ausgangszustand der Brücke. Sie ist kein fester zusätzlicher Countdown nach dem zweiten Tastendruck.

| Phasentyp | Beginn und laufende Aktion | Abschluss |
|---|---|---|
| Verkehr | Alle für die Phase aktivierten Gruppen gleichzeitig einsetzen. Jedes selbstfahrende Objekt folgt seiner eigenen Wegpunktliste. | Alle aktiven Objekte haben ihre Listen abgearbeitet. Eine leere Liste blockiert nicht. |
| Öffnen | Markierungen trennen und die Sollweiten der Antriebe fortschreiben. | In diesem Tick wurde weder ein Gelenk getrennt noch ein Antrieb weiterbewegt. Es gibt keine zusätzliche Prüfung der Durchfahrtshöhe. |
| Schließen | Antriebe zurückfahren. Erst nach beendetem Hub die offenen Enden einfangen. | Ein vollständiger Prüfdurchlauf findet keinen verbliebenen getrennten Knoten mehr. |
| Erdbeben | Störung der gewählten Stärke anwenden. | Mehr als 5000 ms seit dem Beginn der Bebenphase. |

Bei Abschluss alle Fahrzeuge der Phase einschließlich Wagen entfernen, die Nummer um eins erhöhen und die nächste Gruppe noch am Ende desselben Ticks erzeugen. Das Tragwerk nicht zurücksetzen. Derselbe Startdatensatz kann in mehreren Phasen wiederverwendet werden. Die aktive Gruppe ist jedes Mal neu. Bei Erreichen von `Phasenzahl + 1` ohne Fehlerflag ist der Test bestanden.

**Wichtig.** Ein Bruch ist kein automatischer Fehlschlag. In der automatischen Schleife ist auch kein allgemeines Zeitlimit, kein Reststabilitätstest und kein unabhängiger Test „letzter Wagen hat das Ufer erreicht“ erkennbar. Ein festgefahrener Verkehr oder ein zu weit offenes Gelenk kann den Lauf unbegrenzt aufhalten. Im manuellen Modus kann erzwungenes Weiterschalten vor erfülltem Ziel den Lauf als misslungen markieren.

**Entwurf.** Einen Erfolg beim Übergang einmalig verbuchen, die Szene aber weiterlaufen lassen. Nach längerem Stillstand den nächsten offenen Wegpunkt oder das noch offene Gelenk hervorheben und Reset anbieten. Einen strengeren Vollständigkeitstest nur als eigene, ausdrücklich angezeigte Nebenbedingung verwenden. Manuelle Fahrt, Beben auf Knopfdruck, Greifwerkzeug und freie Phasenwahl gehören in einen getrennt gewerteten Experimentiermodus.

## 2. Bauweise und Lastklassen

Ein Fahrzeug ist in der Referenz ein deformierbarer, sehr steif gehaltener Kasten aus **acht Eckmassen**. Jede Ecke bekommt ein Achtel der Masse. Alle 28 ungeordneten Eckpaare werden verbunden. Der Mittelpunkt ist das arithmetische Mittel. Die Längsrichtung aus einer unteren Längskante und eine dazu senkrechte Hochachse aus der Bodenfläche bestimmen den lokalen Rahmen. Für Radaufhängungen stets den aktualisierten Rahmen verwenden.

Die folgenden Klassen abstrahieren die 16 untersuchten Parametersätze. B, H und L sind Breite, Höhe und Länge der physikalischen Hülle in Metern. A und V sind Antriebsparameter der Spielformel, keine garantierten Beschleunigungen oder gefahrenen Geschwindigkeiten.

| Klasse | Masse | B × H × L | A | V | Spurweite / Radstand |
|---|---:|---|---:|---:|---|
| Pkw, Standard | 3000 | 2 × 2 × 5 | 30 | 100 | 2 / 4 |
| Pkw, kräftig | 3000 | 2 × 2 × 5 | 40 | 120 | 2 / 4 |
| Pkw, schwer | 3500 | 2 × 2 × 5 | 25 | 100 | 2 / 4 |
| Pkw, weitere Variante | 3000 | 2 × 2 × 5 | 35 | 120 | 2 / 4 |
| Lkw | 5000 | 2 × 3 × 10 | 20 | 70 | 2 / 7,5 |
| Lok, Standard | 500 000 | 4 × 4 × 11 | 60 | 50 | 4 / 8 |
| Lok, schwer | 700 000 | 4 × 4 × 11 | 60 | 50 | 4 / 8 |
| Triebfahrzeug, schnell | 500 000 | 4 × 4 × 11 | 100 | 100 | 4 / 8 |
| Wagen, sieben Datensätze | 150 000 / 200 000 / 250 000 / 400 000 | 4 × 4 × 10 | 0 | 0 | 3 / 8 |
| Schiff | 70 000 | 16 × 14 × 56 | 40 | 30 | keine Räder |

Der Wechsel von zwei 3000er Pkw zu einer Standardlok mit zwei 250 000er Wagen und Kupplungen erhöht die nominale Gruppenmasse von 6000 auf 1 010 000. Das ist der Faktor **168,3**. Die Spitzenlast am einzelnen Stab steigt keineswegs um diesen Faktor. Der Eigenanteil der Brücke, die Räder, der Kontaktalgorithmus, die Positionen und der Zeitpunkt des Krafteintrags bestimmen die Antwort mit.

### Einsetzen und Kuppeln

- Fahrzeuge so aufstellen, dass der unterste lokale Punkt anfangs 0,25 m über der angegebenen Aufstellhöhe liegt. Beim Schiff liegt die Hülle relativ zum lokalen Ursprung zwischen −6 und +8 m in Y. Der Ursprung startet also 6,25 m über dem angegebenen Wasserpegel, der Schwerpunkt bei +7,25 m. Die spätere Schwimmlage entsteht dynamisch.
- Straßenfahrzeuge und ihre Wegpunkte um 2 m entlang der lokalen Querachse versetzen. Bei entgegengesetzter Orientierung fahren zwei Autos so mit 4 m Abstand der Mittellinien aneinander vorbei. Ein Schienenfahrzeug bleibt zentriert.
- Wagen im Abstand von 12 m hintereinander aufreihen. Zwischen benachbarten Fahrzeugen liegt mittig ein Kupplungspunkt der Masse 5000 auf 1 m über der Aufstellhöhe. Vier Verbindungen von den hinteren Ecken des vorderen Kastens und vier von den vorderen Ecken des folgenden Kastens enden an diesem Punkt. Ihre Sollweiten ergeben sich aus der Startgeometrie. Die Wagen haben keinen eigenen Antrieb und keine eigenen regulären Wegpunkte. Eine Lok mit zwei Wagen ergänzt das Netz um 26 Partikel und 100 Verbindungen, davon 16 an den Kupplungen.
- **Entwurf.** Den Zielpunkt der Lok mindestens um die Zuglänge plus den Zielradius hinter das Ufer legen, wenn der gesamte Zug die Brücke verlassen haben soll. Entsprechend lange ebene Startflächen vorsehen.

### Wegpunkte und Antrieb

Die Referenz prüft den Abstand d vom Mittelpunkt zum nächsten Ziel in der **horizontalen XZ-Ebene**. Bei `d < 5 m` wird der Index einmal erhöht. Höhenabweichungen allein blockieren das Ziel nicht. In allen 93 untersuchten Gruppen liegt der erste Wegpunkt horizontal am Start. Der zweite bestimmt das Ziel. Bei Richtungswechseln wird in der Bestandskampagne daher vor allem eine neue Startgruppe verwendet.

Für die folgenden Formeln sei R die lokale, nach hinten zeigende Längsachse, U die Hochachse, Q die Querachse. In einem rechtshändigen Koordinatensystem gilt `Q = U × R`. Die Fahrtrichtung ist −R. Mit `D = normalizeXZ(Position − Ziel)` ergibt sich die vorzeichenbehaftete Lenkung aus `clamp((D × R) · U, −1, 1)`. Die Eingabe wird in etwa ±0,6 rad Radwinkel umgesetzt. Das Vorzeichen muss zum gewählten lokalen Rahmen passen.

```text
Grundgas = 1                              bei d > 40 oder letztem Ziel
          0,5 + d/80                     sonst
Gas      = max(0,1, Grundgas − 0,5 · |Lenkung|)
```

Der Referenzpfad erhöht den Index vor der Entscheidung „letztes Ziel“ und benutzt für den Rest des Ticks noch den gerade berechneten Richtungsvektor. Ab dem nächsten Tick ohne weiteres Ziel werden Antrieb und Lenkung neutral. Das Objekt verschwindet erst beim Phasenwechsel.

Je Rad existiert eine Umfangsbewegung s in m/Tick. Für V > 0 erhalten die beiden vorderen Räder vor dem Kontakt denselben Zuwachs

```text
Δs = A/2500 · Gas · max(0, 1 − Mittel(s_vorn) / (V/50))
```

Danach alle s mit 0,995 multiplizieren. Bei einem Zug mit mindestens einem Wagen die vier Radwerte **nur des letzten Wagens** zusätzlich mit 0,95 multiplizieren. Manuelles Bremsen multipliziert nochmals mit 0,8. Der Reifenkontakt ändert s erneut. Ein V von 120 bedeutet damit ausdrücklich keine konstante Fahrt mit 120 km/h. [Gemessene Wege über der Zeit](06-abnahme.md) sind die besseren Zielwerte.

**Gegenprobe.** In der unabhängigen Rechnung erreicht der Zug mit zwei Wagen auf der 60-m-Eisenbrücke mit H = 17,5 m das Ziel an Tick 922. Ohne den letzten Faktor 0,95 wäre er bei Tick 682 dort. Das sind 4,8 s Unterschied. Bei H = 15 m verschiebt sich der erste Riss von Tick 641 auf 521. Die Widerstandswirkung der Wagen ist für die Abstimmung ebenso wichtig wie ihre Masse.

## 3. Wie ein Rad die Brücke belastet

**Referenz.** Die vier Radpunkte liegen auf Höhe der unteren Kastenecken. Längs symmetrisch um die Mitte verteilen, beim Lkw 4 m nach vorn und 3,5 m nach hinten. Die beiden vorderen Räder sind lenkbar. Straßenfahrzeuge und Züge verwenden dasselbe Grundprinzip mit unterschiedlichen Werten. Räder werden nur abgearbeitet, wenn das Zentrum über dem Wasser liegt.

### Kontakt und Rückwirkung

1. Von jedem Radpunkt aus einen kurzen Strahl nach unten entlang −U prüfen. Länge 0,20 m für Straße und 0,25 m für Schiene. Jedes aktive Deckviereck und zusätzlich das Gelände prüfen. Die Referenz betrachtet im Viereck beide Diagonalisierungen, jeweils zwei Dreiecke. Jedes Dreieck in **beiden** Orientierungen prüfen. Pro Viereck zählt der erste Schnitt entlang des Strahls mit Parameter `0 ≤ t < 1`. Die Referenz kann also je Rad mehrere Flächen und anschließend noch das Gelände auswerten. Die Normale zeigt zum Strahlursprung. Dadurch trägt ein von rechts nach links gezeichnetes Deck ebenso wie eines in Gegenrichtung.
2. An der Trefferposition Beiträge der vier Flächenecken anhand der **inversen Entfernung** interpolieren, `wᵢ = (1/dᵢ) / Σ(1/dⱼ)`. Bei direktem Ecktreffer dieser Ecke das volle Gewicht geben. Die Fahrzeugbewegung am Radpunkt analog aus acht Eckbewegungen interpolieren. Für die Abfrage die Momentaufnahme nach den Körperkontakten, vor der Radantwort benutzen. Vom Fahrzeugwert den Flächenwert abziehen. Für Terrain ist der Flächenwert null.
3. Sei u diese Relativbewegung und n die Normale. Der normale Anteil der Korrektur ist `N = clamp(0,125 · (1−t)² − max(0,u·n), 0, 0,1)`. Die Einheit ist wieder Verschiebung pro Tick. Der Kontakt ist eine vereinfachte Feder mit einer Obergrenze.
4. Den Radvektor `R cos(θ) − Q sin(θ)` auf die Tangentialebene projizieren und normieren, Ergebnis r. Für starre Hinterräder θ = 0. Der Schlupfvektor ist `l = u − (u·n)n + s r`. Mit Haftfaktor c = 2 bei Zügen und 0,8 auf der Straße gilt `T = −0,99 · normalize(l) · min(|l|, c N)`. Bei null Schlupf bleibt T null. `s ← s + T·r` aktualisiert das einzelne Rad.
5. Die Gesamtkorrektur ist `J = T + N n`. Auf Terrain die volle Korrektur auf die acht Ecken des Fahrzeugs verteilen, wieder mit inversen Entfernungen zum Radpunkt. Bei einem Deck mit positiver Normalantwort `f = (M/4) / (M/4 + Σ m_Deckecken)` bilden. M ist die gesamte Fahrzeugmasse. An Deckpunkt i geht `−f · wᵢ · J`, an den Fahrzeugkörper insgesamt `(1−f) · J`. Auch feste Deckpunkte treten in der Massensumme auf.
6. J auf die gespeicherten **Bewegungen** addieren. Die Position der Brücke wurde in diesem Tick schon aktualisiert. Ein zusätzliches Gewicht in Höhe der gesamten Fahrzeugmasse auf dem nächstgelegenen Brückenknoten würde die Last doppelt ansetzen.

**Folgerung.** Selbst bei einem extrem schweren Zug ist die Radantwort begrenzt. Wie weit das Deck unter dem Rad nachgibt, verändert die übertragene Last. Um ein leichteres modernes Fahrzeugmodell abzustimmen, zuerst die Anfahrkurve auf festem Boden treffen und danach Lastspitze, Bruchzeit und Fahrzeit über eine elastische Brücke vergleichen.

### Körperkontakte, Strömung und Schiffe

- Der Körpertest verwendet Strecken vom Zentrum zu den Ecken gegen andere Fahrzeughüllen und gegen Deckflächen. Bei Einwärtsbewegung wird die relative Bewegung zwischen zwei Fahrzeugen mit Faktor 1,2 und Gegenmassenanteilen verteilt. Beim Körper-Deck-Kontakt gelten begrenzte Tangentialreibung 0,3, ein Antwortfaktor 2 und die Masse des **ganzen** Körpers im Verhältnis zur Summe der vier Eckmassen. Dieser Pfad ergänzt die kurzen Radstrahlen, etwa beim Aufsetzen.
- Für normale Straßen- und Schienenfahrzeuge ist keine allgemeine Kollision mit jedem einzelnen Fachwerkstab erkennbar. Schiffe testen zusätzlich die Strecke einzelner Bauverbindungen gegen den Rumpf. Bei einem Treffer erhalten die beiden Endpunkte die Bewegung des Schiffszentrums. Das kann auch Seile erfassen und zu Rissen führen. Eine freie Fahrbahnlücke allein garantiert keine sichere Passage.
- Bei den Fahrzeugen sind sechs Hüllflächen dem Medium ausgesetzt. Die Widerstandsdichte wird wie beim Deck aus den beiden benachbarten untergetauchten Kantenanteilen gemischt. Pro Fläche und Ecke zählt die positive Komponente b der relativen Bewegung entlang der äußeren Normale. Sie wird höchstens um `min(b, Fläche · ρ · b² / (16 · m_Ecke))` gedämpft. Der im Erzeugungspfad gesetzte Flächenkoeffizient 0,5 ist hier eingerechnet.
- Der angenäherte Auftrieb je Ecke verwendet den eingetauchten Anteil f der Strecke Zentrum–Ecke. Mit H als Produkt der drei maximalen absoluten lokalen Halbausdehnungen lautet der Beitrag in Y `f · 1000 · H / (8 · m_Ecke · 2500)`. Das ist eine Spielnäherung. Das verdrängte Volumen wird nicht geometrisch integriert.
- Sobald mindestens eine Schiffsecke unter Wasser liegt, wirken Vortrieb und Lenkung an zwei unteren hinteren Ecken. Pro Ecke kommen `−(A/2500) · (Gas · R + Lenkung · Q)` hinzu. Die Fahrt hängt damit vom Rumpfwiderstand ab. Das Schiff braucht Platz vor und nach der Brücke. Die Phasensteuerung richtet sich wie bei Straßenfahrzeugen nach seinen Wegpunkten.
- **Entwurf.** Für eine moderne Kollisionsprüfung auch bei niedriger Bildrate den festen Tick beibehalten, den Kontakt an gemeinsamen Decknähten testen und identische Treffer nicht versehentlich verdoppeln. Den Schiffskorridor mit der wirklichen Kollisionshülle samt Spielraum visualisieren. Breitere Kollisionsregeln für Fachwerk und Züge würden den Lösungsraum verändern.

## 4. Bewegliche Brücken

### Trennen

Ein markiertes Gelenk ist außerhalb der Öffnung zunächst **ein** dynamischer Knoten. Es bleibt frei drehbar wie die anderen Stabanschlüsse. Zu Beginn des Öffnens erzeugt das Spiel an derselben Stelle einen zweiten Knoten mit derselben Bewegung. Beide erhalten je die Hälfte der bisherigen Masse. Die Zuordnung der Stäbe wird anhand der momentanen X-Position entschieden.

- Liegt das gegenüberliegende Ende mehr als 1 m rechts vom markierten Knoten, wechselt die Verbindung zum neuen Punkt.
- Alle anderen Verbindungen bleiben auf der bisherigen Seite. Das betrifft insbesondere quer verlaufende und fast vertikale Stäbe.
- Referenzen der betroffenen Kontaktflächen entsprechend umhängen. Nach dem Auftrennen müssen beide Flügel selbständig stehen können. Das gilt auch bei stilisierten, seitlich abgespannten oder nach unten öffnenden Varianten.

Diese Regel hängt von der Weltachse ab. **Entwurf.** Beim Markieren die beiden künftigen Gruppen farblich zeigen. Eine explizite Gruppenzuordnung kann die Achsenregel für neue Aufgaben ergänzen. Nach dem Trennen die beiden Hälften durch eine gemeinsame ID eindeutig paaren.

### Sollweite statt vorgegebener Animation

`L₀` bezeichnet die Ursprungslänge, `L` die veränderliche Sollweite. Die Antriebe bleiben während des Hubs belastbar und können brechen. Alle erhalten im selben Tick den Phasenbefehl. Die längsten brauchen meist am längsten.

| Ausführung | Zentrum c | Öffnen, solange | Änderung | Harte Grenze |
|---|---:|---|---|---|
| Ziehend | 0,75 | L > 0,501 L₀ | −δ | mindestens 0,5 L₀ |
| Drückend | 1,25 | L < 1,499 L₀ | +δ | höchstens 1,5 L₀ |

```text
δ = 0,1 · (0,35 − |L/L₀ − c|) Meter pro Tick
```

Beim Schließen das Vorzeichen umkehren, bis zur Ursprungslänge fahren und dort exakt begrenzen. Die offene Stellung muss wegen des Toleranzbereichs nicht genau 50 bzw. 150 % erreichen. Das Tempo steigt von etwa 0,01 auf 0,035 m pro Tick und fällt zum Hubende wieder ab. In einem isolierten Versuch ohne Schwerkraft mit einem festen und einem freien Ende dauerte eine Öffnungsphase bei 10, 15 und 20 m Länge 251, 376 und 501 Ticks einschließlich der Abschlussprüfung. Beide Richtungen verhielten sich dabei zeitlich gleich.

### Verriegeln

Erst wenn sich in diesem Tick keine Sollweite mehr ändern musste, untersucht die Referenz die noch getrennten Knoten paarweise. Sie verwendet den Abstand der prognostizierten Positionen `p + v_snapshot`. Die Momentaufnahme stammt aus dem Objekt-Schritt nach den Körperkontakten und vor den Radkräften.

| Abstand d | Wirkung |
|---|---|
| d < 0,05 m | Enden als geschlossen markieren, Stäbe und Flächenecken auf einen gemeinsamen Knoten umhängen, Einrastgeräusch. |
| 0,05 m ≤ d < 2 m | Jeder Hälfte 0,01 m/Tick Bewegung in Richtung der anderen hinzufügen. Die Konstruktion darf sich noch ausrichten. |
| d ≥ 2 m | Keine Einfanghilfe. Solange Hälften getrennt bleiben, wartet die Phase. |

Die Suche der Referenz prüft den räumlichen Abstand offener Punkte. Eine dauerhafte Paar-ID ist in diesem Pfad nicht erkennbar. Beim Einrasten werden die beiden halben Massen **nicht wieder addiert**. Die abgetrennte Hälfte verschwindet nach dem Umhängen der letzten Verbindung. Diese Abweichung von realer Mechanik lässt sich unmittelbar messen.

**Versuch über drei Zyklen.** Die Konstruktion aus [„Tidenfenster“](07-eigene-aufgaben.md) mit acht Phasen einsetzen. Zuerst fährt der Lkw. Dann folgen dreimal unmittelbar Öffnen und Schließen, ohne Schiff dazwischen. Zum Schluss fährt der schwere Pkw. Bei 100 Leerticks und drückenden Antrieben gilt je vorderem Mittelgelenk Folgendes.

| Zustand | Tick | Masse des verbundenen Knotens in der Referenz |
|---|---:|---:|
| Vor der ersten Trennung | 700 | 47 093,65 |
| Nach dem ersten Schließen | 1603 | 23 546,82 |
| Nach dem zweiten Schließen | 2506 | 11 773,41 |
| Nach dem dritten Schließen | 3409 | 5886,71 |

Der Pkw erreicht das Ziel an Tick 3917. Die höchste Auslastung über den Versuch beträgt 73,05 %. Bei einem separaten experimentellen Eingriff wurde beim Übergang nach jeder Schließphase die Knotenmasse wieder auf den Anfangswert gesetzt. Die Zielzeit blieb gleich, die Spitze stieg auf 73,54 %. Damit lässt sich die Besonderheit in diesem Fall korrigieren, ohne den Lösungsweg zu verlieren.

**Entwurf.** Beim Zusammenführen die Masse erhalten und die Bewegung massengewichtet mitteln. Das Mitteln ist ein zusätzlicher Vorschlag. Der Kontrolllauf hat nur die Masse geändert. Bei Mehrfachzyklen die versprochene Verriegelung, die Gesamtmasse und die letzte Überfahrt ausdrücklich testen.

### Typische Fehlschläge und hilfreiche Diagnosen

| Symptom | Wahrscheinliche Ursache | Was das Spiel sichtbar machen sollte |
|---|---|---|
| Die Fahrbahn kippt schon vor dem Test. | Der Entwurf stützt sich in der Seitenansicht ab, seitlich bleibt ein Mechanismus. | Kurze schräge Ansicht, seitliche Auslenkung, erste überlastete Diagonale. |
| Beim Öffnen springt nur eine Seite. | Falsch zugeordnetes Gelenk, zu weicher Turm oder zu früher Antriebsbruch. | Kantenfarben pro Flügel und Resthub je Antrieb. |
| Das Schiff kollidiert trotz geöffneter Fahrbahn. | Zugseil, Querverbindung oder Unterbau im Rumpfkorridor. | Kollisionshülle am ersten Treffer und die betroffene Verbindung. |
| Die Fahrbahn sieht geschlossen aus, aber der Verkehr wartet. | Ein einzelner Tiefenpartner ist nicht eingerastet. | Abstand in Zentimetern und ein Pfeil zwischen den beiden Enden. |
| Das letzte Fahrzeug kommt fast an und bleibt stehen. | Fehlende Traktion, zu großer Versatz oder Ziel außerhalb der Fahrbahn. | Wegpunkt, verbleibende horizontale Entfernung und aktive Radkontakte. |
