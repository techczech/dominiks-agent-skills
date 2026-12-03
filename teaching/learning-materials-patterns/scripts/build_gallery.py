"""Build the standalone HTML gallery from the pattern cards and local assets."""

from collections import defaultdict
from html import escape
import json
from pathlib import Path
from string import Template


SCRIPTS = Path(__file__).resolve().parent
SKILL = SCRIPTS.parent
STATUS_KINDS = ("approved", "rejected", "unreviewed", "in-use")
RELATED_SKILLS = {
    "synoptic-text": "https://github.com/techczech/dominiks-agent-skills/blob/main/research/synoptic-text/SKILL.md",
}


def read_copy():
    lines = (SCRIPTS / "gallery-copy.md").read_text(encoding="utf-8").splitlines()
    frontmatter = lines[1:lines.index("---", 1)]
    entries = (line.split(": ", 1) for line in frontmatter)
    return {key: json.loads(value) for key, value in entries}


def link(url, label):
    return f'<a href="{escape(url)}">{escape(label)}</a>'


def options(entries):
    return "\n          ".join(
        f'<option value="{escape(value)}">{escape(label)}</option>' for value, label in entries
    )


def items(entries):
    return "<ul>" + "".join(f"<li>{entry}</li>" for entry in entries) + "</ul>"


def field(label, markup):
    return f"<dt>{escape(label)}</dt><dd>{markup}</dd>"


def quote_markup(note):
    date = escape(note["date"])
    return (
        f'<blockquote><p>{escape(note["text"])}</p>'
        f'<footer><time datetime="{date}">{date}</time></footer></blockquote>'
    )


def render_card(card, titles, status_labels, copy):
    card_id = escape(card["id"])
    cases = escape("|".join(card["whenToUse"]["cases"]))
    status_kind = card["statusKind"]
    heading_id = f"{card_id}-title"
    details_id = f"{card_id}-details"
    overview = field(copy["problem"], escape(card["problem"]))
    overview += field(copy["decision"], escape(card["decision"]))
    details = field(copy["whenToUse"], escape(card["whenToUse"]["guidance"]))
    details += field(copy["dataNeeded"], escape(card["dataNeeded"]))
    details += field(copy["why"], escape(card["why"]))
    status_label = escape(status_labels[status_kind])
    details += field(copy["status"], f'<strong>{status_label}</strong> · {escape(card["status"])}')
    if card["quotes"]:
        details += field(copy["quotes"], "".join(quote_markup(note) for note in card["quotes"]))
    for key in ("liveExample", "code"):
        if card[key]:
            details += field(copy[key], items(link(entry["url"], entry["label"]) for entry in card[key]))
    if card["related"]:
        details += field(copy["related"], items(
            link(RELATED_SKILLS[related], related)
            if related in RELATED_SKILLS else link(f"#{related}", titles[related])
            for related in card["related"]
        ))
    return (
        f'<article class="card" id="{card_id}" data-cases="{cases}" data-status-kind="{escape(status_kind)}"'
        f' aria-labelledby="{heading_id}">\n'
        f'  <h3 id="{heading_id}">{link(f"#{card_id}", card["title"])}</h3>\n'
        f'  <dl>{overview}</dl>\n'
        f'  <details><summary id="{details_id}" aria-labelledby="{details_id} {heading_id}">'
        f'{escape(copy["details"])}</summary><dl>{details}</dl></details>\n'
        "</article>"
    )


def build():
    copy = read_copy()
    cards = json.loads((SKILL / "references/patterns.json").read_text(encoding="utf-8"))
    titles = {card["id"]: card["title"] for card in cards}
    if len(titles) != len(cards):
        raise ValueError("Pattern IDs must be unique")

    status_labels = {kind: copy[kind] for kind in STATUS_KINDS}
    groups = defaultdict(list)
    for card in cards:
        if card.get("statusKind") not in status_labels:
            raise ValueError(f'Invalid statusKind for {card["id"]}: {card.get("statusKind")!r}')
        groups[card["family"]].append(render_card(card, titles, status_labels, copy))

    sections = []
    for number, (family, articles) in enumerate(groups.items(), start=1):
        name = escape(family)
        sections.append(
            f'<section class="family" data-family="{name}" aria-labelledby="family-{number}">\n'
            f'  <h2 id="family-{number}">{name}</h2>\n'
            '  <div class="cards">\n' + "\n".join(articles) + "\n  </div>\n</section>"
        )

    use_cases = sorted({case for card in cards for case in card["whenToUse"]["cases"]})
    template = Template((SCRIPTS / "gallery.html").read_text(encoding="utf-8"))
    return template.substitute(
        {key: escape(value) for key, value in copy.items()},
        styles=(SCRIPTS / "gallery.css").read_text(encoding="utf-8"),
        script=(SCRIPTS / "gallery.js").read_text(encoding="utf-8"),
        families="\n".join(sections),
        family_options=options((family, family) for family in groups),
        use_case_options=options((case, case) for case in use_cases),
        status_options=options(status_labels.items()),
        initial_count=escape(copy["manyPatterns"].format(count=len(cards))),
    )


if __name__ == "__main__":
    destination = SKILL / "assets/gallery/index.html"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(build(), encoding="utf-8")
