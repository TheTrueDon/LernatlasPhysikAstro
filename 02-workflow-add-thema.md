Du ergänzt neue Themen in den **Quelldateien**. `build.py` erzeugt daraus die Themenseite, die Navigation und die „Teste dich“-Seiten. Die HTML-Dateien im Ordner `website/` sind das Ergebnis dieses Builds.

### Wenn das Thema schon im Katalog steht

Für **„Transformator und Stromübertragung“** sind der Menüeintrag und der leere XML-Pool bereits vorhanden. Für ein fertiges Lernmodul sind drei Schritte nötig:

1. **`inhalte/module.json` ergänzen.** Unter der vorhandenen Themen-ID `transformator` kommen Lernziel, Hefteintrag, Skizzenbeschreibung, Protokoll und Sachstrukturdiagramm hinzu. Das Diagramm ist der Lernzettel.
2. **Animation und Aufgaben ergänzen.** Das neue Modell kommt in `assets/atlas.js`, seine Modell-ID in die Prüfung in `build.py`. Die Datei `aufgaben/transformator.xml` erhält die Aufgaben mit Hinweisen, Musterlösungen und bei Zahlenaufgaben einer Toleranz.
3. **Website neu erzeugen.** Im Ordner `Lernatlas` einmal `python3 build.py` ausführen. Danach `website/index.html` öffnen. Der Einzeltest und der Test des gesamten Themengebiets übernehmen die neuen Aufgaben automatisch.

### Wenn das Thema noch fehlt

Zuerst eine eindeutige Themen-ID in `inhalte/themen.json` anlegen, sie in `inhalte/katalog.json` dem passenden Themengebiet zuordnen und `aufgaben/<themen-id>.xml` anlegen. Danach läuft es wie oben. Wird dieselbe Themen-ID in mehreren Klassen verlinkt, verwenden diese überall denselben Inhalt und Aufgabenpool. Für unterschiedliche Anforderungen kannst du eigene IDs vergeben.

### Darstellung von Kraftpfeilen

In jeder Abbildung und Animation mit Kraftpfeilen beginnt **jeder Kraftpfeil an einem markierten Angriffspunkt** (Punkt). Ist kein anderer Angriffspunkt angegeben, liegt der Punkt im Schwerpunkt des Körpers; bei symmetrischen Körpern ist das in der Regel die Mitte. Beschrifte Pfeile direkt am Pfeil. Wenn mehrere Beschriftungen die Darstellung unübersichtlich machen, steht nur das Formelzeichen am jeweiligen Pfeil; die Zahlenwerte kommen in eine gut lesbare Legende. Pfeile dürfen nicht ohne sichtbaren Angriffspunkt beginnen.

### So gibst du es an dein GPT-Projekt

Hinterlege den **aktuellen Quellstand** mit `SEITENSTRUKTUR.md`, `build.py` und den Ordnern `inhalte/`, `aufgaben/`, `assets/` und `vorlagen/`. Der generierte Ordner `website/` ist für die Weiterarbeit entbehrlich. Für einen vollständigen Build braucht das Projekt auch die XML-Dateien der übrigen Themen, einschließlich der leeren Pools.

Als Auftrag kannst du zum Beispiel schreiben:

> Baue den vorhandenen Eintrag „Transformator und Stromübertragung“ für Gymnasium 9/10 aus. Folge `SEITENSTRUKTUR.md` und verwende die vorhandene Themen-ID. Ergänze einen Hefteintrag zum Transformatorgesetz, eine beschriftete Skizze, eine Animation mit frei wählbaren Windungszahlen, ein Messprotokoll, ein Sachstrukturdiagramm und sechs XML-Aufgaben mit Musterlösungen. Prüfe den Build und gib mir das aktualisierte Projekt als ZIP zurück.

Dieses ZIP ist dann der **Ausgangspunkt für die nächste Erweiterung**. So bleiben Katalog, Inhalte und Aufgabenpools auf demselben Stand.
