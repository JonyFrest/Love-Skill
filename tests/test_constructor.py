import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "skills/love/scripts"))
import constructor
from validate import validate


def brief():
    return dict(schemaVersion=1, profileId="heart-of-words", phrase="Ты мой свет",
                names={"recipient": "", "sender": ""}, languages=["ru", "en", "uz"],
                palette=constructor.DEFAULT_PALETTE.copy(), letter={"mode": "none"}, music={"mode": "none"})


class Constructor(unittest.TestCase):
    def test_five_independent_routes(self):
        ids = ["heart-of-words", "heart-of-pieces", "bloom-of-words", "love-universe", "endless-love"]
        self.assertEqual(list(constructor.profiles()), ids)
        concepts = set()
        for ident in ids:
            b = brief()
            b["profileId"] = ident
            r = constructor.route(b)
            self.assertEqual(r["profileId"], ident)
            self.assertEqual(r["status"], "ready-for-plan")
            self.assertEqual(r["sceneReadiness"], "demonstrated" if ident == "bloom-of-words" else "planned")
            self.assertEqual(r["technicalProfile"], "scene")
            self.assertEqual(r["templateId"], "scene-starter")
            self.assertFalse(r["sceneGenerated"])
            concepts.add(r["concept"])
        self.assertEqual(len(concepts), 5)

    def test_letter_approval_gate(self):
        b = brief()
        for letter, status in [
            ({"mode": "ai-draft-requested"}, "needs-letter-draft"),
            ({"mode": "ai-draft", "text": "Draft", "approved": False}, "needs-letter-approval"),
            ({"mode": "ai-draft", "text": "Draft", "approved": True, "approvedText": "Draft"}, "ready-for-plan"),
            ({"mode": "ai-draft", "text": "New draft", "approved": True, "approvedText": "Draft"}, "needs-letter-approval"),
            ({"mode": "own", "text": "Own letter"}, "ready-for-plan"),
        ]:
            b["letter"] = letter
            r = constructor.route(b)
            self.assertEqual(r["status"], status)
            self.assertEqual(r["componentIds"], ["reveal"])
        b["letter"] = {"mode": "ai-draft", "text": "Draft", "approved": True}
        with self.assertRaises(ValueError):
            constructor.route(b)

    def test_music_metadata_only(self):
        b = brief()
        for atmosphere in constructor.ATMOSPHERES:
            b["music"] = {"mode": "atmosphere", "atmosphereId": atmosphere}
            r = constructor.route(b)
            self.assertEqual(r["music"], {"mode": "atmosphere", "atmosphereId": atmosphere, "assetStatus": "deferred"})
        b["music"] = {"mode": "user-audio", "reference": "private/not-present.wav", "authorized": True}
        r = constructor.route(b)
        self.assertEqual(r["music"]["assetStatus"], "deferred")
        self.assertNotIn("not-present", json.dumps(r))
        b["music"]["authorized"] = False
        with self.assertRaises(ValueError):
            constructor.route(b)

    def test_invalid_briefs(self):
        for key, value in [
            ("profileId", "unknown"), ("phrase", "  "), ("phrase", 5), ("languages", []),
            ("languages", ["ru", "ru"]), ("languages", ["русский"]),
            ("palette", {"background": "red"}), ("names", {"recipient": "A"}),
            ("letter", {"mode": "none", "text": "hidden"}), ("letter", {"mode": "own", "text": ""}),
            ("music", {"mode": "atmosphere", "atmosphereId": "popular-song"}),
            ("music", {"mode": "none", "reference": "unexpected"}),
        ]:
            with self.subTest(key=key, value=value):
                b = brief()
                b[key] = value
                with self.assertRaises(ValueError):
                    constructor.route(b)

    def test_cli_intake_and_route(self):
        script = ROOT / "skills/love/scripts/constructor.py"
        entries = ["love-universe", "You are my light", "", "", "en,uz", "", "", "", "", "ai-draft-requested", "atmosphere", "warm-acoustic"]
        r = subprocess.run([sys.executable, "-B", str(script), "intake"], input="\n".join(entries)+"\n", encoding="utf-8", capture_output=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        b = json.loads(r.stdout)
        validate(b, "constructor")
        self.assertEqual(b["palette"], constructor.DEFAULT_PALETTE)
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "brief.json"
            p.write_text(r.stdout, encoding="utf-8")
            result = subprocess.run([sys.executable, "-B", str(script), "route", str(p)], capture_output=True, encoding="utf-8")
            self.assertEqual(result.returncode, 0, result.stderr)
            route = json.loads(result.stdout)
            self.assertEqual(route["status"], "needs-letter-draft")
            self.assertEqual(route["profileId"], "love-universe")

    def test_route_does_not_echo_personal_content(self):
        b = brief()
        b["phrase"] = "PRIVATE-MESSAGE"
        b["names"]["recipient"] = "PRIVATE-NAME"
        b["letter"] = {"mode": "own", "text": "PRIVATE-LETTER"}
        self.assertNotIn("PRIVATE", json.dumps(constructor.route(b)))

    def test_legacy_brief_unaffected(self):
        legacy = json.loads((ROOT / "examples/synthetic-fixtures/brief.json").read_text(encoding="utf-8"))
        validate(legacy, "brief")
