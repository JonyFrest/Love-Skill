"""Discover and validate module manifests; no execution of module resources."""
import argparse
import sys
sys.dont_write_bytecode = True
import json
from pathlib import Path, PurePosixPath
from validate import ROOT, validate

KINDS={"scenario":"scenarios","component":"components","animation":"animations","template":"templates"}

def load_registry(assets=ROOT/"assets"):
    assets=assets.resolve()
    entries={}
    for path in sorted((assets/"registry").glob("*/*/manifest.json")):
        if path.is_symlink() or not path.resolve().is_relative_to(assets): raise ValueError("Unsafe manifest")
        m=validate(json.loads(path.read_text(encoding="utf-8")),"module")
        ident=m["id"]
        if ident in entries or path.parent.name!=ident or path.parent.parent.name!=KINDS[m["kind"]]:
            raise ValueError(f"Duplicate or misplaced module {ident}")
        for resource in m["resources"]:
            q=PurePosixPath(resource)
            if not resource or q.is_absolute() or ".." in q.parts or "\\" in resource or ":" in resource:
                raise ValueError("Unsafe resource")
            rp=assets.joinpath(*q.parts)
            if not rp.exists() or not rp.resolve().is_relative_to(assets): raise ValueError("Missing or unsafe resource")
        entries[ident]=m
    if not entries: raise ValueError("Empty registry")
    for m in entries.values():
        for dep in m["dependencies"]:
            if dep not in entries: raise ValueError("Unknown dependency")
    visiting=set(); done=set()
    def visit(key):
        if key in visiting: raise ValueError("Cyclic dependency")
        if key in done: return
        visiting.add(key)
        for d in entries[key]["dependencies"]: visit(d)
        visiting.remove(key);done.add(key)
    for key in entries: visit(key)
    return list(entries.values())

def select_profile(complexity="simple", spatial=False, available=True, existing_app=False):
    if not available: return "static"
    if spatial: return "scene"
    if complexity=="complex" or existing_app: return "app"
    return "static"

if __name__=="__main__":
    p=argparse.ArgumentParser();sub=p.add_subparsers(dest="cmd",required=True)
    l=sub.add_parser("list")
    l.add_argument("--kind",choices=sorted(KINDS));l.add_argument("--profile",choices=["static","app","scene"]);l.add_argument("--tag")
    q=sub.add_parser("profile");q.add_argument("--complexity",choices=["simple","complex"],default="simple");q.add_argument("--spatial",action="store_true");q.add_argument("--static-only",action="store_true");q.add_argument("--existing-app",action="store_true")
    a=p.parse_args()
    if a.cmd=="profile": print(select_profile(a.complexity,a.spatial,not a.static_only,a.existing_app))
    else: print(json.dumps([m for m in load_registry() if (not a.kind or m["kind"]==a.kind) and (not a.profile or a.profile in m["compatibility"]["profiles"]) and (not a.tag or a.tag in m["tags"])],ensure_ascii=False,indent=2))
