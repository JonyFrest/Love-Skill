"""Static smoke check, not an exhaustive security or accessibility audit."""
import argparse
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.lang=False;self.viewport=False;self.title=False;self.main=False;self.refs=[];self.warnings=[]
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag=="html": self.lang=bool(attrs.get("lang"))
        if tag=="meta" and attrs.get("name")=="viewport": self.viewport=True
        if tag=="title": self.title=True
        if tag=="main": self.main=True
        if tag=="img" and "alt" not in attrs: self.warnings.append("image missing alt")
        if tag=="audio" and "autoplay" in attrs: self.warnings.append("audio autoplay")
        if tag=="base": self.warnings.append("base URL requires manual review")
        if tag in {"img","script","audio","video","source","iframe","link"}:
            ref=attrs.get("src") or attrs.get("href")
            if ref: self.refs.append(ref)
def check(root):
    root=root.resolve(); issues=[];pages=[]
    for page in sorted(root.rglob("*.html")):
        if any(x in {"node_modules",".git"} for x in page.relative_to(root).parts): continue
        if not page.resolve().is_relative_to(root): issues.append("HTML path escapes project"); continue
        pages.append(page)
        parser=Page();parser.feed(page.read_text(encoding="utf-8"))
        rel=page.relative_to(root).as_posix()
        for key in ("lang","viewport","title","main"):
            if not getattr(parser,key): issues.append(f"{rel}: missing {key}")
        for warning in parser.warnings: issues.append(f"{rel}: {warning}")
        for ref in parser.refs:
            u=urlsplit(ref)
            if u.scheme or u.netloc: issues.append(f"{rel}: nonlocal resource needs review");continue
            if not u.path: continue
            target=(root/unquote(u.path).lstrip("/") if u.path.startswith("/") else page.parent/unquote(u.path)).resolve()
            if not target.is_relative_to(root) or not target.is_file(): issues.append(f"{rel}: missing or unsafe resource")
    if not pages: issues.append("No HTML entry found")
    return {"check":"static-smoke","pages":len(pages),"status":"failed" if issues else "passed","issues":issues,"notRun":["browser","visual","accessibility audit","security audit","performance"]}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("project",type=Path);a=p.parse_args()
    r=check(a.project);print(json.dumps(r,indent=2));raise SystemExit(r["status"]!="passed")
