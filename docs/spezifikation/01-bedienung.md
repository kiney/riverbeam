# Bauen, testen und verbessern

## Executive Summary

Der Spieler baut mit einer **Kette von Klicks in der Seitenansicht**. Ein einziger Strich erzeugt beide Seiten des räumlichen Fachwerks samt Querstreben. Die Vorschau zeigt sofort den Preis. Nach einem Einsturz genügt eine Aktion, um am unbeschädigten Entwurf weiterzuarbeiten. Eine Anzeige der höchsten Belastung macht gefährdete Stellen auch nach der Überfahrt erkennbar.

[Übersicht](README.md) · [Bau- und Preisregeln](02-bausystem.md) · [Testablauf](04-verkehr-und-phasen.md)

**Leseschlüssel** – Referenz beschreibt den untersuchten Stand. Aussagen mit **Entwurf** sind Entscheidungen für das neue Spiel.

## Zustände und Übergänge der Referenz

| Zustand | Aktion | Ergebnis |
|---|---|---|
| Profil und Aufgabenpaket | Aufgabe öffnen | Gespeicherten Entwurf dieses Profils laden, sonst die Ausgangslage. Innerhalb des Pakets ist die erste Aufgabe offen, danach genügt ein Erfolg im Vorgänger oder in der Aufgabe selbst. |
| Editor | `T` oder Simulation | Laufzeitkopie erzeugen. Eigengewicht, Wind und Strömung wirken bereits. Noch kein Fahrzeug. |
| Simulation, Phase 0 | `T` oder Test starten | Verkehrstest vormerken. Bis zum nächsten Sekundentakt läuft die leere Brücke weiter. |
| Aktiver Test | Phasenbedingung erfüllt | Fahrzeuge der alten Phase entfernen, nächste Gruppe erzeugen. Tragwerk, verbleibende Bewegung, Schäden und Spitzenlasten mitnehmen. |
| Simulation | `F1` | Lauf aus dem Entwurf neu aufbauen, Uhr, Brüche und Phasen zurücksetzen. Wieder Phase 0. |
| Simulation | `Esc` | Zum selben Entwurf zurück. Keine Verformung oder Bruchstücke übernehmen. |
| Alle Phasen erfolgreich | Weiter, zurück zum Bauen oder Reset | Paketfortschritt markieren. Weiter führt zur nächsten Aufgabe, am Paketende zum Abschluss. Ein weiterer Versuch zum Sparen bleibt möglich. |
| Editor verlassen | `Esc` | Im Paket mit aktivem Autosave Entwurf pro Profil und Aufgabe speichern. Sonst Rückfrage zum Speichern mit Abbruchmöglichkeit. `F9` öffnet separat „Speichern unter“. |
| Freie Aufgabe | `F3` im Baueditor | In die [Aufgabenerstellung](05-leveldesign.md) wechseln. Im normalen Paketspiel bleiben Terrain und Anker geschützt. |

Ein eingestürztes Feld kann den Verkehr dauerhaft aufhalten. Der Test endet regulär über die Wegpunkte. Die Anzahl gerissener Verbindungen ist ein eigener Messwert. Ein später Bruch verbietet den Erfolg nicht automatisch.

**Entwurf.** Den Test in höchstens zwei direkten Aktionen erreichbar halten. Ein optionaler Schnelltest darf beide Schritte bündeln, wenn die Vorlaufzeit festliegt. Nach einem Fehlschlag mit einer Aktion zurück zur letzten Konstruktion, möglichst mit derselben Kamera, demselben Werkzeug und vollständigem Undo. Kein Verlust von Währung oder Versuchen. Zuletzt bearbeiteten und günstigsten erfolgreichen Entwurf getrennt speichern. Eine Verschlechterung überschreibt so keinen Rekord.

## Editor als Werkzeug

### Normaler Arbeitsablauf

1. **Orientieren.** Zu sehen sind die Einfahrten, feste Auflager, Gelände, Wasser und geplante Fahrzeuge. Das Raster liegt vertikal durch die vordere Fahrbahnkante. Die Kamera blickt anfangs entlang der Tiefenachse. Material, Kosten und Budget sind zugleich sichtbar.
2. **Anfangen.** Einen vorhandenen Punkt links anklicken. Ein leerer Klick startet keine schwebende Konstruktion. Mit dem Cursor wächst die Vorschau zum gerasterten Ziel. Ein vorhandener Knoten hat Vorrang vor einer dahinterliegenden Linie.
3. **Bestätigen.** Ein weiterer Linksklick setzt das gültige Segment. Sein Ende ist normalerweise der nächste Startpunkt. Wer beim Setzen `Shift` oder `Y` hält, kann mehrere Streben vom selben Ausgangspunkt aus ziehen. Neu erzeugte Punkte, zweite Seite, Querstreben und Preis gehören zum selben Schritt. Im Normalmodus entsteht auf Fahrbahnhöhe automatisch das Deck. Der erste schräge Strich weg davon erzeugt wieder ein Tragwerk.
4. **Korrigieren.** Rechtsklick ins Leere beendet die Kette. Rechtsklick über einem markierten Stab oder Punkt kann zugleich löschen. Entfernte Knoten nehmen ihre Verbindungen mit. Rechtsklick über einem Anker entfernt im Paket den Anker nicht. Mit Spiegelung können mehrere hintereinanderliegende Stäbe betroffen sein.
5. **Optimieren.** `U` zurück, `O` vor. Die Referenz verwendet einen Ring mit 16 Zuständen, also höchstens 15 Schritten zurück. Ein neuer Bearbeitungsschritt verwirft den Vorwärtszweig. Das Spiel führt kein Guthabenkonto über frühere Aktionen. Es berechnet den aktuellen Entwurf neu.

**Entwurf.** Vor dem Klick alle betroffenen Teile optisch hervorheben. Bei aktiver Kette bricht der erste Rechtsklick nur ab. Im Ruhezustand löscht er. Auf Touchgeräten explizite Abbruch- und Löschwerkzeuge anbieten. Ungültige Vorschau mit konkretem Grund wie „Diagonale zu lang“ oder „Für das Paar fehlt ein Antrieb“. Eine ungültige Aktion darf weder einen halben Rahmen hinterlassen noch einen Undo-Schritt verbrauchen. Alle Änderungen am Entwurf einschließlich Gelenkmarkierungen als Transaktionen speichern.

### Auswahl, Serienbau und Spiegelung

- Zuerst die Knoten unter dem Cursor suchen. Gibt es dort keinen Treffer, den Lotfuß auf jedem Stab prüfen. Er muss zwischen dessen Enden liegen und darf höchstens 2,5 m vom Cursorpunkt auf der aktiven Ebene entfernt sein. Bei Spiegelung zusätzlich die Projektion in der Seitenansicht im Bereich zwischen den Tiefenebenen prüfen. So kann dieselbe Geste mehrere parallele Bauteile markieren.
- Linke Taste auf freier Fläche drücken, Rechteck aufziehen. Die beiden Ebenen begrenzen die Tiefe. Die Referenz verwirft sehr kleine Auswahlen unter 5 m Diagonale in der Zeichenebene. Auf der Tiefenachse gilt etwa 0,1 m Toleranz an beiden Rändern.
- `C` übernimmt nur Kanten, deren **beide** Endpunkte in der Box liegen. Ein kopierter Festpunkt wird zum normalen Anschluss. Beim Einfügen kann er wieder mit einem vorhandenen Anker zusammenfallen. So erzeugt Kopieren keine neuen Festlager.
- Die Kopie hängt sofort am Cursor. Der Bezugspunkt ist der auf 5 m gerundete Mittelwert der Endpunktpositionen in X und Y, mit Mehrfachzählung pro Kante. Z bezieht sich auf die aktive Ebene. Auch das Einfügen rastet in der Referenz auf 5 m ein. Relative Zwischenpositionen bleiben erhalten.
- `X` spiegelt die lokalen X-Koordinaten der Kopie. Linksklick platziert wiederholt, rechts beendet den Modus, `V` reaktiviert ihn. Die Zwischenablage kann zwischen Aufgaben erhalten bleiben. Jede Platzierung unterliegt dem aktuellen Budget und Materialvorrat.
- `Entf` löscht die ausgewählten freien **Punkte** samt inzidenten Kanten. Dadurch verschwinden auch Verbindungen über den Auswahlrand. Dies unterscheidet sich von der Kopierregel.
- **Entwurf.** Beim Einfügen die resultierenden Nettoänderungen nach dem Zusammenführen anzeigen. Die Löschvorschau muss auch Kanten außerhalb der Box markieren.

### Ebenensteuerung

Für dieses Dokument ist X die Hauptfahrtrichtung, Y die Höhe und Z die Tiefe, positiv zum Betrachter der Startansicht. Die normale Spurmitte hat lokal Z = 0. Auf der Zeichenebene A gilt Z = +5 m, auf der zweiten Ebene B gilt Z = −5 m. Ein Tiefenschritt ist 5 m. Die Anzeige des Ebenenabstands entspricht `(A.z − B.z) / 5`.

| Eingabe | A | B | Zweck |
|---|---:|---:|---|
| `R` | −5 | +5 | Symmetrisch zur Mitte, anfangs treffen sich beide Ebenen |
| `F` | +5 | −5 | Symmetrisch nach außen |
| `Shift+R` bzw. `Shift+F` | −5 bzw. +5 | −5 bzw. +5 | Ein ganzes Ebenenpaar versetzen |
| `Strg+R` bzw. `Strg+F` | 0 | −5 bzw. +5 | Nur die zweite Ebene verschieben |
| Leertaste | unverändert | A.z − 10 | Normale Breite an aktueller Position herstellen |
| `M` | aktiv | Kopieren ein/aus | Einzelne Seite bearbeiten |
| Spiegelraster einblenden | unverändert | sichtbar | Vor dem Bau räumlich orientieren |
| `B` | unverändert | unverändert | Automatisches diagonales X umschalten. Die Endquerstäbe haben eine eigene Regel. |

`F1` stellt im Editor die normalen Ebenen und Automatiken wieder her. Bereits gebaute räumliche Teile bleiben im Entwurf. `F2` öffnet den erweiterten Modus. Damit sind ein einzelner mittiger Träger, asymmetrische Verstärkungen und versetzte Fahrbahnen möglich. Für zwei benachbarte Spuren das Paar z. B. auf (+10, 0) und danach (0, −10) setzen. Eine gemeinsame Kante gleicher Bauart nur einmal abrechnen.

### Werkzeuge und Kamera

| Kontext | Tasten der Referenz | Wirkung |
|---|---|---|
| Editor | `1`, `2`, `3`, `4`, `5`, `6` | Eisen, Stahl, Seil, Haupttragseil, Schwerstahl, Hydraulik. Erneute Auswahl der Hydraulik wechselt zwischen Verkürzen und Verlängern. |
| Editor | `G` | Feines X/Y-Raster. Der Tiefenschritt bleibt gleich. |
| Editor bei verfügbarer Hydraulik | `J`, dann Klick | Gelenkwerkzeug umschalten. Normalen Knoten als lösbare Verbindung markieren oder zurücksetzen, bei aktiver Spiegelung auch den Gegenpunkt. |
| Erweitert | Taste unter `Esc` auf US-Belegung, `Tab` | Deckmodus für Eisen/Stahl, dünne Stäbe für die drei Metallfamilien. |
| Kamera | `WASD`, `Q/Z`, Rad | Verschieben, näher/weiter. Standardmäßig ist `W` nach oben und `Q` näher. `F5` wechselt die Zuordnung für Höhe und Distanz. |
| Kamera | Pfeile oder `Shift+WASD`, `Strg` | Schwenken, Bewegungen beschleunigen. `E` neutralisiert die Winkel, `Shift+E` setzt auch den Blickmittelpunkt zurück. |
| Simulation | `1`, `2` bis `7` laut Anleitung, `X` | Übersicht oder mit einem Fahrzeug mitfahren, Fahrzeugansicht innen/außen umschalten. Das Kameramenü hat Platz für bis zu sieben Fahrzeuge. Auch die Maximalwertansicht hat eine X-Belegung. |
| Simulation | `P`, `F`, `L` | Pause, vierfache oder Viertelgeschwindigkeit. Beide Geschwindigkeitsoptionen zusammen ergeben rechnerisch wieder Normaltempo. |
| Simulation | `R`, Max-Schalter | Auslastung einblenden, zwischen aktueller und maximaler Belastung wechseln. |
| Spielwiese, abhängig vom Modus | `M`, `8/9`, `0`, `K`, `U` | Manuelle Phasen, Hydraulik öffnen/schließen, weiterschalten, Beben, Fahrzeugsteuerung. Bei manueller Fahrt Gas/Bremse/Lenkung über `W/S/A/D`. |

Der Kamerafokus ist im Editor anfangs etwa 40 m über der Fahrbahn, Distanz 80 m. Die Referenz begrenzt die Distanz auf 10–500 m und die beiden Winkel auf jeweils ±1 rad. Bei 50 Steuerschritten pro Sekunde ergeben die normalen Inkremente ungefähr 37,5 m/s vertikal und horizontal, 50 m/s für Distanzänderungen und 0,75 rad/s Drehung. `Strg` verdoppelt die drei Werte für Höhe, Distanz und Drehung. Horizontal steigt die Bewegung bei `Strg` oder gedrückter linker Maustaste auf 150 m/s. Randscrollen hängt von Mausfang und Fenstermodus ab.

**Entwurf.** Aktive Werkzeugaktion, Blickrichtung und Tiefe getrennt steuern. Eine jederzeit erreichbare orthogonale Seitenansicht, Zoomen zum Cursor, Ziehen mit mittlerer Taste, frei belegbare Shortcuts und ein anklickbares Tiefenschema ergänzen. Beim Drehen bleibt das Raster in der Welt fixiert. Bewegung ändert keine Auswahl. Keine doppelte Belegung von Max und Außenkamera übernehmen.

## Rückmeldung im Moment der Entscheidung

| Moment | Information der Referenz | Entwurf für ein modernes Spiel |
|---|---|---|
| Vor dem Platzieren | Vorschau des resultierenden Entwurfs, Gesamtpreis, positive Mehrkosten, Budget und Bestände | Mehrpreis, verbleibendes Geld und Zahl der tatsächlich neuen Stäbe am Cursor. Gültigkeit zusätzlich durch Kontur oder Symbol. |
| Beim Bauen | Kurzes akustisches Signal beim Setzen oder Entfernen, hervorstechende markierte Gelenke | Eigene kurze Sounds. Unterschiede zwischen Haltepunkt, lösbarem Gelenk und freiem Punkt auch durch Form darstellen. |
| Unter Last | Verformung, Zeit, aktuelle Phase, Bruchzähler, Auslastung pro sichtbarem Stab | Kamera bleibt ruhig. Bei Auswahl Zug oder Druck, aktuelle und höchste Auslastung, zugehörige Phase und Zeitpunkt anzeigen. |
| Beim Versagen | Materialabhängiger Bruchton, abfallende Teile, Verkehr kann weiterlaufen | Ersten Riss mit Zeitmarke und Position festhalten. Optional 1 s vor den Riss zurückspringen. Kein erzwungener Abbruch beim ersten Schaden. |
| Öffnen und Schließen | Antriebsgeräusch während der Bewegung und eigenes Einrastsignal | Resthub und Abstand noch offener Gelenke visualisieren. Wenn die Brücke optisch geschlossen wirkt, die blockierende Stelle direkt zeigen. |
| Nach Erfolg | Nächste Aufgabe verfügbar | Kosten und Restbudget mit eigenem Bestwert vergleichen. „Weiter“ und „Günstiger bauen“ gleich gut erreichbar halten. |

Die Lastfarben sind im untersuchten Renderer richtungsabhängig. Grün ist entlastet, **Rot bedeutet Druck, Blau bedeutet Zug**. Bei gleicher Spitzenhöhe bleibt das zuerst gespeicherte Vorzeichen erhalten. Das Handbuch vereinfacht diesen Punkt. Für Barrierefreiheit zusätzlich Muster oder Symbole und Prozentangaben nutzen. [Rechnung und Grenzfälle](03-physik.md).
