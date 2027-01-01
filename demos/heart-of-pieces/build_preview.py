"""Build offline preview from editable HTML, JSON, CSS, and local ES modules."""
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def build():
    source=(ROOT/"index.html").read_text(encoding="utf-8")
    cfg=json.dumps(json.loads((ROOT/"content/config.json").read_text(encoding="utf-8")),ensure_ascii=False).replace("</","<\\/")
    source=re.sub(r'(<script id="heart-config" type="application/json">).*?(</script>)',lambda m:m[1]+cfg+m[2],source,flags=re.S)
    (ROOT/"index.html").write_text(source,encoding="utf-8",newline="\n")
    css=(ROOT/"style.css").read_text(encoding="utf-8")
    modules=[("assets/motion.js","MOTION"),("assets/love-components.js","COMPONENTS"),("src/config.js","CONFIG"),("src/scene.js","SCENE"),("main.js",None)]
    chunks=[]
    for name,var in modules:
        s=(ROOT/name).read_text(encoding="utf-8")
        s=re.sub(r'^import .*?;\s*$',"",s,flags=re.M)
        exports=re.findall(r'^export function (\w+)',s,flags=re.M)
        s=re.sub(r'^export ',"",s,flags=re.M)
        if var:chunks.append("const "+var+"=(()=>{"+s+"\nreturn {"+",".join(exports)+"};})();")
        else:chunks.append("{const {drawScene}=MOTION;const {reveal}=COMPONENTS;const {normalizeConfig}=CONFIG;const {makeRenderer}=SCENE;\n"+s+"}")
    js="\n".join(chunks).replace("</script","<\\/script")
    out=source.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>').replace('<script type="module" src="./main.js"></script>','<script>'+js+'</script>')
    (ROOT/"Heart_of_Pieces.html").write_text(out,encoding="utf-8",newline="\n")
    (ROOT/"dist").mkdir(exist_ok=True)
    (ROOT/"dist/index.html").write_text(out,encoding="utf-8",newline="\n")
if __name__=="__main__":build()
