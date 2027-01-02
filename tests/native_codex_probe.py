"""Optional real Codex discovery probe: no model invocation, no user settings."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[1]

def main():
    executable=shutil.which("codex")
    if not executable:
        print("NOT RUN: Codex CLI not found"); return 2
    with tempfile.TemporaryDirectory() as tmp:
        project=Path(tmp)
        subprocess.run(["git","init","-q",str(project)],check=True)
        subprocess.run([sys.executable,"-B",str(ROOT/"love_skill.py"),"install","codex","--scope","project","--project",str(project)],check=True,capture_output=True)
        home=project/"codex-home";home.mkdir()
        request=[
            {"id":1,"method":"initialize","params":{"clientInfo":{"name":"love-discovery","version":"0.1.0"}}},
            {"method":"initialized"},
            {"id":2,"method":"skills/list","params":{"cwds":[str(project)],"forceReload":True}}
        ]
        # Native app-server reads line-delimited JSON; keep stdin open for the responses.
        p=subprocess.Popen([executable,"app-server"],cwd=project,env=dict(os.environ,CODEX_HOME=str(home)),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
        import queue,threading
        q=queue.Queue()
        def read():
            for line in p.stdout:
                try:q.put(json.loads(line))
                except ValueError:pass
        threading.Thread(target=read,daemon=True).start()
        def send(m):p.stdin.write(json.dumps(m)+"\n");p.stdin.flush()
        def response(n):
            while True:
                r=q.get(timeout=20)
                if r.get("id")==n:return r
        try:
            send(request[0]); assert "result" in response(1)
            send(request[1]); send(request[2]); result=response(2)
            skills=[s for e in result["result"]["data"] for s in e["skills"] if s["name"]=="love"]
            assert len(skills)==1 and skills[0]["enabled"] and skills[0]["scope"]=="repo"
            assert Path(skills[0]["path"])==project/".agents/skills/love/SKILL.md"
            print(json.dumps({"name":"love","enabled":skills[0]["enabled"],"scope":skills[0]["scope"],"path":".agents/skills/love/SKILL.md","displayName":skills[0].get("interface",{}).get("displayName"),"check":"native discovery only"},indent=2))
        finally:
            if os.name=="nt":
                subprocess.run(["taskkill","/PID",str(p.pid),"/T","/F"],check=True,capture_output=True)
            else:
                p.terminate()
            p.wait(timeout=5)
    return 0

if __name__=="__main__":raise SystemExit(main())
