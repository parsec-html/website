# Used by api-python.mjs. # Reads a .pyi on stdin and prints its public API as JSON.
import ast, json, sys

tree = ast.parse(sys.stdin.read())

def sig(fn, owner=None):
    args = fn.args
    a = ast.unparse(args)
    if owner and a.startswith("self"):
        a = a[4:].lstrip(", ")
    ret = f" -> {ast.unparse(fn.returns)}" if fn.returns else ""
    return f"{fn.name}({a}){ret}"

def decorators(fn):
    return [ast.unparse(d) for d in fn.decorator_list]

def members(body, owner):
    out = []
    for node in body:
        if isinstance(node, ast.FunctionDef):
            if node.name.startswith("_") and node.name != "__init__":
                continue
            decs = decorators(node)
            kind = "property" if "property" in decs else "staticmethod" if "staticmethod" in decs else "overload" if "overload" in decs else "method"
            if any(d.endswith(".setter") for d in decs):
                continue
            entry = {"name": node.name, "kind": kind, "doc": ast.get_docstring(node) or ""}
            if kind == "property":
                entry["type"] = ast.unparse(node.returns) if node.returns else ""
            else:
                entry["signature"] = sig(node, owner)
            out.append(entry)
        elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name) and not node.target.id.startswith("_"):
            out.append({"name": node.target.id, "kind": "attribute", "type": ast.unparse(node.annotation), "doc": ""})
        elif isinstance(node, ast.ClassDef) and not node.name.startswith("_"):
            out.append(klass(node, f"{owner}." if owner else ""))
    return out

def klass(node, prefix=""):
    return {"name": node.name, "kind": "class", "bases": [ast.unparse(b) for b in node.bases],
            "doc": ast.get_docstring(node) or "", "members": members(node.body, node.name)}

module = {"doc": ast.get_docstring(tree) or "", "items": [], "submodules": []}
private_classes = {n.name: n for n in tree.body if isinstance(n, ast.ClassDef) and n.name.startswith("_")}
for node in tree.body:
    if isinstance(node, ast.ClassDef) and not node.name.startswith("_"):
        module["items"].append(klass(node))
    elif isinstance(node, ast.FunctionDef) and not node.name.startswith("_"):
        module["items"].append({"name": node.name, "kind": "function", "signature": sig(node), "doc": ast.get_docstring(node) or ""})
    elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
        name, ann = node.target.id, ast.unparse(node.annotation)
        if ann in private_classes:
            c = private_classes[ann]
            module["submodules"].append({"name": name, "doc": ast.get_docstring(c) or "", "members": members(c.body, None)})
        elif not name.startswith("_") or name == "__version__":
            module["items"].append({"name": name, "kind": "attribute", "type": ann, "doc": ""})
    elif isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
        name = node.targets[0].id
        if not name.startswith("_") and name[0].isupper():
            module["items"].append({"name": name, "kind": "alias", "value": ast.unparse(node.value), "doc": ""})
print(json.dumps(module, indent=1))
