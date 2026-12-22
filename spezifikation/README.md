# Spielspezifikation für ein modernes Brückenbauspiel

## Executive Summary

Das Spiel lebt von einer kurzen Schleife. **Eine Idee mit wenigen Klicks bauen, den Lastweg beobachten, die erste Schwachstelle finden und genau dort nachbessern.** Der Spieler zeichnet zunächst eine Seitenansicht. Die Konstruktion trägt, schwingt und bricht in drei Dimensionen. Das Budget macht aus der Frage „Hält das?“ die zweite Frage „Geht das auch leichter oder billiger?“.

Drei Entscheidungen prägen das Spielgefühl besonders.

1. **Ein Strich baut beide Seiten.** Spiegelung, Traversen, Fahrbahnen, Einrasten und Preisvorschau gehören bereits in den ersten Prototyp. Die Tiefenebenen darf man später einzeln bearbeiten.
2. **Der Entwurf bleibt erhalten.** Schon die leere Brücke bewegt sich. Der Spieler entscheidet, wann der Verkehr startet. Der erste Riss, die größte Auslastung und der Erfolg der Überfahrt sind getrennte Ereignisse. Eine einzige Aktion führt immer zum unbeschädigten Entwurf zurück.
3. **Die Tragfähigkeit hängt am Rechenverfahren.** Ein fester Schritt von 20 ms, 32 aufeinander abgestimmte Korrekturrunden, unterschiedliche Materialrhythmen und eine begrenzte Rückwirkung der Räder bestimmen die Schwierigkeit. Änderungen daran gemeinsam mit den Budgets prüfen.

Die Beschreibung beruht auf der lokalen Linux-Fassung von *Bridge Construction Set*. Ausgewertet wurden 40 Paketaufgaben, vier Tutorialvorlagen und 16 Fahrzeugparametersätze. Die sechs hier vorgeschlagenen Spielaufgaben sind neu entworfen. Ihre Prüflösungen bestehen den numerischen Test bei drei Startzeiten. Die Benutzeroberfläche wurde anhand der Bedienunterlagen und Programmabläufe rekonstruiert. Ein grafischer Durchlauf und Spieltests mit Menschen stehen aus.

**Für die Übergabe** den gesamten Ordner `spezifikation/` in einen leeren Arbeitsbereich kopieren. Alle Spielregeln, Prüfungen und Beispiele können anhand dieser Texte unabhängig umgesetzt werden. Die Originalinstallation wird für die Entwicklung nicht benötigt.

## Lesepfade

| Kapitel | Entscheidung, die sich damit treffen lässt |
|---|---|
| [01 · Bedienung](01-bedienung.md) | Was passiert bei jedem Klick, Moduswechsel, Test, Abbruch und erneuten Versuch? |
| [02 · Bausystem](02-bausystem.md) | Welche Punkte und Kanten entstehen, welche sind erlaubt und wie viel kosten sie? |
| [03 · Physik des Tragwerks](03-physik.md) | Wie entsteht aus dem Entwurf ein bewegliches Netz, wann reißt etwas und wo weicht das von realer Mechanik ab? |
| [04 · Verkehr und Phasen](04-verkehr-und-phasen.md) | Wie belasten Räder und Wagen das Deck, wie funktionieren Hub, Passage, Verriegelung und Sieg? |
| [05 · Leveldesign und Balancing](05-leveldesign.md) | Welche Schwierigkeit ergibt sich aus der Kombination von Gelände, Werkzeugen, Verkehr und Budget? |
| [06 · Abnahme und Kalibrierung](06-abnahme.md) | Welche Kosten, Wege, Bruchzeiten und Durchbiegungen soll eine unabhängige Umsetzung erreichen? Enthält einen JSON-Prüfdatensatz. |
| [07 · Sechs eigene Aufgaben](07-eigene-aufgaben.md) | Welche neuen Aufgaben kann man sofort bauen und wie erkennt man, ob sie lösbar sind? |

**Referenz** bezeichnet rekonstruierte Regeln der untersuchten Fassung. **Messwerte** beziehen sich auf die jeweils beschriebenen Versuchsbedingungen. **Folgerungen** erklären das beobachtete Verhalten. **Entwurf** kennzeichnet bewusste Empfehlungen für ein neues Spiel. Ab hier beschreibt dieses Kapitel den Entwurf.

## Arbeitsauftrag für den Implementierungsagenten

> Entwickle ein eigenständiges, modernes Brückenbauspiel. Verwende die beschriebenen Spielregeln und Messfälle als Verhaltensziele. Erstelle eigenen Programmcode, eigene Aufgaben, Landschaften, Fahrzeugformen, Texte, Sounds und eine eigene visuelle Sprache. Verwende ausschließlich die übergebenen Dokumente und selbst erstellte oder für das Projekt freigegebene Ressourcen. Beginne mit „Kurze Schlucht“. Lass den Spieler eine Fahrbahn bauen, den Einsturz verstehen, die Brücke verbessern und die Überfahrt bestehen. Prüfe die Messfälle automatisch und dokumentiere bewusste Abweichungen mitsamt ihrer Wirkung auf die Schwierigkeit. Erweitere danach um Lastzüge, Seile, bewegliche Brücken und mehrere Spuren.

Originale Levelanordnungen, Karten, Texte, Modelle, Bildschirme, Audiodateien, Markenauftritt und Programmteile gehören nicht in die neue Produktion. Die Prüflösungen in Kapitel 07 sind Entwicklungshilfen. Im normalen Spiel bleiben sie verborgen. Für neue Aufgaben ist jede zulässige, erfolgreiche Konstruktion anzuerkennen.

## Erste spielbare Minute

1. **Blick auf die Aufgabe.** Zwei Ufer, eine 30 m breite Lücke, je ein gut erkennbares Auflagerpaar. Ein Fahrzeugsymbol zeigt die geplante Fahrtrichtung. Budget 4200. Nur Eisen ist aktiv.
2. **Erster Versuch.** Mit Klicks bei X = 0, 10, 20 und 30 auf Höhe der Zufahrt eine zusammenhängende Straße setzen. Preis 900, drei Flächen. In der Vorschau ist die zweite Seite schon erkennbar. Ein Schritt zurück entfernt das zuletzt gebaute ganze Feld.
3. **Ursache erkennen.** Die Simulation starten. Bei Tick 23, nach 0,46 s, reißt bereits ein Teil der leeren Konstruktion. Die Anzeige markiert den Ort. Der erste Hinweis lenkt den Blick auf die frei beweglichen Feldgrenzen. Ein Zeitlupenlauf macht den Ablauf nachvollziehbar.
4. **Eine Hypothese prüfen.** Zurück zum Bau. Über jeder Feldmitte eine 10 m hohe Spitze mit beiden unteren Enden verbinden. Die drei Spitzen miteinander verbinden. Ein schräger Blick zeigt die automatisch entstandenen Querverbände. Gesamtpreis 2770.
5. **Erfolg und zweite Motivation.** Die leere Brücke fängt sich. Verkehr freigeben. Bei zwei Sekunden Vorlauf erreicht der Pkw nach insgesamt 12,7 s sein Ziel. Die Anzeige behält rund 50 % Spitzenlast. 1430 sind übrig. Jetzt kann der Spieler eine günstigere Variante suchen oder zur nächsten Aufgabe wechseln.

Bei den Zeitangaben handelt es sich um Simulationszeit. Bauzeit und Bediengeschwindigkeit bleiben frei. Die Beherrschung einer bestimmten Klickfolge ist keine Erfolgsbedingung.

## Technische Trennung und Datenverträge

Eine moderne 3D-Engine kann Eingabe, Darstellung, Ton und Plattformanbindung übernehmen. Die gewertete Physik sollte auch als Bibliothek ohne Fenster laufen. Vorschau, finaler Bau und automatisierte Prüfungen benutzen jeweils dieselben Bau- und Kostenregeln. So lässt sich zum Beispiel eine unlösbare Aufgabe schon vor der grafischen Ausarbeitung erkennen.

| Datensatz | Mindestinhalt | Lebensdauer und Invarianten |
|---|---|---|
| Aufgabe | ID, Version, Höhenfeld, Wasserhöhe, Wind und Strömung, Auflager, Budget, Materialvorräte, Fahrzeuggruppen, geordnete Phasen | Während der Wertung unveränderlich. Belastungsrelevante Geometrie getrennt von Dekoration speichern. |
| Fahrzeuggruppe | Klasse, Wagenfolge, Startposition, Orientierung, Route, aktive Phasen | Beim Einsatz neu instanziieren. Eigene Fahrzeugdaten in einer versionierten Tabelle führen. |
| Entwurf | Knoten mit ID, Position und Typ, Kanten mit beiden IDs, Material, Stärke und Funktion, Deckflächen mit vier Knoten und gemeinsamen Kanten, markierte Trennstellen | Einzige Quelle für Preis und Bauzustand. Festlager gehören zur Aufgabe. Physikalische Hilfsknoten gehören zur Laufzeit. |
| Bearbeitungsaktion | Eingabe, gültige Änderungen an Knoten, Kanten und Flächen, Gegenoperation, Preis- und Bestandsänderung | Ein Klick ergibt eine rücknehmbare Änderung. Ungültige Vorschauen verwerfen. Nach Undo eine neue Verzweigung erlauben. |
| Simulation | Kopie des Entwurfs, Massen, Bewegungen, Abstandsbedingungen, Kontaktflächen, Zuordnung zu Entwurfsteilen, Fahrzeuge, Tick, Phase, Gelenkpaare, Zufallszustand | Bei jedem Start neu erzeugen. Innerhalb des Tests über Phasenwechsel hinweg weiterführen. |
| Ereignisse | Tick, Phase, Ursache, betroffene IDs, Auslastung mit Vorzeichen, erster Bruch, Wegpunkt und Testergebnis | Für Wiederholung und Diagnose lesbar. Keine Rückwirkung von Darstellung oder Ton auf das Ergebnis. |
| Profil | Letzter Entwurf, günstigster Erfolg, abgeschlossene Aufgaben, Einstellungen | Nach Aufgabe und Version trennen. Experimentiermodus separat führen. |

### Zeit, Koordinaten und Wiederholbarkeit

- Lokale Meterkoordinaten verwenden. X verläuft entlang der üblichen Überfahrt, Y nach oben, Z zur Startkamera. Der Ursprung liegt in den Beispielen auf der Straßenachse am linken Ufer. Für physikalische Formeln werden Bewegungen in Metern pro **20-ms-Tick** angegeben. Eine Engine mit Metern pro Sekunde muss an der Schnittstelle umrechnen.
- Pro Bild verstrichene Spielzeit sammeln. Solange mindestens 20 ms vorliegen, einen ganzen Tick ausführen. Dazwischen nur die Darstellung interpolieren. Zeitlupe und Zeitraffer ändern die Menge angesammelter Spielzeit. Eingaben an definierten Tickgrenzen verarbeiten.
- Stabile IDs und eine eindeutige Reihenfolge für Kontakte, Summen, Löschungen und Ereignisse verwenden. Die 32 Korrekturrunden lesen jeweils einen gemeinsamen Stand. Bei Parallelisierung die Summationsreihenfolge festlegen.
- Für eine Wiederholung Aufgaben- und Solverversion, Entwurf, Starttick, Zufallsstartwert und weitere Eingaben mit Ticknummer speichern. Für den Rücksprung zum ersten Schaden kurze Zustandsaufzeichnungen oder eine erneute Berechnung verwenden. Nach Änderungen des Solvers alte Rekorde kenntlich machen.
- Eine löschbare Zuordnung von physikalischen Verbindungen zu gezeichneten Bauteilen mitführen. So kann die Anzeige etwa einen internen Deckbruch auf dem richtigen Feld markieren. Neu erzeugte Trümmer dürfen niemals als zusätzliche Kaufpositionen auftreten.

## Reihenfolge der Umsetzung und Freigabe

| Schritt | Spielbarer Umfang | Nachweis vor dem nächsten Schritt |
|---|---|---|
| 1 · Zeichnen | Seitenansicht, Eisen, Raster, Paare, Deck, Preis, Undo und erneutes Bauen | Rahmen kostet 442, 20-m-Deck 600. Vorschau und Bestätigung ergeben denselben Graphen. |
| 2 · Eigengewicht | Netzaufbau, fester Takt, Druck/Zug, erste Bruchstelle, Rückkehr zum Entwurf | Der freie Flügel dreht sich. Ein blankes 45-m-Deck reißt an Tick 26. Die dreieckige 30-m-Brücke hält. |
| 3 · Überfahrt | Radkontakt, Pkw, Lok und Wagen, Zielauswertung, Wiederholung, Speichern | Aufgaben 1 und 2 aus Kapitel 07 bestehen. Bei 60 m scheitert die 15 m hohe Eisenvariante am Zug. Die 17,5 m hohe hält. |
| 4 · Mehrere Lastpfade | Seilketten, Kontingente, Wind, Rückfahrt, vereinfachte Aufgabenerstellung | Aufgabe 3 hält in beiden Richtungen. Der Windvergleich aus Kapitel 06 trennt zwei sonst gleiche Entwürfe. |
| 5 · Bewegliche Teile | Schiff, getrennte Knoten, variable Antriebslängen, Verriegelung | Aufgabe 4 besteht in beiden Öffnungsrichtungen. Ohne markierte Trennung reißt sie beim Öffnen. |
| 6 · Räumlicher Ausbau | Frei wählbare Ebenen, gemeinsam genutzte Kanten, Tragkurven, gleichzeitiger Verkehr | Aufgaben 5 und 6 bestehen. Gegenproben mit fehlender Aussteifung oder geändertem Seilverlauf liefern die erwarteten Unterschiede. |
| 7 · Kampagne | Eigene Inhalte, gestufte Hinweise, Preisrekorde, Zugänglichkeit, Freigabeprüfung | Mehrere Personen können nach einem Fehlschlag dessen Ursache zeigen und eine Änderung ausprobieren. Budgets anhand ihrer Versuche nachjustieren. |

Die numerischen Grenzen stehen in [Kapitel 06](06-abnahme.md). Für ein gutes Spielgefühl ist zusätzlich entscheidend, ob Spieler eine Wirkung ihrer Änderung wahrnehmen. Wenn ein höheres Fachwerk rechnerisch hilft, die Anzeige aber erst am Ende ein grünes Häkchen zeigt, fehlt der wichtigste Teil des Lernvorgangs.
