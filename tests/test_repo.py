"""Regression checks for current-run verification evidence."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SPEC=importlib.util.spec_from_file_location("repo_tool",Path(__file__).resolve().parents[1]/"tools/repo.py")
repo=importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(repo)


class VerificationReport(unittest.TestCase):
    def test_success_records_only_observed_checks(self):
        with tempfile.TemporaryDirectory() as directory:
            destination=Path(directory)/"nested/report.json"
            with patch.object(repo,"verify",side_effect=lambda checks: checks.append("observed")):
                repo.verify_report(destination)
            report=json.loads(destination.read_text(encoding="utf-8"))
            self.assertEqual(report["status"],"passed")
            self.assertEqual(report["passedChecks"],["observed"])
            self.assertIn("browser-visual-qa",report["notRun"])
            self.assertGreaterEqual(report["durationSeconds"],0)
            self.assertNotIn("failure",report)

    def test_failure_replaces_old_success_and_keeps_partial_evidence(self):
        with tempfile.TemporaryDirectory() as directory:
            destination=Path(directory)/"report.json"
            destination.write_text('{"status":"passed"}',encoding="utf-8")

            def fail(checks):
                self.assertEqual(json.loads(destination.read_text())["status"],"running")
                checks.append("completed-stage")
                raise RuntimeError("private subprocess arguments")

            with patch.object(repo,"verify",side_effect=fail):
                with self.assertRaises(RuntimeError):repo.verify_report(destination)
            text=destination.read_text(encoding="utf-8")
            report=json.loads(text)
            self.assertEqual(report["status"],"failed")
            self.assertEqual(report["passedChecks"],["completed-stage"])
            self.assertEqual(report["failure"],{"type":"RuntimeError"})
            self.assertNotIn("private subprocess arguments",text)

    def test_keyboard_interrupt_records_failure_and_propagates(self):
        with tempfile.TemporaryDirectory() as directory:
            destination=Path(directory)/"report.json"
            with patch.object(repo,"verify",side_effect=KeyboardInterrupt):
                with self.assertRaises(KeyboardInterrupt):repo.verify_report(destination)
            report=json.loads(destination.read_text(encoding="utf-8"))
            self.assertEqual(report["status"],"failed")
            self.assertEqual(report["passedChecks"],[])

    def test_report_rejected_for_other_actions(self):
        with patch("sys.argv",["repo.py","test","--report","unused.json"]):
            with patch("sys.stderr"),patch.object(repo,"test") as test:
                with self.assertRaises(SystemExit) as raised:repo.main()
                self.assertEqual(raised.exception.code,2)
                test.assert_not_called()
