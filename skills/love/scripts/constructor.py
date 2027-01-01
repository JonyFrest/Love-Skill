"""Local, deterministic LOVE constructor intake and routing; no rendering or network."""
import argparse
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
from validate import ROOT, validate
from registry import load_registry

ATMOSPHERES = {
    "gentle-piano": "Нежное фортепиано / Gentle piano",
    "cinematic-ambient": "Кинематографический эмбиент / Cinematic ambient",
    "warm-acoustic": "Тёплая акустика / Warm acoustic",
}
DEFAULT_PALETTE = {"background": "#151019", "primary": "#D88DA4", "accent": "#F5C6A5", "text": "#FFF3F0"}


def profiles():
    data = json.loads((ROOT / "assets/profiles.json").read_text(encoding="utf-8"))
    entries = {p["id"]: p for p in data["profiles"]}
    expected = set(json.loads((ROOT / "schemas/constructor.schema.json").read_text(encoding="utf-8"))["properties"]["profileId"]["enum"])
    if len(entries) != len(data["profiles"]) or set(entries) != expected:
        raise ValueError("Profile catalog and schema disagree")
    registry = {m["id"]: m for m in load_registry()}
    for p in entries.values():
        for key, kind in [(p["templateId"], "template"), *[(a, "animation") for a in p["animationIds"]]]:
            if key not in registry or registry[key]["kind"] != kind or p["technicalProfile"] not in registry[key]["compatibility"]["profiles"]:
                raise ValueError("Invalid profile module reference")
    return entries


def route(brief):
    validate(brief, "constructor")
    p = profiles()[brief["profileId"]]
    letter = brief["letter"]
    needs_draft = letter["mode"] == "ai-draft-requested"
    needs_approval = letter["mode"] == "ai-draft" and (not letter["approved"] or letter.get("approvedText") != letter["text"])
    status = "needs-letter-draft" if needs_draft else "needs-letter-approval" if needs_approval else "ready-for-plan"
    return {
        "status": status,
        "profileId": p["id"],
        "concept": p["concept"],
        "sceneReadiness": p["readiness"],
        "technicalProfile": p["technicalProfile"],
        "templateId": p["templateId"],
        "animationIds": p["animationIds"],
        "componentIds": ["reveal"] if letter["mode"] != "none" else [],
        "accessibilityFallback": p["accessibilityFallback"],
        "music": {"mode": brief["music"]["mode"], "atmosphereId": brief["music"].get("atmosphereId"), "assetStatus": "none" if brief["music"]["mode"] == "none" else "deferred"},
        "sceneGenerated": False,
    }


def intake(ask):
    """Collect one local brief; the AI host handles drafting/approval in conversation."""
    def choose(prompt, options):
        option = ask(prompt + " [" + " / ".join(options) + "]: ").strip()
        if option not in options:
            raise ValueError("Unsupported selection")
        return option

    profile = choose("Profile", list(profiles()))
    phrase = ask("Main phrase: ")
    names = {k: ask(k.capitalize() + " (optional): ").strip() for k in ("recipient", "sender")}
    languages = [x.strip() for x in ask("Languages, comma-separated (e.g. ru,en): ").split(",")]
    palette = {k: ask(f"{k} [{v}]: ").strip() or v for k, v in DEFAULT_PALETTE.items()}
    mode = choose("Letter", ["none", "own", "ai-draft-requested"])
    letter = {"mode": mode}
    if mode == "own":
        letter["text"] = ask("Letter text: ")
    mode = choose("Music (metadata only)", ["none", "atmosphere", "user-audio"])
    music = {"mode": mode}
    if mode == "atmosphere":
        music["atmosphereId"] = choose("Atmosphere", list(ATMOSPHERES))
    elif mode == "user-audio":
        music["reference"] = ask("Local file reference (not read): ")
        music["authorized"] = choose("Do you have permission to use it?", ["yes", "no"]) == "yes"
    brief = dict(schemaVersion=1, profileId=profile, phrase=phrase, names=names,
                 languages=languages, palette=palette, letter=letter, music=music)
    validate(brief, "constructor")
    return brief


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list")
    sub.add_parser("intake", help="Interactive prompts to stderr; brief JSON to stdout. No files written.")
    r = sub.add_parser("route")
    r.add_argument("brief", type=Path)
    args = parser.parse_args()
    def ask(prompt):
        print(prompt, end="", file=sys.stderr, flush=True)
        return input()
    try:
        if args.command == "list":
            result = {"profiles": list(profiles().values()), "atmospheres": ATMOSPHERES}
        elif args.command == "intake":
            result = intake(ask)
        else:
            result = route(json.loads(args.brief.read_text(encoding="utf-8")))
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except (ValueError, OSError, EOFError) as exc:
        parser.exit(1, f"Invalid or incomplete intake: {exc}\n")


if __name__ == "__main__":
    main()
