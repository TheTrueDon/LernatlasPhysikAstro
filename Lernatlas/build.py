"""Build the static portal from the catalogue, modules, and XML pools."""
from collections import Counter
from html import escape
import json
from pathlib import Path
import re
import shutil
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "website"
catalog = json.loads((ROOT / "inhalte/katalog.json").read_text())
topics = json.loads((ROOT / "inhalte/themen.json").read_text())
modules = json.loads((ROOT / "inhalte/module.json").read_text())
schools = catalog["schulformen"]
groups = catalog["gruppen"]
profiles = catalog["profile"]
subjects = {"physik":"Physik", "astronomie":"Astronomie", "physik-astronomie":"Physik und Astronomie"}

def esc(value):
    return escape(str(value), quote=True)

def link(url, label):
    return f'<a href="{esc(url)}">{esc(label)}</a>'

def card(url, title, subtitle):
    return f'<a class="card" href="{esc(url)}"><strong>{esc(title)}</strong><span>{esc(subtitle)}</span></a>'

def cards(content):
    return '<div class="cards">' + ''.join(content) + '</div>'

def paragraph(value):
    return f'<p>{esc(value)}</p>'

def page(path, title, description, body, crumbs=(), section="Lernatlas Thüringen"):
    depth = "../" * path.count("/")
    trail = ' <span aria-hidden="true">/</span> '.join(
        [link(depth + "index.html", "Start")] +
        [link(depth + target, label) for target, label in crumbs] +
        [f'<span aria-current="page">{esc(title)}</span>']
    )
    html = f'''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · Lernatlas Thüringen</title><link rel="stylesheet" href="{depth}assets/design.css">
<script defer src="{depth}assets/atlas.js"></script></head>
<body><a class="skip" href="#inhalt">Zum Inhalt</a>
<header><div class="shell"><a class="brand" href="{depth}index.html">Lernatlas Thüringen</a><p class="kicker">{esc(section)}</p>
<h1>{esc(title)}</h1><p class="lede">{esc(description)}</p></div></header>
<main id="inhalt" class="shell"><nav class="crumb" aria-label="Brotkrümelnavigation">{trail}</nav>{body}
<footer>Physik und Astronomie · Schuljahr {esc(catalog["schuljahr"])} · {link(depth + "quellen.html", "Lehrplanbezug und Quellen")}</footer>
</main></body></html>'''
    target = OUT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8")

def read_pool(topic):
    path = ROOT / "aufgaben" / f"{topic}.xml"
    tree = ET.parse(path)
    root = tree.getroot()
    assert root.tag == "aufgabenpool" and root.attrib["thema"] == topic
    assert root.attrib["version"] == "1"
    count = Counter()
    seen = set()
    for task in root:
        assert task.tag == "aufgabe"
        key = task.attrib["id"]
        assert re.fullmatch("[a-z0-9-]+", key) and key not in seen
        seen.add(key)
        kind = task.attrib["typ"]
        assert kind in ("auswahl", "zahl", "freitext")
        assert task.attrib["niveau"] in ("basis", "standard", "vertiefung")
        assert task.findtext("frage", "").strip() and task.findtext("loesung", "").strip()
        if kind == "auswahl":
            options = task.findall("option")
            assert len(options) >= 2 and sum(o.get("richtig") == "ja" for o in options) == 1
            assert all(o.get("richtig") in ("ja", "nein") and (o.text or "").strip() for o in options)
        if kind == "zahl":
            result = task.find("ergebnis")
            assert result is not None and float(result.attrib["toleranz"]) >= 0
            float(result.attrib["wert"])
        count[kind] += 1
    return path.read_text(encoding="utf-8"), sum(count.values())

def topic_card(prefix, key):
    name, subject = topics[key]
    status = "Lernmodul verfügbar" if key in modules else "In Vorbereitung"
    return card(f"{prefix}/themen/{key}.html", name, f"{subjects[subject]} · {status}")

def module_body(key, module):
    heft = ''.join(f'<h3>{esc(title)}</h3>{paragraph(body)}' for title, body in module["heft"])
    protocol = ''.join(f'<li>{esc(step)}</li>' for step in module["protokoll"])
    example = module["beispiel"]
    solution = ''.join(f'<li>{esc(step)}</li>' for step in example["loesung"])
    shortcuts = ''.join(link("#" + anchor, label) for anchor, label in (
        ("heft","Hefteintrag"),("skizze","Skizze"),("animation","Animation"),
        ("protokoll","Protokoll"),("beispiel","Beispielaufgabe"),("lernzettel","Lernzettel")))
    return f'''<nav class="jump" aria-label="Abschnitte des Lernmoduls">{shortcuts}
    {link(f"../teste-dich/{key}.html","Teste dich")}</nav>
    <section id="heft"><h2>Hefteintrag</h2>{heft}</section>
    <section id="skizze"><h2>Skizze</h2>{paragraph(module["skizze"])}
    <canvas class="sketch" data-model="{module["modell"]}" role="img" aria-label="{esc(module["skizze"])}"></canvas></section>
    <section id="animation"><h2>Animation</h2>{paragraph(module["animation"])}
    <div class="sim" data-model="{module["modell"]}"></div>{paragraph(module["modellhinweis"])}</section>
    <section id="protokoll"><h2>Protokoll</h2><ol>{protocol}</ol>
    <div class="protocol" data-key="{key}"></div></section>
    <section id="beispiel"><h2>Beispielaufgabe mit Musterlösung</h2>
    {paragraph(example["aufgabe"])}<details class="solution"><summary>Musterlösung ansehen</summary><ol>{solution}</ol></details></section>
    <section id="lernzettel"><h2>Lernzettel · Sachstrukturdiagramm</h2>
    <p>Die Zusammenhänge sind zusätzlich auf einer eigenen Seite angeordnet und lassen sich dort einzeln aufklappen.</p>
    <p>{link(f"../sachstrukturdiagramme/{key}.html", "Sachstrukturdiagramm öffnen")}</p></section>'''

def diagram_body(key, module):
    nodes = []
    for index, item in enumerate(module["diagramm"]):
        style = " core" if index == len(module["diagramm"]) // 2 else ""
        nodes.append(f'''<details class="concept-node{style}">
        <summary><strong>{esc(item["titel"])}</strong><small>{esc(item["kurz"])}</small></summary>
        {paragraph(item["erklaerung"])}</details>''')
        if item.get("weiter"):
            nodes.append(f'<div class="edge" aria-label="{esc(item["weiter"])}"><span>{esc(item["weiter"])}</span></div>')
    return f'''<section><div class="diagram-controls"><p>Klicke auf einen Kasten, um die Erklärung zu öffnen.</p>
    <button class="secondary" type="button" data-diagram-toggle="{key}" aria-controls="diagramm-{key}" hidden>Alle Erklärungen öffnen</button></div>
    <div id="diagramm-{key}" class="map-flow" aria-label="Sachstrukturdiagramm zu {esc(topics[key][0])}">{''.join(nodes)}</div>
    <p class="muted">{link(f"../themen/{key}.html", "Zur Themenseite")}</p></section>'''

for key in modules:
    assert key in topics
    assert modules[key]["modell"] in {"dichte","mond","wurf","kepler","beobachten","messen","licht","spiegel-linsen","erde","raumfahrt","mechanische-energie","kraft"}
    assert modules[key]["beispiel"]["aufgabe"].strip()
    assert modules[key]["beispiel"]["loesung"]
    assert modules[key]["diagramm"] and all({"titel","kurz","erklaerung"} <= item.keys() for item in modules[key]["diagramm"])
for key in topics:
    assert re.fullmatch("[a-z0-9-]+", key), f"Ungültige Themen-ID: {key}"
    read_pool(key)
for group_title, subject, keys in groups.values():
    assert len(keys) == len(set(keys)), f"Doppeltes Thema in {group_title}"
    assert subject in subjects
    assert set(keys) <= topics.keys(), f"Unbekanntes Thema in {group_title}"
OUT.mkdir(exist_ok=True)
shutil.copytree(ROOT / "assets", OUT / "assets", dirs_exist_ok=True)
shutil.copytree(ROOT / "aufgaben", OUT / "aufgaben", dirs_exist_ok=True)
page("index.html", "Physik und Astronomie", "Hefteinträge, Skizzen, Animationen und Sachstrukturdiagramme für Thüringen.", 
     '<section><h2>Wähle deine Schulform</h2>' + cards(card(f"{s}/index.html", v["titel"], v["kurz"])
     for s, v in schools.items()) + '</section><section><h2>Ausgearbeitete Beispiele</h2>' +
     cards(topic_card(prefix, key) for prefix, key in catalog["startmodule"]) + '</section>')
source_items = ''.join(f'<li>{link(url, name)}</li>' for name, url in catalog["quellen"].values())
page("quellen.html", "Lehrplanbezug und Quellen", "Themenkatalog für das Schuljahr " + catalog["schuljahr"],
     '<section><h2>Übergang zum Doppelfach</h2><p>Im Schuljahr 2026/27 beginnt die Einführung in Klasse 7. '
     'Klasse 8 und 9/10 verwenden hier die bisherigen Themenrahmen, die Qualifikationsphase den Plan von 2024. '
     'Die Zuordnungen im Atlas sind redaktionelle Lernpfade. Doppeljahrgänge und Kurse behalten ihren gemeinsamen Themenrahmen. '
     'Der Themenkatalog ist ein Startbestand und führt keine vollständige Liste einzelner Lehrplankompetenzen.</p>'
     '<ul>' + source_items + '</ul></section>')
for school, info in schools.items():
    name = info["titel"]
    school_path = school + "/index.html"
    page(school_path, name, "Wähle deine Klassenstufe.", cards(
        card(f"{grade}/index.html", f"Klasse {grade}", "Themengebiete öffnen") for grade in info["stufen"]))
    for grade, profile_keys in info["stufen"].items():
        prefix = f"{school}/{grade}"
        grade_path = f"{prefix}/index.html"
        school_crumb = [(school_path, name)]
        grade_crumb = school_crumb + [(grade_path, f"Klasse {grade}")]
        sections = []
        for profile_key in profile_keys:
            profile = profiles[profile_key]
            group_cards = []
            for group_key in profile["gruppen"]:
                title, subject, group_topics = groups[group_key]
                group_topics = [key for key in group_topics if school != "regelschule" or key not in {"waagerechter-wurf","impuls"}]
                group_prefix = f"{prefix}/{group_key}"
                group_path = f"{group_prefix}/index.html"
                group_crumb = grade_crumb + [(group_path, title)]
                cur_source = {"neu":"neu-" + school[0], "alt78":"alt-" + school[0],
                              "alt910":"alt-" + school[0], "astro":"astro-" + school[0],"q":"oberstufe"}[profile_key]
                source_name, source_url = catalog["quellen"][cur_source]
                page(group_path, title, name + " · Klasse " + grade,
                     '<section><h2>Themen</h2>' + cards(topic_card(".", key) for key in group_topics) +
                     '<p>' + link("teste-dich/index.html", "Teste dich im ganzen Themengebiet") +
                     '</p><p class="muted">' + link(source_url, source_name) + '</p></section>', grade_crumb)
                xml_blocks = []
                for key in group_topics:
                    title_topic, subject_topic = topics[key]
                    xml, _ = read_pool(key)
                    # XML is escaped before transport inside a template. The browser decodes
                    # the text back to XML, so opening from a local file works without fetch.
                    payload = f'<template class="pool">{esc(xml)}</template>'
                    xml_blocks.append(payload)
                    pool_url = "../../../../aufgaben/" + key + ".xml"
                    page(f"{group_prefix}/teste-dich/{key}.html", "Teste dich · " + title_topic,
                         "Prüfe dein Wissen und vergleiche mit den Musterlösungen.",
                         '<section><div class="quiz" data-pool></div>' + payload +
                         '<p class="muted">' + link(pool_url, "Aufgabenpool als XML") + '</p></section>',
                         group_crumb + [(f"{group_prefix}/themen/{key}.html", title_topic)])
                    if key in modules:
                        body = module_body(key, modules[key])
                        description = modules[key]["ziel"]
                    else:
                        body = '<section><h2>Dieses Lernmodul ist in Vorbereitung</h2><p>Geplant sind Hefteintrag, Skizze, Animation, Protokoll und ein Sachstrukturdiagramm als Lernzettel.</p><p>' +                                link(f"../teste-dich/{key}.html", "Zum Aufgabenpool") + '</p></section>'
                        description = "Themenübersicht"
                    page(f"{group_prefix}/themen/{key}.html", title_topic, description,
                         body, group_crumb, f"{name} · Klasse {grade} · {subjects[subject_topic]}")
                    if key in modules:
                        page(f"{group_prefix}/sachstrukturdiagramme/{key}.html",
                             "Sachstrukturdiagramm · " + title_topic,
                             "Lernzettel mit aufklappbaren Erklärungen zu den fachlichen Zusammenhängen.",
                             diagram_body(key, modules[key]),
                             group_crumb + [(f"{group_prefix}/themen/{key}.html", title_topic)],
                             f"{name} · Klasse {grade} · {subjects[subject_topic]}")
                page(f"{group_prefix}/teste-dich/index.html", "Teste dich · " + title,
                     "Der Test bündelt die verfügbaren Aufgaben aus diesem Themengebiet.",
                     '<section><div class="quiz" data-pool></div>' + ''.join(xml_blocks) + '</section>', group_crumb)
                group_cards.append(card(f"{group_key}/index.html", title, subjects[subject]))
            sections.append(f'<section><h2>{esc(profile["titel"])}</h2>{paragraph(profile["hinweis"])}' +
                            cards(group_cards) + '</section>')
        page(grade_path, f"Klasse {grade}", name + " · Themengebiete", ''.join(sections), school_crumb)

print(f"Erstellt: {len(list(OUT.rglob('*.html')))} HTML-Seiten und {len(topics)} Aufgabenpools.")
