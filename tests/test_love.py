import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT=Path(__file__).resolve().parents[1]
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT/"installer"))
sys.path.insert(0,str(ROOT/"skills/love/scripts"))
import love_skill as manager
import registry
import validate

def load_checker():
    s=importlib.util.spec_from_file_location("checker",ROOT/"skills/love/scripts/check-output.py")
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

class Contracts(unittest.TestCase):
    def test_metadata(self):
        text=(ROOT/"skills/love/SKILL.md").read_text(encoding="utf-8")
        self.assertTrue(text.startswith("---\nname: love\ndescription:"))
        self.assertLess(len(text.splitlines()),500)
        import re
        for target in re.findall(r"\]\(([^)]+)\)",text):
            self.assertTrue((ROOT/"skills/love"/target).exists(),target)
    def test_manifests(self):
        entries=registry.load_registry()
        self.assertEqual({m["kind"] for m in entries},{"scenario","component","animation","template"})
        self.assertGreaterEqual(len(entries),14)
    def test_profiles(self):
        for args,want in [((),"static"),(("complex",),"app"),(("simple",True),"scene"),(("complex",True,False),"static"),(("simple",False,True,True),"app")]:
            self.assertEqual(registry.select_profile(*args),want)
    def test_brief(self):
        b=json.loads((ROOT/"examples/synthetic-fixtures/brief.json").read_text(encoding="utf-8"))
        validate.validate(b,"brief")
        b.pop("message")
        with self.assertRaises(ValueError):validate.validate(b,"brief")
    def test_plan_schema(self):
        p=dict(schemaVersion=1,concept="synthetic",scenes=[],scenarioIds=[],componentIds=[],animationIds=[],profile="scene",rationale="motion",content={},accessibilityFallback="text",checks=[],approvedMedia=[])
        validate.validate(p,"plan");p["profile"]="unknown"
        with self.assertRaises(ValueError):validate.validate(p,"plan")
    def test_result_schema(self):
        r=dict(schemaVersion=1,skillVersion="0.1.0",profile="static",artifactPaths=["index.html"],status="partial",checkResults=[dict(name="browser",status="not-run",evidence="unavailable")],unresolvedIssues=[],publishReadiness="not-requested")
        validate.validate(r,"result");r["checkResults"][0]["status"]="invented"
        with self.assertRaises(ValueError):validate.validate(r,"result")
    def test_schema_unknown(self):
        with self.assertRaises(ValueError):validate.validate({},"unknown")
    def test_registry_traversal(self):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/"assets";shutil.copytree(ROOT/"skills/love/assets",a)
            p=next((a/"registry/components").glob("*/manifest.json"))
            m=json.loads(p.read_text());m["resources"]=["../../escape"];p.write_text(json.dumps(m))
            with self.assertRaises(ValueError):registry.load_registry(a)
    def test_registry_unknown_dependency(self):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/"assets";shutil.copytree(ROOT/"skills/love/assets",a)
            p=next((a/"registry/components").glob("*/manifest.json"))
            m=json.loads(p.read_text());m["dependencies"]=["not-registered"];p.write_text(json.dumps(m))
            with self.assertRaises(ValueError):registry.load_registry(a)
    def test_registry_cycle(self):
        with tempfile.TemporaryDirectory() as d:
            a=Path(d)/"assets";shutil.copytree(ROOT/"skills/love/assets",a)
            p=next((a/"registry/components").glob("*/manifest.json"))
            m=json.loads(p.read_text());m["dependencies"]=[m["id"]];p.write_text(json.dumps(m))
            with self.assertRaises(ValueError):registry.load_registry(a)
    def test_neutral_templates(self):
        c=load_checker()
        for name in ["static","app","scene"]:
            self.assertEqual(c.check(ROOT/"skills/love/assets/templates"/name)["status"],"passed")
    def test_output_checker(self):
        c=load_checker()
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/"index.html").write_text('<html><img src="../private.jpg"><audio autoplay></audio></html>')
            r=c.check(p);self.assertEqual(r["status"],"failed");self.assertIn("browser",r["notRun"])

class Installer(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.base=Path(self.tmp.name)
        self.target,self.state=manager.managed_paths("codex","project",self.base)
        self.m,self.f=manager.read_source(ROOT)
    def tearDown(self):self.tmp.cleanup()
    def install(self):manager.activate(self.target,self.state,self.m,self.f)
    def next(self):return {**self.m,"version":"0.1.4"},self.f
    def test_paths(self):
        # Windows may expose the temporary directory through an 8.3 alias.
        # The installer returns canonical absolute paths; compare both target
        # and manager state against the resolved base, without weakening checks.
        base=self.base.resolve()
        for host,dir in [("codex",".agents"),("claude-code",".claude")]:
            expected=(base/dir/"skills/love",base/dir/".love-manager")
            self.assertEqual(manager.managed_paths(host,"user",home=self.base),expected)
            self.assertEqual(manager.managed_paths(host,"project",self.base),expected)
        # Generic roots intentionally reject symlink ancestors (macOS /var).
        self.assertEqual(manager.managed_paths("generic","user",generic_root=base/"skills"),
                         (base/"skills/love",base/".love-manager/skills"))
    def test_install_status(self):
        self.assertEqual(manager.status(self.target),"not installed")
        self.install();self.assertIn(manager.VERSION,manager.status(self.target))
    def test_update_rollback(self):
        self.install();manager.activate(self.target,self.state,*self.next(),updating=True)
        self.assertIn(self.next()[0]["version"],manager.status(self.target))
        manager.rollback(self.target,self.state);self.assertIn(manager.VERSION,manager.status(self.target))
        manager.rollback(self.target,self.state);self.assertIn(self.next()[0]["version"],manager.status(self.target))
    def test_both_hosts_lifecycle_and_failed_update(self):
        original=Path.rename
        def failing(path,destination):
            if path.name=="new":raise OSError("simulated activation failure")
            return original(path,destination)
        for host in ("codex","claude-code"):
            with self.subTest(host=host):
                target,state=manager.managed_paths(host,"project",self.base)
                manager.activate(target,state,self.m,self.f)
                manager.activate(target,state,*self.next(),updating=True)
                newer={**self.m,"version":"0.1.5"}
                with patch.object(Path,"rename",failing):
                    with self.assertRaises(OSError):manager.activate(target,state,newer,self.f,updating=True)
                self.assertEqual(manager.load_install(target)["version"],"0.1.4")
                self.assertEqual(manager.load_install(state/"previous")["version"],self.m["version"])
                manager.rollback(target,state)
                self.assertEqual(manager.load_install(target),self.m)
                self.assertFalse((state/"lock").exists())
                self.assertFalse(list(target.parent.glob(".love-stage-*")))
                self.assertFalse(list(target.parent.glob(".love-rollback-*")))

    @unittest.skipUnless(os.name=="nt","Windows DACL inheritance")
    def test_windows_acl_matches_destination_through_both_host_lifecycles(self):
        def dacl(path):
            import ctypes
            from ctypes import wintypes
            get_security=ctypes.WinDLL("advapi32",use_last_error=True).GetFileSecurityW
            get_security.argtypes=[wintypes.LPCWSTR,wintypes.DWORD,ctypes.c_void_p,wintypes.DWORD,ctypes.POINTER(wintypes.DWORD)]
            get_security.restype=wintypes.BOOL
            needed=wintypes.DWORD()
            buffer=ctypes.create_string_buffer(65536)
            if not get_security(str(path),4,buffer,len(buffer),ctypes.byref(needed)):
                raise ctypes.WinError(ctypes.get_last_error())
            return buffer.raw[:needed.value]
        for host in ("codex","claude-code"):
            with self.subTest(host=host):
                target,state=manager.managed_paths(host,"project",self.base)
                target.parent.mkdir(parents=True,exist_ok=True)
                control=target.parent/"acl-control";control.mkdir()
                control_file=control/"reference.txt";control_file.write_text("synthetic")
                if host=="codex":
                    probe=subprocess.run(["powershell.exe","-NoProfile","-NonInteractive","-Command",
                        "(Get-Acl -LiteralPath $env:LOVE_ACL_TEST_PATH).GetSecurityDescriptorSddlForm([System.Security.AccessControl.AccessControlSections]::Access)"],
                        env=dict(os.environ,LOVE_ACL_TEST_PATH=str(control)),capture_output=True,text=True)
                    print("PowerShell ACL diagnostic:",probe.returncode,probe.stderr,flush=True)
                directory_acl,file_acl=dacl(control),dacl(control_file)
                parent_acl=dacl(target.parent)
                for operation in (
                    lambda:manager.activate(target,state,self.m,self.f),
                    lambda:manager.activate(target,state,*self.next(),updating=True),
                    lambda:manager.rollback(target,state),
                ):
                    operation()
                    self.assertEqual(dacl(target),directory_acl)
                    self.assertEqual(dacl(target/"references"),directory_acl)
                    self.assertEqual(dacl(target/"references/constructor.md"),file_acl)
                    self.assertEqual(dacl(target.parent),parent_acl)
                    manager.load_install(target)
    def test_uninstall_preserves_neighbor(self):
        self.install();manager.activate(self.target,self.state,*self.next(),updating=True)
        sibling=self.target.parent/"other";sibling.mkdir();(sibling/"x").write_text("keep")
        personal=self.base/"private-site";personal.mkdir();(personal/"photo.txt").write_text("synthetic")
        manager.uninstall(self.target,self.state)
        self.assertTrue((sibling/"x").exists() and (personal/"photo.txt").exists())
        self.assertFalse(self.target.exists() or (self.state/"previous").exists())
    def test_conflict(self):
        self.target.mkdir(parents=True);(self.target/"personal.txt").write_text("keep")
        with self.assertRaises(manager.InstallError):self.install()
        self.assertTrue((self.target/"personal.txt").exists())
    def test_modified(self):
        self.install();(self.target/"SKILL.md").write_text("changed")
        for action in [lambda:manager.activate(self.target,self.state,*self.next(),updating=True),lambda:manager.uninstall(self.target,self.state),lambda:manager.status(self.target)]:
            with self.assertRaises(manager.InstallError):action()
        self.assertEqual((self.target/"SKILL.md").read_text(),"changed")
    def test_unknown_added_file(self):
        self.install();(self.target/"MY.txt").write_text("private")
        with self.assertRaises(manager.InstallError):manager.uninstall(self.target,self.state)
        self.assertTrue((self.target/"MY.txt").exists())
    def test_same_version(self):
        self.install()
        with self.assertRaises(manager.InstallError):manager.activate(self.target,self.state,self.m,self.f,updating=True)
    def test_no_backup(self):
        self.install()
        with self.assertRaises(manager.InstallError):manager.rollback(self.target,self.state)
    def test_lock(self):
        self.state.mkdir(parents=True);(self.state/"lock").mkdir()
        with self.assertRaises(manager.InstallError):self.install()
    def test_symlink(self):
        outside=self.base/"personal";outside.mkdir()
        self.target.parent.mkdir(parents=True)
        try:self.target.symlink_to(outside,target_is_directory=True)
        except OSError:self.skipTest("symlink privilege unavailable")
        with self.assertRaises(manager.InstallError):self.install()
        with self.assertRaises(manager.InstallError):
            manager.managed_paths("generic","user",generic_root=self.target)
        self.assertTrue(outside.exists())
    def test_hash(self):
        files=dict(self.f);files["SKILL.md"]+=b"changed"
        with self.assertRaises(manager.InstallError):manager.manifest_check(self.m,files)
    def test_archive(self):
        data=self.zip_bytes()
        self.assertEqual(manager.read_zip(data,manager.sha(data))[0],self.m)
        with self.assertRaises(manager.InstallError):manager.read_zip(data,"0"*64)
    def zip_bytes(self,extra=None):
        b=io.BytesIO()
        with zipfile.ZipFile(b,"w") as z:
            z.writestr("release-manifest.json",json.dumps(self.m))
            for p,data in self.f.items():z.writestr("love/"+p,data)
            if extra:z.writestr(*extra)
        return b.getvalue()
    def test_archive_traversal(self):
        data=self.zip_bytes(("love/assets/../../outside",b"x"))
        with self.assertRaises(manager.InstallError):manager.read_zip(data,manager.sha(data))
    def test_archive_extra(self):
        data=self.zip_bytes(("love/assets/extra",b"x"))
        with self.assertRaises(manager.InstallError):manager.read_zip(data,manager.sha(data))
    def test_archive_case_collision(self):
        data=self.zip_bytes(("love/skill.md",b"x"))
        with self.assertRaises(manager.InstallError):manager.read_zip(data,manager.sha(data))
    def test_windows_invalid_paths(self):
        for p in ["assets/CON.txt","assets/a:b","assets/../x","assets/name. ","assets/a\\b"]:
            with self.assertRaises(manager.InstallError):manager.path_ok(p)
    def test_cli_roundtrip(self):
        for platform in ["codex","claude-code"]:
            for action in ["install","status","uninstall"]:
                r=subprocess.run([sys.executable,"-B",str(ROOT/"love_skill.py"),action,platform,"--scope","project","--project",str(self.base),"--yes"],capture_output=True,text=True)
                self.assertEqual(r.returncode,0,r.stderr)
    def test_github_requires_digest(self):
        with self.assertRaises(manager.InstallError):manager.github_release("../repo","v0.1.0","0"*64)
    def test_confirmation(self):
        with patch.object(sys.stdin,"isatty",return_value=False):
            with self.assertRaises(manager.InstallError):manager.confirm("remove?",False)
    def test_archive_cli_roundtrip(self):
        data=self.zip_bytes();archive=self.base/"love.zip";archive.write_bytes(data)
        args=[sys.executable,"-B",str(ROOT/"love_skill.py"),"install","codex","--scope","project","--project",str(self.base),"--archive",str(archive),"--sha256",manager.sha(data)]
        r=subprocess.run(args,capture_output=True,text=True)
        self.assertEqual(r.returncode,0,r.stderr)
        self.assertIn(manager.VERSION,manager.status(self.target))
    def test_failed_update_keeps_previous(self):
        self.install()
        original=Path.rename
        def failing(self,destination):
            if self.name=="new": raise OSError("simulated interrupted rename")
            return original(self,destination)
        with patch.object(Path,"rename",failing):
            with self.assertRaises(OSError):manager.activate(self.target,self.state,*self.next(),updating=True)
        self.assertIn(manager.VERSION,manager.status(self.target))
    def test_github_release_mock(self):
        data=self.zip_bytes()
        def fake(url):
            if url.endswith("/latest"): return json.dumps({"tag_name":"v"+manager.VERSION,"draft":False,"prerelease":False}).encode()
            if url.endswith("/v"+manager.VERSION+"/love.zip"): return data
            raise AssertionError(url)
        with patch.object(manager,"fetch",side_effect=fake):
            self.assertEqual(manager.github_release("owner/repo",None,manager.sha(data))[0],self.m)
    def test_github_tag_mismatch(self):
        data=self.zip_bytes()
        with patch.object(manager,"fetch",return_value=data):
            with self.assertRaises(manager.InstallError):manager.github_release("owner/repo","v0.2.0",manager.sha(data))


if __name__=="__main__":unittest.main()
