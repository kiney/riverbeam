# Physik des Tragwerks

## Executive Summary

Die Brücke ist ein räumliches Netz aus beweglichen Massen und axialen Abstandsvorgaben. Der Referenzschritt dauert **20 ms**. Die Knoten bewegen sich zuerst, dann korrigiert ein iteratives Verfahren die Bewegung für den nächsten Schritt. Entscheidend für die Tragfähigkeit sind die Verteilung der Masse, die Anzahl der Korrekturen und der Restfehler nach der letzten Korrektur. Ein Stab versagt, wenn dieser Fehler eine absolute Strecke überschreitet. Eine pauschal starre Verbindung zwischen allen Bauteilen würde die typischen Schwingungen und Einstürze verhindern.

[Übersicht](README.md) · [Graph und Preise](02-bausystem.md) · [Kontakte und Phasen](04-verkehr-und-phasen.md) · [Messfälle](06-abnahme.md)

Die folgenden Gleichungen sind eine eigenständige Beschreibung des Referenzverhaltens. Die Größen sind Spielparameter. Sie dienen ausschließlich der Simulation eines Spiels.

## 1. Vom Entwurf zur dynamischen Kopie

**Knoten.** Jeder Entwurfspunkt wird ein Partikel mit Position `p`, vorheriger Position, Bewegung `v`, Massenwert `m` und Typ. `v` ist die Verschiebung in **Metern pro Tick**. Beim Start ist sie null. Jeder Knoten beginnt mit 0,01 Masseneinheiten. Ein Festlager hat Bewegungsfaktor null und reagiert nicht auf die Abstandskorrektur. Freie Knoten und lösbare Gelenke haben Faktor 0,99999. Innere Hauptseilpunkte werden wie freie Knoten behandelt.

**Verbindungen.** Eine gewöhnliche Kante der Länge `L₀` legt eine Verbindung mit zwei verschiedenen Enden an. Pro Endpunkt kommen `μ·L₀/2` Masseneinheiten hinzu. Die aktuelle Sollweite `L` ist zunächst `L₀`. Nur die Hydraulik verändert sie. Die Richtungsreihenfolge eines Paars ist für die Duplikatprüfung unerheblich. Ein Stab mit Länge null erzeugt keine wirksame Verbindung.

**Deck.** Für Eckpunkte A, B vorne und A′, B′ hinten werden die zwei Längsstäbe A–B und A′–B′ wie üblich erzeugt. Dazu kommen A–A′, A–B′, B–A′ und B–B′ mit den mechanischen Parametern der **vollen** Deckfamilie sowie ein verformbares Kontaktviereck. Benachbarte Felder teilen sich bereits vorhandene Verbindungen. Bei n geraden, lückenlos aufeinanderfolgenden Feldern einer Spur entstehen `5n + 1` Verbindungen, bevor weitere Verstärkungen hinzukommen.

Pro Ecke wird zur halben Masse der jeweiligen Längskante noch `μ·L₀` addiert. Die vier Zusatzverbindungen werden nicht nochmals einzeln gewogen. Ein einzelnes Feld der Länge L wiegt ohne Knotenbasis insgesamt `6μL`. Bei 20 m Eisen sind es 72 000, also 18 000 je Ecke. Ein durchgehender Mittelknoten zweier solcher Felder erhält 36 000 plus einmal 0,01. Anker behalten ihren rechnerischen Massenanteil, obwohl sie unbeweglich sind. Das spielt beim Radkontakt eine Rolle.

**Zwei Spuren nebeneinander.** Die mittlere Längskante zählt einmal, der Flächenanteil zweimal. Bei gleicher Feldlänge L und gleichem Material entfallen auf jede Ecke dieser Mittelkante `(0,5 + 1 + 1)·μL`. Die vier äußeren Ecken erhalten jeweils `1,5·μL`. Zusammen sind das `11μL` für beide Felder. Bei zwei benachbarten Eisenfeldern von je 15 × 10 m daher 99 000 ohne Knotenbasis, drei bezahlte Kanten für 675 und elf mechanische Verbindungen.

**Einfaches Zugseil.** Für eine Entwurfslänge D gilt

```text
N = max(3, floor(D / 10))
Anzahl innerer Partikel = N − 2
Anzahl Teilverbindungen = N − 1
Sollweite je Teil = D / (N − 1)
Masse je innerem Partikel = μ D / N
Zusatzmasse je Endpunkt   = μ D / (2 N)
```

Die Punkte liegen anfangs gleichmäßig auf der Geraden. Insgesamt kommen `μD·(N−1)/N` Masseneinheiten hinzu. Dieser Faktor ist ein messbarer Nebeneffekt. Ein 20-m-Seil hat zwei Teilverbindungen und etwa 5236 Masseneinheiten einschließlich der zwei Knotenbasen. Bei 40 m sind es drei Teilverbindungen und etwa 11 781. Bei 39,99 m wären es noch zwei. Durch die Längenstaffel ändern sich Masse und Verhalten sprunghaft. Haupttragseile sind bereits im Editor unterteilt und durchlaufen diese Regel nicht.

## 2. Materialparameter des Solvers

`k` ist der dimensionslose Korrekturanteil pro **aktiver** Runde. Die Grenze ist der erlaubte Restfehler in Metern. `w` skaliert die Widerstandsfläche. Die Materialnamen dienen dem Bezug zu den Messwerten. Farben, Namen und Darstellung des neuen Spiels sind frei.

| Verbindung | k | Aktive Runden von 32 | Druckgrenze | Zuggrenze | w |
|---|---:|---|---:|---:|---:|
| Eisen | 0,2 | 0, 8, 16, 24 | −0,060 | +0,060 | 0,40 |
| Eisen dünn | 0,2 | wie Eisen | −0,045 | +0,045 | 0,25 |
| Stahl | 0,2 | 0, 4, …, 28 | −0,050 | +0,050 | 0,40 |
| Stahl dünn | 0,2 | wie Stahl | −0,0375 | +0,0375 | 0,25 |
| Schwerstahl | 0,2 | wie Stahl | −0,060 | +0,060 | 0,60 |
| Schwerstahl dünn | 0,2 | wie Stahl | −0,045 | +0,045 | 0,45 |
| Hydraulik beider Richtungen | 0,2 | wie Stahl | −0,080 | +0,080 | 0,40 |
| Zugseil | 0,5 | jede Runde | schlaff | +0,120 | 0,25 |
| Haupttragseil | 0,5 | jede Runde | schlaff | +0,160 | 0,50 |
| Interne Deckverbindungen | wie Deckmaterial | wie Deckmaterial | wie Deckmaterial | wie Deckmaterial | Widerstand über Fläche |
| Fahrzeugkörper intern | 0,2 | wie Stahl | −1 000 000 | +1 000 000 | separat |
| Zugkupplung | 0,2 | wie Stahl | −0,400 | +0,400 | separat |

**Folgerung.** Stahl hat trotz kleinerer Fehlertoleranz häufig mehr Reserve als Eisen, weil er acht statt vier Korrekturen erhält. Beim einzelnen axial belasteten Stab ohne weitere Einflüsse bleiben rechnerisch `0,8⁴ = 40,96 %` bzw. `0,8⁸ ≈ 16,78 %` der Anfangsabweichung übrig. Bei einem ganzen Netz beeinflussen benachbarte Kanten einander. Das Verhältnis ist keine globale Festigkeitsangabe.

## 3. Ablauf eines Ticks

1. Uhr um 20 ms erhöhen. Gegebenenfalls Beben oder Eingriffe der Spielwiese einbringen.
2. Je beweglichem Punkt `v.y ← v.y − 0,00392` und dann `v ← v · 0,99999`. Das Gravitationsinkrement entspricht `9,8 · 0,02²`. Bei Ankern ist die resultierende Bewegung null. Alte Position speichern, `p ← p + v`, Geländekontakte auflösen.
3. Partikel ohne Verbindungen und abgelaufene Bruchstücke bereinigen. Deckflächen und anschließend Stäbe dem Medium aussetzen. Die Einflüsse wirken auf die Bewegung.
4. Den folgenden iterativen Abstandsausgleich ausführen. Anschließend die Restfehler prüfen und Brüche anwenden.
5. Kontakte zwischen Fahrzeugen sowie zwischen Körpern und Deckflächen behandeln. Bewegung und Orientierung der Körper aktualisieren, Wasser- und Luftkräfte anwenden. Wegpunkte, Antrieb, Radkontakte bzw. Schiffsvortrieb berechnen. Diese Rückwirkung erreicht das Tragwerk beim nächsten Integrationsschritt.
6. Effekte fortschreiben. Erst jetzt die [Bedingung der aktuellen Phase](04-verkehr-und-phasen.md) auswerten, gegebenenfalls Gelenke trennen oder einrasten, Sollweiten verändern oder Fahrzeuge austauschen.

Die Anzeigefrequenz ist unabhängig vom Zeitschritt. Die alte Hauptschleife holt pro Bild bis zu fünf 20-ms-Intervalle nach. Schnellgang führt vier vollständige Ticks pro Intervall aus. Zeitlupe lässt nur jeden vierten durch. **Entwurf.** Einen Akkumulator mit festem Schritt verwenden. Bei Überlast die Darstellung drosseln oder die Spielzeit langsamer fortschreiben. Den Zeitschritt zu vergrößern ändert die Bruchlast.

### Abstandsausgleich im Detail

Die Positionen p bleiben während sämtlicher Runden unverändert. Starte mit einer Arbeitskopie u der Bewegungen v nach dem Widerstand. Für jede Runde `r = 0 … 31` eine **gemeinsame Kopie** q von u anlegen. Nur die in dieser Runde aktiven Verbindungen bearbeiten. Für die Orientierung von i nach j gilt

```text
d = (pⱼ − pᵢ) + (qⱼ − qᵢ)
n = d / |d|                         bei Länge null den Nullvektor verwenden
e = |d| − L                         bei Seilen e = max(0, e)
aᵢ = fest(i) ? 0 : 1/mᵢ
aⱼ = fest(j) ? 0 : 1/mⱼ
Δ = k · e · n
uᵢ += Δ · aᵢ / (aᵢ + aⱼ)
uⱼ −= Δ · aⱼ / (aᵢ + aⱼ)
```

Bei zwei festen Enden entfällt die Korrektur. Alle Kanten lesen im selben Durchlauf **q**, die Änderungen summieren sich in **u**. Erst die nächste Runde sieht die neuen Werte. Nach Runde 31 `v ← u`. Dieses Jacobi-artige Verfahren ist empfindlich gegen die Umstellung auf sofortiges Lesen gerade korrigierter Nachbarn. Auch ein pauschaler Durchlauf „erst achtmal Stahl, dann viermal Eisen“ erzeugt andere Brüche. **Kein zweites Positionsupdate** im selben Tick.

### Bruch, Spitze und Folgeschäden

Für jede noch intakte Verbindung nach dem Ausgleich erneut `e = |(pⱼ − pᵢ) + (vⱼ − vᵢ)| − L` berechnen. Negativen Fehler bei Zugseilen vorher auf null setzen. Die Referenz prüft den prognostizierten Abstand. Ein sichtbarer Schnappschuss der aktuellen Geometrie allein erklärt daher nicht jeden Riss.

- `e < Druckgrenze` oder `e > Zuggrenze` markiert Bruch. Exakte Gleichheit genügt noch nicht.
- Bei Druck `s = e / Druckgrenze`, sonst `s = e / Zuggrenze`. Auf [0, 1] beschränken. Zugseile im schlaffen Zustand haben s = 0. Die Anzeige ist eine Fehlerquote, keine Spannung in Pascal.
- Nur wenn `s > s_max`, Maximum und Vorzeichen gemeinsam erneuern. Der Renderer interpoliert von Grün nach Rot bei Druck, von Grün nach Blau bei Zug. Sichtbar sind die Bauverbindungen. Das innere Netz eines intakten Decks wird nicht wie ein zusätzliches Fachwerk eingefärbt.
- Erst nach der Prüfung aller Kanten die Brüche vollziehen. Je entfernter gebrochener Verbindung den Zähler erhöhen. Der Zähler kann mehrere Brüche pro gezeichnetem Bauteil enthalten. Eine Kaskade darf sich über viele Ticks entwickeln.
- Wird eine der Kontaktfläche zugeordnete Verbindung entfernt, deaktiviert die Referenz das zugeordnete Viereck. Verbleibende interne Verbindungen können als normale Stäbe weiterwirken. Die Referenz verwaltet diese Zuordnung asymmetrisch. **Entwurf.** Abhängige Flächen je Kante explizit führen und bei geteilten Kanten alle betroffenen Flächen prüfen.
- Der optionale, im frischen Profil aktive Trümmermodus erzeugt zwei freie Bruchenden an einer zufälligen Position im mittleren Bereich (Mischfaktor 0,25 bis 0,745). Die Hälften bleiben am jeweiligen alten Ende, erhalten Masse und Bewegung und fallen noch ungefähr 5–6 s mit. Die zerbrochene Verbindung überträgt keine Last mehr zwischen ihren alten Enden. **Entwurf.** Zufall für wiederholbare Tests festlegen und den ersten Riss unabhängig von den Fragmenten auswerten.

## 4. Gelände, Wind, Wasser und Erdbeben

### Gelände

Die Referenz nutzt ein Höhenfeld mit 512 × 512 Abtastpunkten im Abstand von 5 m. Eine Zelle zerfällt entlang der Diagonale von (x,z) nach (x+5,z+5) in zwei Dreiecke. Für einen bewegten Punkt wird die Strecke von der alten zur neuen Position auf einen Eintritt von oben geprüft. Am Treffer den Punkt um 0,01 m entlang der Flächennormalen versetzen und die Restzeit mit der korrigierten Bewegung abarbeiten. Höchstens zehn Kontaktversuche pro Tick und Punkt.

Für eine Einwärtsbewegung die Normal- und Tangentialkomponenten trennen. 1,2-mal die Normalkomponente abziehen, dadurch bleiben etwa 20 % als Rückprall. Die tangentiale Verringerung ist durch `0,4 · |v_normal|` und die vorhandene Tangentialgeschwindigkeit begrenzt. Das gilt für die Partikel, die Radkräfte werden separat behandelt. Ein Berührungspunkt auf einer Böschung ist somit kein neu entstandenes Festlager.

### Widerstand

Der typische seitliche Windwert ist 5, der Strömungswert 2. Beide wirken entlang der Tiefenachse. In der Vorzeichenkonvention des untersuchten Spiels wird `u = v + 0,02 · (0,0,Wert)` verwendet und der Widerstand wirkt dagegen. Bei positivem Wert driftet ein ruhender freier Punkt also tendenziell zu kleinerem Z. Über dem Wasserspiegel zählt Wind, darunter Strömung.

**Stab.** Eine Kopie der Geschwindigkeiten vor dem Stabwiderstand verwenden. Für jeden beweglichen Endpunkt und jeden normalen Stab einschließlich Seilen und Antrieben gilt in Tickeinheiten näherungsweise

```text
t = Einheitsrichtung des Stabs
ρ = 1,29 in Luft oder 1000 unter Wasser
A = 2 · L · w
Δv = −normalize(u) · A · ρ · |t × u|² / (8 · m)
```

Bei u = 0 nichts addieren. Maßgeblich ist die aktuelle Sollweite L. Die Stärke hängt von der Querkomponente ab, die Richtung von der gesamten Relativbewegung. Die Korrekturen aller Stäbe am jeweiligen Ende addieren. Für genau auf der Wasserlinie liegende Stabenden verwendet die Referenz Strömung, aber noch die kleinere Dichte.

**Deck.** Zuerst pro aktivem Viereck eine Normale aus den ersten drei Ecken und die Gesamtfläche A aus beiden Dreiecken bestimmen. Pro Ecke die untergetauchten Streckenanteile der beiden angrenzenden Kanten multiplizieren, Ergebnis f. Für trocken/untergetaucht wird f zu 0/1. Setze `ρ = 1,29 + 998,71 f`. Für `b = u · n` die Normalkomponente um höchstens ihren Betrag dämpfen, mit

```text
Δv = −n · sign(b) · min(|b|, A · ρ · b² / (16 · m))
```

Das deckt die beidseitige Flächenwirkung ab. Die beiden Längsstäbe bleiben zusätzlich dem Stabwiderstand ausgesetzt. Die vier inneren Deckverbindungen erhalten im intakten Zustand keinen eigenen Stabwiderstand. Auftrieb wird bei den Fahrzeugkörpern separat angenähert. Für gewöhnliche Brückenknoten ist keine entsprechende Auftriebsrechnung erkennbar. Wasser kann eine Unterkonstruktion seitlich stark beanspruchen.

### Optionales Beben

Acht Stufen sind im Aufgabeneditor vorgesehen. Für die nullbasierte Stufe h von 0 bis 7 sinkt der Nenner von 1550 auf 150. Die pro Tick fortgeschriebene horizontale Störung ist `a ← 0,8 a + sin(φ)/(1550 − 200 h)` bei `φ ← φ + 0,12`. Sie wird in X und Z zur Bewegung beweglicher Partikel addiert. Die Kamera erhält eine eigene Bewegung. Die Festlager selbst werden im untersuchten Pfad nicht versetzt. Eine automatische Bebenphase endet erst nach mehr als 5000 ms seit ihrem ersten Tick. In den 40 Paketaufgaben kommt sie nicht vor.

## 5. Was sich gegenüber realer Mechanik ändert

| Beobachtung | Physikalische Einordnung | Konsequenz für das Spiel |
|---|---|---|
| Knoten übertragen axiale Abstandsänderungen | Ähnelt einem gelenkigen Fachwerk. Ein realer biegesteifer Träger überträgt zusätzlich Momente. | Ein Rechteck kann zum Parallelogramm werden. Ein Diagonalstab ändert das Verhalten drastisch. Eine gerade Fahrbahn allein knickt an ihren Fugen ab. |
| Absolute Reststrecke statt Materialspannung | Die technische Dehnung wäre ΔL/L. Hier bedeuten 6 cm bei 20 m 0,3 %, bei 5 m 1,2 %. Das ist kein einheitlicher Werkstoffgrenzwert. | Gleiche Geometrie mit mehr Unterteilungen ist ein anderes Rätsel. Knotenanzahl, Gewicht und Nachbarn zählen mit. |
| Iterationsplan und Massenverhältnis bestimmen Nachgiebigkeit | Kein explizites Elastizitätsmodul und keine Berechnung eines Flächenträgheitsmoments. Ebenso fehlt ein gesondertes Knickmodell für Druckstäbe. | Mehr Solverrunden machen das Spiel leichter. Schwere Anbauten verändern auch die Reaktion benachbarter Stäbe. |
| Grenzwertüberschreitung führt unmittelbar zum Riss | Kein nachgewiesenes Ermüdungs-, plastisches Verformungs- oder Risswachstumsmodell. | Wiederholte Lasten schaden über die fortlaufende Bewegung und bereits entfernte Verbindungen. Das Maximum ist ein Messwert ohne eigenen Schaden. |
| Nur ausgewählte Kontakte werden geprüft | Keine allgemeine Selbstkollision aller Profile, kein vollständiges Strömungsmodell. | Streben können sich kreuzen. Eine nachträglich überall aktivierte Volumenkollision würde viele bisher funktionierende Lösungen verhindern. |
| Lösbare Knoten erhalten eine Einfanghilfe | Aktives Zusammenziehen im Nahbereich ersetzt eine detaillierte Verriegelungsmechanik. | Ein kleiner Versatz darf heilen. Eine sichtbar schiefe Konstruktion muss der Spieler versteifen. |
| Die Masse eines Gelenkknotens halbiert sich pro Öffnungs- und Schließzyklus | Beim Einrasten geht der Anteil der abgetrennten Hälfte verloren. Physikalisch wäre die Masse beider Seiten zu erhalten. | Dasselbe Gelenk reagiert bei späteren Durchfahrten anders. Der [Versuch mit drei Zyklen](04-verkehr-und-phasen.md) quantifiziert den Effekt. |

**Entwurf.** Einen eigenständigen, deterministischen Partikelsolver für den gewerteten Modus bevorzugen. Fahrzeuge, Decks und Bruch im selben festen Takt rechnen. Shader, Partikelsysteme und Kamera dürfen mit Bildrate laufen. Ein experimenteller Modus mit Biegung oder Volumenkollision braucht eigene Aufgaben und Budgets. Die [numerische Gegenprobe](06-abnahme.md) vor Änderungen an Schrittweite, Korrekturrunden oder Massenskala ausführen.
