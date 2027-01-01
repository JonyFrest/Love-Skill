"""Build a deterministic verified Skill ZIP; only refresh manifest from reviewed Git tracked files."""
import argparse
import json
import subprocess
import zipfile
from love_skill import ROOT, VERSION, sha, manifest_check, files_at, read_source

def build(refresh=False):
    if refresh:
        tracked=set(subprocess.check_output(["git","-C",str(ROOT),"ls-files","skills/love"],text=True).splitlines())
        files=files_at(ROOT/"skills"/"love")
        if set("skills/love/"+p for p in files)!=tracked:
            raise ValueError("Release files differ from tracked allowlist; stage reviewed files first")
        m={"format":1,"name":"love","version":VERSION,"files":{p:sha(b) for p,b in files.items()}}
        manifest_check(m,files)
        (ROOT/"release-manifest.json").write_bytes((json.dumps(m,indent=2,sort_keys=True)+"\n").encode())
    m,files=read_source(ROOT)
    if m["version"]!=VERSION:
        raise ValueError("Installer and manifest version mismatch")
    manifest=(json.dumps(m,indent=2,sort_keys=True)+"\n").encode()
    out=ROOT/"dist";out.mkdir(exist_ok=True)
    with zipfile.ZipFile(out/"love.zip","w",zipfile.ZIP_DEFLATED) as z:
        for name,data in [("release-manifest.json",manifest),*(("love/"+p,b) for p,b in sorted(files.items()))]:
            i=zipfile.ZipInfo(name,(2026,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16;z.writestr(i,data)
    (out/"love.zip.sha256").write_bytes((sha((out/"love.zip").read_bytes())+"  love.zip\n").encode())
    print(out/"love.zip")
if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh-manifest",action="store_true",help="Developer-only: review/stage skill changes first")
    build(parser.parse_args().refresh_manifest)
