"""Validate the subset of JSON Schema used by LOVE v1, without dependencies."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TYPES = {"object": dict, "array": list, "string": str, "boolean": bool, "integer": int}

def errors(value, schema, path="$"):
    if "oneOf" in schema:
        if sum(not list(errors(value, option, path)) for option in schema["oneOf"]) != 1:
            yield f"{path}: expected exactly one valid variant"
    if "const" in schema and (value != schema["const"] or type(value) != type(schema["const"])):
        yield f"{path}: expected {schema['const']!r}"
    if "enum" in schema and value not in schema["enum"]:
        yield f"{path}: unsupported value"
    t = schema.get("type")
    if t and type(value) is not TYPES[t]:
        yield f"{path}: expected {t}"
        return
    if isinstance(value, str) and "pattern" in schema and not re.search(schema["pattern"], value):
        yield f"{path}: invalid format"
    if isinstance(value, dict):
        for key in schema.get("required", []):
            if key not in value:
                yield f"{path}.{key}: required"
        for key, item in value.items():
            if key in schema.get("properties", {}):
                yield from errors(item, schema["properties"][key], f"{path}.{key}")
            elif schema.get("additionalProperties") is False:
                yield f"{path}.{key}: unknown field"
    if isinstance(value, list):
        if len(value) < schema.get("minItems", 0):
            yield f"{path}: too few items"
        if schema.get("uniqueItems") and any(item == other for i, item in enumerate(value) for other in value[:i]):
            yield f"{path}: duplicate items"
    if isinstance(value, list) and "items" in schema:
        for i, item in enumerate(value):
            yield from errors(item, schema["items"], f"{path}[{i}]")

def validate(value, kind):
    if kind not in {"brief","plan","module","result","constructor"}:
        raise ValueError("unknown schema")
    schema=json.loads((ROOT/"schemas"/f"{kind}.schema.json").read_text(encoding="utf-8"))
    issues=list(errors(value,schema))
    if issues: raise ValueError("\n".join(issues))
    return value

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("kind",choices=["brief","plan","module","result","constructor"]);p.add_argument("file",type=Path)
    a=p.parse_args()
    try: validate(json.loads(a.file.read_text(encoding="utf-8")),a.kind)
    except (OSError,ValueError) as e: p.exit(1,f"Invalid: {e}\n")
    print("Valid")
