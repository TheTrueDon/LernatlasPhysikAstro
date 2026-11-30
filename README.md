# Lernatlas Physik & Astronomie

Ein modularer, deutschsprachiger Lernatlas für den Physik- und Astronomieunterricht. Der aktuelle Schwerpunkt liegt auf Thüringen: Die Inhalte sind nach Schulformen und Klassenstufen gegliedert und werden schrittweise um Lerntexte, Skizzen, Animationen, Versuchsprotokolle, Aufgaben und Sachstrukturdiagramme ergänzt.

## Projektstand

Das Repository enthält das vollständige Starterpaket als ZIP. Entpacke die Datei lokal; die bearbeitbare Projektstruktur liegt danach im Ordner `Lernatlas/`. Die Checkliste und der Ablauf zum Ergänzen neuer Themen liegen im Repository-Hauptverzeichnis.

- [Lehrplan-Themencheckliste 2026/27](03-Lernatlas_Themencheckliste_Lehrplan_2026-27.md)
- [Workflow: ein Thema ergänzen](02-workflow-add-thema.md)
- [Ausgangspaket als ZIP](01-Lernatlas_Thueringen_Starterpaket.zip)

Die Checkliste unterscheidet den neuen gemeinsamen Themenrahmen Physik und Astronomie, ältere Übergangsprofile sowie die Qualifikationsphase. Jahrgangszuordnungen, die der Lehrplan nicht verbindlich festlegt, sind als schulische Planung gekennzeichnet.

## Schnellstart

Voraussetzung ist Python 3. Im Projektordner:

```bash
cd Lernatlas
python3 build.py
```

Der Build erzeugt die Website in `Lernatlas/website/`. Zum lokalen Ansehen kann `Lernatlas/website/index.html` direkt im Browser geöffnet werden. Für eine Bearbeitung sollte immer vom aktuellen Quellstand ausgegangen werden; Änderungen an generierten HTML-Seiten werden beim nächsten Build überschrieben.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `Lernatlas/inhalte/katalog.json` | Schulformen, Klassenstufen, Themengebiete und Navigation |
| `Lernatlas/inhalte/themen.json` | Themen-IDs und grundlegende Metadaten |
| `Lernatlas/inhalte/module.json` | Lernziele, Hefteinträge, Skizzen, Protokolle und Sachstrukturdiagramme |
| `Lernatlas/aufgaben/` | Aufgabenpools als XML mit Hinweisen und Lösungen |
| `Lernatlas/assets/` | Gemeinsames Design und interaktive Animationen |
| `Lernatlas/vorlagen/` | Vorlagen für Lernmodule und Aufgabenpools |
| `Lernatlas/build.py` | Baut Themenseiten, Navigation und Selbsttests |
| `Lernatlas/website/` | Generierte, lokal anzeigbare Website |
| `Lernatlas/SEITENSTRUKTUR.md` | Vorgaben für Aufbau und Gestaltung einer Themenseite |

## Ein neues Thema ergänzen

1. Prüfen, ob das Thema bereits eine passende ID in `inhalte/themen.json` und einen Eintrag in `inhalte/katalog.json` hat.
2. Lerninhalte in `inhalte/module.json` ergänzen: Lernziel, Hefteintrag, Skizze, Protokoll und Sachstrukturdiagramm.
3. Animation in `assets/atlas.js` ergänzen, falls sie zum Thema passt; Modell-ID bei Bedarf in `build.py` zulassen.
4. Aufgaben mit Hinweisen und Musterlösungen in `aufgaben/<themen-id>.xml` eintragen.
5. Mit `python3 build.py` die Website neu erzeugen und Navigation sowie Seiten prüfen.
6. Den Themenstatus in der Checkliste aktualisieren, sobald das Modul vollständig ausgearbeitet und erreichbar ist.

Die ausführliche Schritt-für-Schritt-Anleitung steht in [`02-workflow-add-thema.md`](02-workflow-add-thema.md). Für Seitenaufbau und Mindestbestandteile gilt [`Lernatlas/SEITENSTRUKTUR.md`](Lernatlas/SEITENSTRUKTUR.md).

## Inhalte und Lizenz

Die Lehrplan-Checkliste beschreibt den Geltungsbereich der Inhalte und kennzeichnet Übergangs- und Planungszuordnungen. Bitte vor der Übernahme in den Unterricht die jeweils geltende Lehrplanfassung und schulinterne Planung berücksichtigen.

Die vorhandene `LICENSE` im Repository gilt für die darunter fallenden Dateien. Für neu hinzugefügte Materialien sind Urheberrecht und Quellenangaben vor der Veröffentlichung zu klären.
