"""LOVE 0.1.3 portable installer. Python 3.10+, standard library only."""
import argparse
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import sys
import tempfile
import urllib.parse
import urllib.request
import uuid
import zipfile

VERSION = "0.1.3"
ROOT = Path(__file__).resolve().parents[1]
META = ".love-install.json"
MAX = 20 * 1024 * 1024
MAX_FILES = 1000
HOSTS = {"codex":(".agents","$love"), "claude-code":(".claude","/love")}
SEMVER = re.compile(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)")
HEX = re.compile(r"[a-f0-9]{64}")
ALLOWED = {"agents","references","assets","schemas","scripts"}

class InstallError(Exception): pass

def require(ok, message):
    if not ok: raise InstallError(message)

def sha(data): return hashlib.sha256(data).hexdigest()

def version(v):
    require(isinstance(v,str) and SEMVER.fullmatch(v), "Invalid stable version")
    return tuple(map(int,v.split(".")))

def path_ok(s):
    require(isinstance(s,str) and s and "\\" not in s and ":" not in s and "\x00" not in s, "Unsafe path")
    p=PurePosixPath(s)
    require(not p.is_absolute() and s==p.as_posix() and all(x not in {".",".."} and not x.startswith(".") and not x.endswith((".", " ")) and not any(c in x for c in '<>:"|?*') and x.split(".")[0].upper() not in {"CON","PRN","AUX","NUL",*(f"COM{i}" for i in range(1,10)),*(f"LPT{i}" for i in range(1,10))} for x in p.parts), "Unsafe path")
    require(s=="SKILL.md" or (len(p.parts)>1 and p.parts[0] in ALLOWED), "Unexpected package path")
    return p

def link_like(path):
    if path.is_symlink(): return True
    try: return bool(getattr(path.lstat(), "st_file_attributes", 0) & 0x400)
    except FileNotFoundError: return False

def files_at(root,ignore_meta=False):
    require(root.is_dir() and not link_like(root),"Invalid package directory")
    result={}
    for path in sorted(root.rglob("*")):
        if link_like(path): raise InstallError("Symlinks are not allowed")
        if path.is_dir(): continue
        require(path.is_file(),"Unexpected special file")
        rel=path.relative_to(root).as_posix()
        if ignore_meta and rel==META: continue
        path_ok(rel);require(path.stat().st_size<=MAX,"File too large")
        result[rel]=path.read_bytes()
    require(len(result)<=MAX_FILES and sum(map(len,result.values()))<=MAX,"Package too large")
    return result

def manifest_check(manifest, files):
    require(isinstance(manifest,dict) and manifest.get("name")=="love" and manifest.get("format")==1,"Invalid release manifest")
    version(manifest.get("version"))
    hashes=manifest.get("files")
    require(isinstance(hashes,dict) and set(hashes)==set(files),"File set differs from manifest")
    require(len({p.casefold() for p in hashes})==len(hashes),"Case-insensitive filename collision")
    for name,h in hashes.items():
        path_ok(name);require(isinstance(h,str) and HEX.fullmatch(h) and sha(files[name])==h,"Integrity failure")
    skill=files.get("SKILL.md",b"").decode("utf-8")
    require(skill.startswith("---\nname: love\n") and "\ndescription:" in skill.split("\n---",1)[0],"Invalid skill metadata")
    return manifest

def read_source(root):
    m=json.loads((root/"release-manifest.json").read_text(encoding="utf-8"))
    files=files_at(root/"skills"/"love")
    return manifest_check(m,files),files

def read_zip(data, expected):
    require(isinstance(expected,str) and HEX.fullmatch(expected.lower()) and sha(data)==expected.lower(),"Archive SHA-256 mismatch")
    require(len(data)<=MAX,"Archive too large")
    files={};seen=set();manifest=None
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        infos=z.infolist()
        require(len(infos)<=MAX_FILES+1 and sum(i.file_size for i in infos)<=MAX,"Archive too large")
        for i in infos:
            n=i.filename
            require(n.casefold() not in seen and not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and (i.external_attr>>16 & 0o170000) in (0,stat.S_IFREG),"Duplicate or unsupported archive item")
            seen.add(n.casefold())
            if n=="release-manifest.json": manifest=json.loads(z.read(i))
            else:
                require(n.startswith("love/"),"Unexpected archive root")
                rel=n[5:];path_ok(rel);files[rel]=z.read(i)
    return manifest_check(manifest,files),files

def fetch(url):
    # HTTPS only; default TLS certificate verification. Limit redirects by host.
    class Redirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,req,fp,code,msg,headers,newurl):
            u=urllib.parse.urlsplit(newurl)
            require(u.scheme=="https" and u.hostname in {"github.com","api.github.com","release-assets.githubusercontent.com","objects.githubusercontent.com"} and not u.username,"Untrusted redirect")
            return super().redirect_request(req,fp,code,msg,headers,newurl)
    u=urllib.parse.urlsplit(url)
    require(u.scheme=="https" and u.hostname in {"github.com","api.github.com"} and not u.username,"Untrusted release URL")
    opener=urllib.request.build_opener(Redirect())
    with opener.open(urllib.request.Request(url,headers={"User-Agent":"LOVE-installer/"+VERSION}),timeout=20) as r:
        data=r.read(MAX+1);require(len(data)<=MAX,"Download too large");return data

def github_release(repo,tag,digest):
    require(re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+",repo) and all(x not in {".",".."} for x in repo.split("/")),"Invalid owner/repository")
    if tag is None:
        obj=json.loads(fetch(f"https://api.github.com/repos/{repo}/releases/latest"))
        tag=obj["tag_name"];require(not obj.get("draft") and not obj.get("prerelease"),"Not a stable release")
    require(tag.startswith("v"),"Release tag must start with v");version(tag[1:])
    # Digest must come from an independently trusted release receipt.
    data=fetch(f"https://github.com/{repo}/releases/download/{tag}/love.zip")
    m,f=read_zip(data,digest);require(m["version"]==tag[1:],"Tag/version mismatch");return m,f

def managed_paths(host, scope, project=None, home=None, generic_root=None):
    base=Path(project if scope=="project" else home or Path.home()).expanduser().resolve()
    if scope=="project": require(project is not None and base.is_dir(),"Project scope needs an existing --project")
    if host=="generic":
        require(generic_root is not None,"Generic host requires --generic-root (skills directory)")
        raw=Path(generic_root).expanduser().absolute()
        no_links(raw)
        directory=raw.resolve()
        return directory/"love", directory.parent/".love-manager"/directory.name
    prefix=HOSTS[host][0]
    return base/prefix/"skills"/"love",base/prefix/".love-manager"

def no_links(path):
    for p in [path,*path.parents]:
        require(not link_like(p),f"Symlink or reparse point not allowed: {p}")
        if hasattr(p,"is_junction"): require(not p.is_junction(),f"Junction not allowed: {p}")

def load_install(path):
    no_links(path)
    require(path.is_dir(), "Not installed")
    meta=path/META
    require(meta.is_file() and not link_like(meta),"Unmanaged directory; refusing to modify")
    m=json.loads(meta.read_text(encoding="utf-8"))
    return manifest_check(m,files_at(path,True))

@contextlib.contextmanager
def locked(state):
    no_links(state);state.mkdir(parents=True,exist_ok=True)
    lock=state/"lock"
    try: lock.mkdir()
    except FileExistsError: raise InstallError("Another operation or stale lock; inspect before removing it")
    try: yield
    finally: lock.rmdir()

def write_tree(dest,m,files):
    for rel,data in files.items():
        p=dest.joinpath(*path_ok(rel).parts);p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
    (dest/META).write_text(json.dumps(m,indent=2)+"\n",encoding="utf-8")
    load_install(dest)

@contextlib.contextmanager
def staging_directory(parent,prefix):
    """Stage on the target filesystem with its inherited Windows DACL.

    Python's private temporary directory mode (0700) replaces the Windows
    inherited DACL. Renaming its children preserves that restrictive ACL.
    Ordinary mkdir inherits the project's existing policy instead; no ACL
    changes or additional grants are made. POSIX retains private staging.
    """
    if os.name!="nt":
        with tempfile.TemporaryDirectory(prefix=prefix,dir=parent) as directory:
            yield Path(directory)
        return
    for attempt in range(100):
        directory=parent/(prefix+uuid.uuid4().hex)
        try: directory.mkdir()
        except FileExistsError: continue
        break
    else: raise InstallError("Could not allocate staging directory")
    try: yield directory
    finally:
        no_links(directory)
        shutil.rmtree(directory)

def activate(target,state,m,files,updating=False):
    no_links(target);no_links(state);target.parent.mkdir(parents=True,exist_ok=True)
    backup=state/"previous"
    with locked(state):
        had=target.exists()
        if updating:
            old=load_install(target); require(version(m["version"])>version(old["version"]),"Update must increase version")
        else: require(not had,"Target exists; use update or choose a different scope")
        if backup.exists(): load_install(backup)
        with staging_directory(target.parent,".love-stage-") as d:
            work=Path(d);new=work/"new";new.mkdir();write_tree(new,m,files)
            previous=work/"old";older=work/"older"
            if backup.exists(): backup.rename(older)
            try:
                if had: target.rename(previous)
                new.rename(target)
                if had: previous.rename(backup)
            except BaseException:
                # Preserve the old install even if a later rename fails.
                if target.exists() and not new.exists(): target.rename(new)
                if previous.exists(): previous.rename(target)
                elif had and backup.exists(): backup.rename(target)
                if older.exists(): older.rename(backup)
                raise

def rollback(target,state):
    no_links(target); no_links(state)
    with locked(state):
        load_install(target);backup=state/"previous";load_install(backup)
        with staging_directory(target.parent,".love-rollback-") as d:
            old=Path(d)/"old";target.rename(old)
            try:
                backup.rename(target)
                old.rename(backup)
            except BaseException:
                if target.exists(): target.rename(backup)
                if old.exists(): old.rename(target)
                raise

def uninstall(target,state):
    no_links(target);no_links(state)
    with locked(state):
        load_install(target);backup=state/"previous"
        if backup.exists(): load_install(backup)
        # Only managed, verified copies are removed. Other directories are untouched.
        shutil.rmtree(target)
        if backup.exists(): shutil.rmtree(backup)

def status(target):
    no_links(target)
    if not target.exists(): return "not installed"
    return "installed "+load_install(target)["version"]+" (integrity verified)"

def confirm(message,yes):
    require(yes or (sys.stdin.isatty() and input(message+" [y/N] ").strip().lower()=="y"),"Confirmation required; use --yes after reviewing")

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("action",choices=["install","update","status","rollback","uninstall","version"])
    p.add_argument("host",nargs="?",choices=[*HOSTS,"generic"])
    p.add_argument("--scope",choices=["user","project"],default="user")
    p.add_argument("--project",type=Path);p.add_argument("--generic-root",type=Path)
    src=p.add_mutually_exclusive_group();src.add_argument("--archive",type=Path);src.add_argument("--github")
    p.add_argument("--sha256");p.add_argument("--tag");p.add_argument("--yes",action="store_true")
    a=p.parse_args(argv)
    try:
        if a.action=="version": print(VERSION);return 0
        if a.action=="status" and not a.host:
            for h in HOSTS: print(f"{h}: {status(managed_paths(h,a.scope,a.project)[0])}")
            return 0
        require(a.host is not None,"Host required")
        target,state=managed_paths(a.host,a.scope,a.project,generic_root=a.generic_root)
        if a.action=="status": print(status(target));return 0
        if a.action=="rollback": confirm("Rollback LOVE?",a.yes);rollback(target,state)
        elif a.action=="uninstall": confirm("Remove managed LOVE copies?",a.yes);uninstall(target,state)
        else:
            if a.archive:
                require(a.archive.stat().st_size<=MAX,"Archive too large")
                m,f=read_zip(a.archive.read_bytes(),a.sha256)
            elif a.github:
                require(isinstance(a.sha256,str) and HEX.fullmatch(a.sha256.lower()),"Trusted release SHA-256 required")
                m,f=github_release(a.github,a.tag,a.sha256)
            else: m,f=read_source(ROOT)
            if a.action=="update": confirm(f"Update LOVE to {m['version']}?",a.yes)
            activate(target,state,m,f,a.action=="update")
        print(f"{a.action} completed: {target}")
        if a.action in {"install","update","rollback"}: print("Activation:",HOSTS.get(a.host,("","use your host's skill selector"))[1])
        return 0
    except (InstallError,OSError,ValueError,KeyError,TypeError,zipfile.BadZipFile) as e:
        print(f"LOVE: {e}",file=sys.stderr);return 1

if __name__=="__main__": raise SystemExit(main())
