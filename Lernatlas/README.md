# Lernatlas Thüringen

Öffne **website/index.html** direkt im Browser. Die Startseite, Lernmodule und Tests funktionieren lokal ohne Server. Der Ordner `website/` enthält alle Dateien, die ein statischer Webserver benötigt. Für eine Online-Veröffentlichung lade den kompletten Ordner auf dein Hosting. Beim Kopieren müssen `assets/` und sämtliche Unterordner erhalten bleiben.

## Inhalt und Navigation

Regelschule Klasse 7–10 und Gymnasium Klasse 7–12. Der Weg führt von der Schulform über die Klassenstufe zum Themengebiet und zu den einzelnen Lernmodulen. Testseiten gibt es pro Thema und gebündelt pro Themengebiet. Die vier fertigen Beispiele behandeln Dichte, Mondphasen, den waagerechten Wurf und die Keplerschen Gesetze.

Der Katalog orientiert sich am Schuljahr 2026/27. Der neue Rahmen in Klasse 7 und die bisherigen Rahmen für die übrigen Jahrgänge sind sichtbar gekennzeichnet. Der Prototyp ist ein redaktioneller Startkatalog. Bei Doppeljahrgängen teilen sich zwei Klassen einen Themenrahmen. Vor Erweiterungen sind genaue Klassenbindung, Anspruchsniveau und Lehrplanfassung anhand der Quellen zu prüfen. Themen in Vorbereitung haben jeweils eine leere gültige XML-Datei.

## Im ChatGPT-Projekt weiterarbeiten

Den ZIP-Ordner entpacken. Gib einem neuen Projekt mindestens **SEITENSTRUKTUR.md**, **inhalte/katalog.json**, **inhalte/themen.json**, **inhalte/module.json**, **build.py**, **assets/atlas.js**, **assets/design.css** und **vorlagen/aufgabenpool.xml**. Für Änderungen an einem vorhandenen Thema zusätzlich dessen XML-Datei unter `aufgaben/` mitgeben. Das ZIP enthält den ganzen Projektstand einschließlich der fertigen Website.

Beispielauftrag für das Projekt:

> Ergänze das Thema „Transformator und Stromübertragung“ für Gymnasium 9/10. Verwende SEITENSTRUKTUR.md. Erstelle Hefteintrag, beschriftete Skizze, steuerbares Modell, Versuchsprotokoll, Sachstrukturdiagramm und einen XML-Pool mit Musterlösungen. Gib die vollständigen geänderten Dateien zurück und prüfe den Build.

## Neu bauen

Mit Python 3 und ohne Zusatzpakete aus dem Projektordner:

```sh
python3 build.py
```

Bearbeite die Quellen in `inhalte/`, `aufgaben/` oder `assets/`. Der Build kopiert die Aufgabenpools und bettet ihren Text in die Testseiten ein, sodass auch `file://` funktioniert. Nach dem Umbau oder Entfernen von Routen den generierten Ordner `website/` vor dem Neubau leeren, damit keine alten Seiten liegen bleiben.

Die Tests sind für die Selbstkontrolle gedacht. Die Musterlösungen stehen im ausgelieferten XML. Protokolleingaben werden nicht übertragen. Das Formular bietet einen Export als Textdatei.
