#!/usr/bin/env python3
"""Generate the full screenplay documents from assets/data/project.json.

Writes SCENARIUSZ.md (Polish) and SCENARIO.md (English) at the repository
root: logline, cast list, then every key scene in episode order with its
location, cast, synopsis, goal/conflict/turning-point beats, teaser line
and the full scene text (action + dialogue).

Usage:  python3 tools/build_scenario.py
"""

import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "assets/data/project.json").read_text(encoding="utf-8"))


def L(obj, field, lang):
    """Localized field value: `<field>_pl` twin wins in Polish mode."""
    if lang == "pl":
        v = obj.get(field + "_pl")
        if v:
            return v
    return obj.get(field, "")


def md_dialogue(script):
    """Bold the speaker in `SPEAKER: line` screenplay lines."""
    out = []
    for line in script.splitlines():
        m = re.match(r"^([A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ .'-]{1,28}):\s+(.*)$", line.strip())
        if m:
            out.append(f"**{m.group(1)}:** {m.group(2)}")
        else:
            out.append(line)
    return "\n\n".join(out)


def build(lang):
    pl = lang == "pl"
    proj = DATA["project"]
    by_id = {}
    for c in DATA["characters"] + DATA.get("supporting", []):
        by_id[c["id"]] = c

    t = {
        "title": "WARSAW FIVE — Pełny scenariusz" if pl else "WARSAW FIVE — Full screenplay",
        "season": "## Sezon 01 · 12 odcinków" if pl else "## Season 01 · 12 episodes",
        "cast": "## Postacie" if pl else "## Characters",
        "acts": "## Akty sezonu" if pl else "## Season acts",
        "themes": "Motywy" if pl else "Themes",
        "episode": "Odcinek" if pl else "Episode",
        "act": "Akt" if pl else "Act",
        "location": "Lokacja" if pl else "Location",
        "cast_in_scene": "Obsada" if pl else "Cast",
        "teaser": "Zajawka" if pl else "Teaser",
        "synopsis": "Streszczenie" if pl else "Synopsis",
        "beats": "Beaty sceny" if pl else "Scene beats",
        "goal": "Cel" if pl else "Goal",
        "conflict": "Konflikt" if pl else "Conflict",
        "turn": "Punkt zwrotny" if pl else "Turning point",
        "full_text": "#### Pełny tekst sceny" if pl else "#### Full scene text",
        "key_scenes": "Kluczowe sceny odcinka" if pl else "Key scenes in this episode",
        "generated": (
            "_Dokument generowany automatycznie z `assets/data/project.json` "
            "przez `tools/build_scenario.py` — nie edytuj ręcznie; zmieniaj dane i wygeneruj ponownie._"
            if pl else
            "_This document is generated automatically from `assets/data/project.json` "
            "by `tools/build_scenario.py` — do not edit by hand; change the data and regenerate._"
        ),
    }

    lines = [
        f"# {t['title']}",
        "",
        L(proj, "logline", lang),
        "",
        f"**{L(proj, 'format', lang)}** · **{L(proj, 'episodes', lang)}** · "
        f"{L(proj, 'audience', lang)} · {L(proj, 'setting', lang)}",
        "",
        t["generated"],
        "",
        t["cast"],
        "",
    ]
    for c in DATA["characters"] + DATA.get("supporting", []):
        lines.append(
            f"- **{c['name']}** ({L(c, 'role', lang)}, {c['district']}) — {L(c, 'epithet', lang) if 'epithet' in c else L(c, 'logline', lang)}"
        )
    lines += ["", t["acts"], ""]
    roman = {1: "I", 2: "II", 3: "III", 4: "IV", 5: "V"}
    for a in DATA.get("acts", []):
        eps = a.get("episodes", [])
        span = f"{eps[0]}–{eps[-1]}" if len(eps) > 1 else str(eps[0]) if eps else "?"
        lines += [
            "",
            f"### {t['act']} {roman.get(a['number'], a['number'])} — {L(a, 'title', lang)} "
            f"({t['episode']} {span})",
            "",
            f"> {L(a, 'tagline', lang)}",
            "",
            L(a, "description", lang),
            "",
            f"**{t['themes']}:** {', '.join(L(a, 'themes', lang) or [])}",
        ]
    lines += ["", t["season"], ""]

    scenes = sorted(DATA["scenes"], key=lambda s: s.get("episode", 99))
    # Several key scenes can share an episode; the document is grouped by
    # episode so the screenplay still reads as a twelve-episode season.
    by_episode = {}
    for s in scenes:
        by_episode.setdefault(s.get("episode", 99), []).append(s)

    for episode in sorted(by_episode):
        episode_scenes = by_episode[episode]
        primary = episode_scenes[0]
        lines += [f"## {t['episode']} {episode} — {L(primary, 'title', lang)}", ""]
        if len(episode_scenes) > 1:
            lines.append(
                f"*{t['key_scenes']}: " + "; ".join(L(x, "title", lang) for x in episode_scenes) + "*"
            )
            lines.append("")
        for s in episode_scenes:
            cast_names = ", ".join(
                by_id[cid]["name"] for cid in s.get("characters", []) if cid in by_id
            )
            beats = L(s, "beats", lang) if isinstance(L(s, "beats", lang), dict) else s.get("beats", {})
            if len(episode_scenes) > 1:
                lines += [f"### {L(s, 'title', lang)}", ""]
            lines += [
                f"- **{t['act']}:** {L(s, 'act', lang)}",
                f"- **{t['location']}:** {L(s, 'location', lang)}",
                f"- **{t['cast_in_scene']}:** {cast_names}",
                "",
                f"> **{t['teaser']}:** {L(s, 'teaser', lang)}",
                "",
                f"**{t['synopsis']}:** {L(s, 'synopsis', lang)}",
                "",
                f"**{t['beats']}:**",
                f"- {t['goal']}: {beats.get('goal', '')}",
                f"- {t['conflict']}: {beats.get('conflict', '')}",
                f"- {t['turn']}: {beats.get('turn', '')}",
                "",
                t["full_text"],
                "",
                md_dialogue(L(s, "script", lang)),
                "",
                "---",
                "",
            ]
    return "\n".join(lines).rstrip() + "\n"


def main():
    (ROOT / "SCENARIUSZ.md").write_text(build("pl"), encoding="utf-8")
    (ROOT / "SCENARIO.md").write_text(build("en"), encoding="utf-8")
    print("wrote SCENARIUSZ.md and SCENARIO.md")


if __name__ == "__main__":
    main()
