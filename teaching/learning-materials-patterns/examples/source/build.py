
"""Render the review site from the skill's cards and the examples' source."""
from base64 import b64encode
from html import escape
import json
from pathlib import Path
from string import Template

SOURCE = Path(__file__).resolve().parent
SITE = SOURCE.parent
SKILL = SITE.parent
CARDS = json.loads((SKILL / "references/patterns.json").read_text())
BY_ID = {card["id"]: card for card in CARDS}
PAGES = ("song", "parallel", "voices", "reader", "video", "calendar", "archive",
         "portable", "release", "workflow", "day", "original-edition")
STATUSES = {"in-use": "In use", "approved": "Approved", "unreviewed": "Unreviewed",
            "rejected": "Rejected"}
GALLERY = "../assets/gallery/index.html"


def read(name):
    raw = (SOURCE / f"{name}.md").read_text()
    _, frontmatter, body = raw.split("---", 2)
    return json.loads(frontmatter), body.strip()


def link(href, text):
    return f'<a href="{escape(href)}">{escape(text)}</a>'


def check(card, guide, limit):
    anchor = escape(card["id"])
    target, attempt, expect = guide
    warning = (
        f'<p class="limit">{escape(limit["label"])}. {escape(limit["reason"])}</p>'
        if limit else ""
    )
    return f"""
      <section class="check" id="{anchor}" aria-labelledby="title-{anchor}" data-demo-area="{escape(target)}">
        <h3 id="title-{anchor}">{link(f'#{anchor}', card['title'])}</h3>
        <blockquote>{escape(card['decision'])}</blockquote>
        <p><strong>Try</strong> {escape(attempt)} {link(f'#{target}', 'Go to controls ↑')}</p>
        <p><strong>Look for</strong> {escape(expect)}</p>{warning}
        <p class="muted">{link(f'{GALLERY}#{anchor}', 'Read the full card')}</p>
      </section>"""


def write(name, title, intro, body, script="", embedded=False):
    css = (SOURCE / "styles.css").read_text()
    common = (SOURCE / "common.js").read_text()
    nav = '<a href="index.html">Learning materials examples</a>'
    if embedded:
        nav = '<a href="archive.html">Back to the archive</a>'
    dest = SITE / f"{name}.html"
    template = Template((SOURCE / "shell.html").read_text())
    dest.write_text(template.substitute(title=escape(title), intro=escape(intro),
                                        body=body, css=css, script=common + "\n" + script, nav=nav))


def main():
    coverage, _ = read("coverage")
    limits = coverage["limits"]
    material, _ = read("material")
    timings = json.loads((SOURCE / "timings.json").read_text())
    days = []
    for folder in sorted((SOURCE / "days").iterdir()):
        meta, contents = read(f"days/{folder.name}/article")
        days.append({**meta, "article": contents.split("\n\n")})
    material_keys = {"song": ("song",), "parallel": ("pairs",), "voices": ("dialogue",),
                     "reader": ("song", "pairs"), "portable": ("song",)}
    timing_keys = {"song": ("cz", "rhythm"), "parallel": ("bilingual-cs", "bilingual-en"),
                   "voices": ("dialogue", "audition-a", "audition-b"),
                   "reader": ("cz", "bilingual-en"), "video": ("video",), "portable": ("cz",)}

    def javascript(name, value):
        encoded = json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")
        return f"const {name} = {encoded};\n"

    checked_links = {}
    demos = []
    for name in PAGES:
        meta, body = read(name)
        # The portable example really opens as a single attachment.
        if name == "portable":
            clip = b64encode((SITE / "media/cz.mp3").read_bytes()).decode()
            body = body.replace("{{clip}}", clip)
        guides = meta.get("checks", {})
        if name == "video":
            captions = b64encode((SITE / "media/compass.vtt").read_bytes()).decode()
            body = body.replace("{{captions}}", captions)
        if guides:
            demos.append((name, meta["title"], meta["intro"]))
            jumps = []
            sections = []
            for card_id, guide in guides.items():
                assert card_id not in checked_links, card_id
                card = BY_ID[card_id]
                assert card["statusKind"] != "rejected", card_id
                assert f'id="{guide[0]}"' in body, (name, card_id, guide[0])
                sections.append(check(card, guide, limits.get(card_id)))
                jumps.append(link(f"#{card_id}", card["title"]))
                checked_links[card_id] = name
            body += ('<section class="checks" aria-labelledby="checks"><h2 id="checks">Pattern checks</h2>'
                     '<nav class="check-list" aria-label="Patterns on this page">' + "".join(jumps) +
                     "</nav>" + "".join(sections) + "</section>")
        js_file = SOURCE / f"{name}.js"
        script = js_file.read_text() if js_file.exists() else ""
        if name in material_keys:
            script = javascript("material", {key: material[key] for key in material_keys[name]}) + script
        if name in timing_keys:
            script = javascript("timing", {key: timings[key] for key in timing_keys[name]}) + script
        if name in ("calendar", "release", "day"):
            engine = (SOURCE / "calendar-engine.js").read_text()
            script = javascript("calendarDays", days) + engine + "\n" + script
        if name == "voices":
            recordings = {stem: b64encode((SITE / f"media/{stem}.mp3").read_bytes()).decode()
                          for stem in ("dialogue", "audition-a", "audition-b")}
            script = javascript("recordingBytes", recordings) + script
        write(name, meta["title"], meta["intro"], body, script, name == "original-edition")

    want = {card["id"] for card in CARDS if card["statusKind"] != "rejected"}
    assert set(checked_links) == want, want ^ set(checked_links)
    assert set(limits) <= want, set(limits) - want
    total = len(CARDS)
    full = len(want) - len(limits)
    rows = []
    for card in CARDS:
        card_id = card["id"]
        status = STATUSES[card["statusKind"]]
        if card_id in checked_links:
            demo = link(f"{checked_links[card_id]}.html#{card_id}", "Open example")
            if card_id in limits:
                limit = limits[card_id]
                demo = (f'<strong>{escape(limit["label"])}</strong> · {escape(limit["reason"])} '
                        f'<br>{demo}')
        else:
            demo = f'Rejected · {escape(card["status"])}'
        rows.append(f'<tr><th scope="row">{link(f"{GALLERY}#{card_id}", card["title"])}</th>'
                    f'<td>{status}</td><td>{demo}</td></tr>')
    tiles = [f'<a class="demo-link" href="{name}.html"><strong>{escape(title)}</strong>'
             f'<p>{escape(intro)}</p></a>' for name, title, intro in demos]
    findings = []
    for card_id, excerpt, issue, fix in coverage["gaps"]:
        card = BY_ID[card_id]
        assert any(excerpt in field for field in (card["decision"], card["problem"],
                   card["dataNeeded"], card["whenToUse"]["guidance"])), card_id
        findings.append(
            f'<article class="check"><h3>{link(f"{checked_links[card_id]}.html#{card_id}", card["title"])}</h3>'
            f'<blockquote>{escape(excerpt)}</blockquote><p>{escape(issue)}</p>'
            f'<p><strong>Suggested fix</strong> {escape(fix)}</p></article>')
    meta, body = read("index")
    body = Template(body).substitute(
        total=total, full=full, limited=len(limits), rejected=total-len(want),
        demos="".join(tiles), rows="".join(rows), findings="".join(findings),
    )
    write("index", meta["title"], meta["intro"], body)


if __name__ == "__main__":
    main()
