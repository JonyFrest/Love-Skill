"""No-dependency build: embed JSON, CSS and the audited ES modules into the offline preview."""
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def build():
    source=(ROOT/"index.html").read_text(encoding="utf-8")
    cfg=json.dumps(json.loads((ROOT/"content/config.json").read_text(encoding="utf-8")),ensure_ascii=False).replace("</","<\\/")
    source=re.sub(r'(<script id="bloom-config" type="application/json">).*?(</script>)',lambda m:m[1]+cfg+m[2],source,flags=re.S)
    (ROOT/"index.html").write_text(source,encoding="utf-8",newline="\n")
    css=(ROOT/"style.css").read_text(encoding="utf-8")
    files=["assets/motion.js","assets/love-components.js","src/scene.js","src/config.js","main.js"]
    parts=[]
    for name in files:
        s=(ROOT/name).read_text(encoding="utf-8")
        s=re.sub(r'^import .*?;\s*$',"",s,flags=re.M)
        # each module in a private scope to avoid identical identifiers
        exports=re.findall(r'^export function (\w+)',s,flags=re.M)
        s=re.sub(r'^export ', "",s,flags=re.M)
        if name=="main.js":
            bindings="const {drawScene,revealMotion}=MOTION;const {reveal}=COMPONENTS;const {makeRenderer}=SCENE;const {normalizeConfig}=CONFIG;\n"
            parts.append("{"+bindings+s+"}")
        else:
            var={"assets/motion.js":"MOTION","assets/love-components.js":"COMPONENTS","src/scene.js":"SCENE","src/config.js":"CONFIG"}[name]
            parts.append("const "+var+"=(()=>{"+s+"\nreturn {"+",".join(exports)+"};})();")
    js="\n".join(parts).replace("</script","<\\/script")
    out=source.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>').replace('<script type="module" src="./main.js"></script>','<script>'+js+'</script>')
    (ROOT/"Bloom_of_Words.html").write_text(out,encoding="utf-8",newline="\n")
    (ROOT/"dist").mkdir(exist_ok=True)
    (ROOT/"dist/index.html").write_text(out,encoding="utf-8",newline="\n")
if __name__=="__main__":build()
