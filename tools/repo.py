"""LOVE repository entrypoint. No model calls, dependencies or non-loopback network."""
import argparse
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import json
import os
import platform
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from urllib.request import urlopen

ROOT=Path(__file__).resolve().parents[1]
SKILL=ROOT/"skills/love"
PROFILES={
    "heart-of-words":"Heart_of_Words.html",
    "heart-of-pieces":"Heart_of_Pieces.html",
    "bloom-of-words":"Bloom_of_Words.html",
    "love-universe":"Love_Universe.html",
    "endless-love":"Endless_Love.html",
}
ENV=dict(os.environ,PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1")
def require(ok,message):
    if not ok: raise RuntimeError(message)
def run(args,cwd=ROOT,capture=False):
    return subprocess.run([str(x) for x in args],cwd=cwd,env=ENV,check=True,
                          capture_output=capture,text=True,encoding="utf-8").stdout
def py(path,*args,capture=False,cwd=ROOT):
    return run([sys.executable,"-B",path,*args],cwd=cwd,capture=capture)
def json_read(p):
    return json.loads(p.read_text(encoding="utf-8"))
def test():
    py("-m","unittest","discover","-s","tests","-v")
    run(["node","--test","tests/components.test.mjs"])
    for ident in PROFILES:
        directory=ROOT/"demos"/ident
        run(["node","--test",*sorted((directory/"tests").glob("*.test.mjs"))],cwd=directory)
def build():
    py(ROOT/"installer/build_release.py")
    for ident in PROFILES:
        py(ROOT/"demos"/ident/"build_preview.py")
    print("Built 5 demos and verified skill release.")
def privacy():
    # Source-only snapshot check. Heuristic, not a comprehensive secret scanner.
    skip={".git","dist","__pycache__","node_modules",".agents",".claude","private","generated","output",".venv"}
    bad_ext={".zip",".bundle",".mp3",".wav",".ogg",".m4a",".mp4",".mov",".webm",".avi",".jpg",".jpeg",".png",".gif",".webp",".heic",".pem",".key",".p12",".pfx",".sqlite",".db",".docx",".pdf"}
    key_patterns=[r"-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----",r"\b(?:ghp_|github_pat_|sk-proj-|sk-ant-)[A-Za-z0-9_-]{20,}",r"\bAKIA[A-Z0-9]{16}\b",r"(?i)(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*['\"][A-Za-z0-9_./+=-]{20,}['\"]"]
    for p in ROOT.rglob("*"):
        rel=p.relative_to(ROOT)
        if any(part in skip for part in rel.parts):continue
        require(not p.is_symlink(),f"Symlink in repository: {rel}")
        if not p.is_file():continue
        require(p.suffix.lower() not in bad_ext and not p.name.startswith(".env"),f"Unexpected binary/private file: {rel}")
        require(p.stat().st_size<1_000_000,f"Unexpected large file: {rel}")
        text=p.read_text(encoding="utf-8")
        if rel.as_posix()!="tools/repo.py":
            require(not any(re.search(rx,text) for rx in key_patterns), f"Possible credential in {rel}")
            require(not re.search(r"(?i)(?:/workspace/scratch/|/mnt/data/|/home/[a-z0-9_.-]+/|/Users/[a-z0-9_.-]+/|[A-Z]:\\\\Users\\\\)",text),f"Machine-specific path in {rel}")
    for ident in PROFILES:
        d=ROOT/"demos"/ident
        cfg=json_read(d/"content/config.json"); b=json_read(d/"reports/brief.synthetic.json")
        require(not cfg.get("recipient") and not cfg.get("sender") and not any(b["names"].values()),f"Non-synthetic names: {ident}")
        require(b["music"]["mode"]=="none" and cfg.get("music","none")=="none",f"Unexpected audio: {ident}")
    print("Privacy/source heuristic check passed (manual review still required).")
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def smoke_http(directory):
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(directory)))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with urlopen(f"http://127.0.0.1:{server.server_port}/index.html",timeout=5) as response:
            require(response.status==200 and response.read()==(directory/"index.html").read_bytes(),"HTTP response mismatch")
    finally:
        server.shutdown();server.server_close();thread.join(timeout=2)
def verify(checks=None):
    if checks is None: checks=[]
    privacy()
    checks.append("privacy-heuristic")
    # Package verified from the manifest without a Git checkout.
    py(ROOT/"installer/build_release.py")
    archive=ROOT/"dist/love.zip"; digest=hashlib.sha256(archive.read_bytes()).hexdigest()
    checks.append("release-manifest-and-archive")
    with tempfile.TemporaryDirectory(prefix="love-verify-") as tmp:
        tmp=Path(tmp).resolve()
        installed={}
        for host,prefix in (("codex",".agents"),("claude-code",".claude")):
            project=tmp/host;project.mkdir()
            flags=["--scope","project","--project",project]
            package_flags=["--archive",archive,"--sha256",digest] if host=="claude-code" else []
            py(ROOT/"love_skill.py","install",host,*flags,*package_flags)
            status=py(ROOT/"love_skill.py","status",host,*flags,capture=True)
            require("integrity verified" in status,"Install not verified")
            installed[host]=project/prefix/"skills/love"
            catalog=json.loads(py(installed[host]/"scripts/constructor.py","list",capture=True))
            require({p["id"] for p in catalog["profiles"]}==set(PROFILES),"Profile catalog mismatch")
            for ident in PROFILES:
                brief=ROOT/"demos"/ident/"reports/brief.synthetic.json"
                plan=ROOT/"demos"/ident/"reports/plan.json"
                py(installed[host]/"scripts/validate.py","constructor",brief,capture=True)
                py(installed[host]/"scripts/validate.py","plan",plan,capture=True)
                route=json.loads(py(installed[host]/"scripts/constructor.py","route",brief,capture=True))
                require(route["status"]=="ready-for-plan" and route["profileId"]==ident and route["templateId"]=="scene-starter" and route["sceneGenerated"] is False,"Incorrect route for "+ident)
            print(host+": clean install, 5 validated profile routes.")
            checks.append(host+": install-integrity-and-five-routes")
        # Deterministically reproduce the already-created examples, not an AI generation claim.
        active=installed["codex"]
        for ident,filename in PROFILES.items():
            source=ROOT/"demos"/ident
            staging=tmp/"sites"/ident
            shutil.copytree(source,staging,ignore=shutil.ignore_patterns("dist",filename,"__pycache__","qa.html"))
            require(not (staging/filename).exists() and not (staging/"dist").exists(),"Output already existed")
            for name,rel in (("motion.js","animations/motion.js"),("love-components.js","components/love-components.js")):
                canonical=active/"assets"/rel
                require((staging/"assets"/name).read_bytes()==canonical.read_bytes(),"Shared resource differs from verified installed skill: "+ident)
                shutil.copyfile(canonical,staging/"assets"/name)
            py(staging/"build_preview.py")
            result=staging/filename
            require(result.is_file() and result.read_bytes()==(source/filename).read_bytes(),"Non-reproducible HTML: "+ident)
            require(result.read_bytes()==(staging/"dist/index.html").read_bytes(),"Dist output differs: "+ident)
            html=result.read_text(encoding="utf-8")
            require(not re.search(r"<(?:script|link)\b[^>]*(?:src|href)\s*=",html,re.I),"External dependency in "+ident)
            script=re.findall(r"<script>(.*?)</script>",html,re.S)
            require(len(script)==1,"Missing standalone executable JS")
            js=staging/"compiled-check.js";js.write_text(script[0],encoding="utf-8")
            run(["node","--check",js])
            py(active/"scripts/check-output.py",staging/"dist")
            smoke_http(staging/"dist")
            print(ident+": deterministic offline build, JS syntax, static smoke and localhost HTTP passed.")
            checks.append(ident+": reproducible-build-syntax-static-http")
        for host in installed:
            py(ROOT/"love_skill.py","uninstall",host,"--scope","project","--project",tmp/host,"--yes")
            require(not installed[host].exists(),"Uninstall did not clean target")
            checks.append(host+": uninstall")
    test()
    checks.append("unit-test-suites")
    print("Repository verification passed: 2 managed hosts, 10 profile routes, 5 reproducible demos, all unit tests.")
def verify_report(destination):
    """Record this run, including completed stages when verification fails."""
    destination=Path(destination)
    destination.parent.mkdir(parents=True,exist_ok=True)
    report={
        "schemaVersion":1,
        "startedAt":datetime.now(timezone.utc).isoformat(),
        "environment":{"system":platform.system(),"python":platform.python_version()},
        "status":"running",
        "passedChecks":[],
        "notRun":["native-model-e2e","browser-visual-qa","full-accessibility-audit","security-audit"],
    }
    # Clear older success before running, including for an interrupted run.
    destination.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    started=time.monotonic()
    try:
        verify(report["passedChecks"])
        report["status"]="passed"
    except BaseException as error:
        report["status"]="failed"
        # Do not record subprocess arguments or machine-specific paths.
        report["failure"]={"type":type(error).__name__}
        raise
    finally:
        report["finishedAt"]=datetime.now(timezone.utc).isoformat()
        report["durationSeconds"]=round(time.monotonic()-started,3)
        destination.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("action",choices=["build","test","verify","privacy"])
    p.add_argument("--report",type=Path,help="Write current verification results as JSON (verify only)")
    args=p.parse_args()
    if args.report is not None:
        if args.action!="verify":p.error("--report is only supported for verify")
        verify_report(args.report)
        return
    {"build":build,"test":test,"verify":verify,"privacy":privacy}[args.action]()
if __name__=="__main__":main()
