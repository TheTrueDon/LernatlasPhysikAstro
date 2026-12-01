# Seitenstruktur für neue Lernmodule

## Navigation und Daten

| Datei | Zuständigkeit |
|---|---|
| `inhalte/katalog.json` | Schulformen, Klassenstufen, Lehrplanprofile, Themengebiete, Reihenfolge und Quellen |
| `inhalte/themen.json` | Stabile Themen-ID, Titel und Fach |
| `inhalte/module.json` | Fertig ausgearbeitete Lernmodule |
| `aufgaben/<themen-id>.xml` | Ein Pool pro Thema. Die ID entspricht dem Dateinamen ohne Endung |
| `assets/atlas.js` | Interaktive Modelle, gesamter Testbereich und Protokollexport |
| `assets/design.css` | Gemeinsame Farben, Typografie, Karten und Formularfelder |
| `website/` | Erzeugte Unterseiten und sämtliche Dateien für die Veröffentlichung |

Pfad zum Lernmodul: `website/<schulform>/<klasse>/<gebiet>/themen/<themen-id>.html`. Der Test zum Einzelthema liegt im gleichen Gebiet unter `teste-dich/<themen-id>.html`, der Gebietstest unter `teste-dich/index.html`. Eine Themen-ID aus Kleinbuchstaben, Ziffern und Bindestrichen wird über mehrere Kontexte wiederverwendet. Wenn sich Anforderungen oder Inhalt wesentlich unterscheiden, lege eine eigene ID an.

Neue Zuordnungen erhalten einen Lehrplanbezug in `katalog.json`. Bei gemeinsamem Rahmen etwa 7/8 oder 9/10 wird die Navigation als Orientierung gekennzeichnet. Astroinhalte im Doppelfach und im eigenständigen Astronomiekurs lassen sich getrennt verorten. Ergänze neue Einträge in `startmodule` nur, wenn du sie auf der Startseite zeigen möchtest.

## Aufbau eines Lernmoduls

1. **Lernziel** als überprüfbare Handlung. Beispiel „Berechne die Dichte aus Masse und Volumen.“
2. **Hefteintrag** mit Begriffen, Modellannahmen, Formelzeichen, Einheiten und einem kurzen Beispiel.
3. **Skizze** mit beschriebenen Achsen, Größen und Legende. Sie erklärt eine Momentaufnahme des Modells.
4. **Animation** mit einer gezielten Beobachtungsfrage. Regler brauchen eine Bezeichnung, Einheit und sinnvolle Grenzen. Ermögliche Pause, Neuanfang und Untersuchung einer festen Phase.
5. **Protokoll** mit Arbeitsschritten, Messgrößen oder Beobachtungsauftrag sowie Auswertungsfrage. Bei Simulationen die Modellannahmen benennen.
6. **Lernzettel** als Sachstrukturdiagramm. Ordne die Kästen so, dass fachliche Beziehungen erkennbar sind. Formuliere in jedem aufklappbaren Kasten den Zusammenhang. Eine bloße Wortliste reicht nicht.
7. **Teste dich** mit Aufgaben verschiedener Niveaus, exakten Einheiten, sinnvoller Toleranz und Musterlösungen.

In `vorlagen/lernmodul.json` steht die Objektstruktur für `inhalte/module.json`. Die Einträge `heft` und `diagramm` enthalten Paare aus Titel und Erklärung. `protokoll` ist eine Liste von Schritten. Ein Eintrag unter `modell` verweist auf `models` in `assets/atlas.js`. Ein neues Modell braucht Reglergrenzen, Anfangswert, eine Skizzenphase und eine Zeichenfunktion `draw(ctx, width, height, phase, parameter)`. Die Phase liegt zwischen 0 und 1. Die Funktion liefert eine kurze Textbeschreibung der sichtbaren Werte. Ergänze den neuen Modellnamen auch in der Modellprüfung von `build.py`.

### Darstellung von Kraftpfeilen

In jeder Abbildung und Animation mit Kraftpfeilen beginnt **jeder Kraftpfeil an einem markierten Angriffspunkt** (Punkt). Ist kein anderer Angriffspunkt angegeben, liegt der Punkt im Schwerpunkt des Körpers; bei symmetrischen Körpern ist das in der Regel die Mitte. Beschrifte Pfeile direkt am Pfeil. Wenn mehrere Beschriftungen die Darstellung unübersichtlich machen, steht nur das Formelzeichen am jeweiligen Pfeil; die Zahlenwerte kommen in eine gut lesbare Legende. Pfeile dürfen nicht ohne sichtbaren Angriffspunkt beginnen.

## XML-Aufgabenpools

Die Datei `vorlagen/aufgabenpool.xml` zeigt alle drei Typen. XML bleibt die bearbeitbare Quelle. Jede Aufgabe enthält eine eindeutige `id`, einen `typ`, ein `niveau`, einen Fragetext und eine Musterlösung. Ein optionales `hinweis`-Element erscheint als Klappfeld.

| Typ | Antwort | Prüfung |
|---|---|---|
| `auswahl` | Mindestens zwei `option`-Elemente, genau eines mit `richtig="ja"` | Automatischer Vergleich |
| `zahl` | `ergebnis` mit `wert`, `toleranz` und `einheit` | Berechnet die absolute Differenz. Eingabe mit Komma oder Punkt |
| `freitext` | Freitextfeld | Vergleich mit Musterlösung |

Niveaus sind `basis`, `standard` oder `vertiefung`. Verwende Dezimalpunkte in Zahlenattributen. Setze HTML-unabhängigen Klartext ein, etwa „m/s²“. Schreibe XML-Sonderzeichen als Entitäten, wenn sie im Text gebraucht werden. Die Lösung erklärt bei Rechnungen den Ansatz und die Einheit. Leere Pools bestehen aus dem Wurzelelement und zeigen einen Hinweis im Browser.

## Abschlussprüfung

Starte den Build und öffne einen Themenpfad ab Startseite. Prüfe Skizze und Animation mit zwei Reglereinstellungen. Teste mindestens eine richtige und eine falsche Antwort sowie das Öffnen der Musterlösung. Prüfe auch den Test des ganzen Themengebiets und ob die Navigation ins richtige Lernmodul zurückführt.
