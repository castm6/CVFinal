"""Groups a plan into parallel waves and rejects cycles or shared files. Run: python3 03-check-plan.py"""
import json, pathlib

def waves(tasks):
    done, result, left = set(), [], list(tasks)
    while left:
        ready = [t for t in left if set(t["needs"]) <= done]
        if not ready:
            raise ValueError("cycle or unknown dependency")
        files = [f for t in ready for f in t["files"]]
        if len(files) != len(set(files)):
            raise ValueError("two parallel tasks edit the same file")
        result.append([t["id"] for t in ready])
        done |= {t["id"] for t in ready}
        left = [t for t in left if t["id"] not in done]
    return result

plan = json.loads((pathlib.Path(__file__).parent / "01-parallel-plan.json").read_text())
assert waves(plan["tasks"]) == [["T1", "T2", "T3"], ["T4"], ["T5"]]
clash = [{"id": i, "needs": [], "files": ["a.js"]} for i in ("A", "B")]
try:
    waves(clash)
    raise SystemExit("clash was not detected")
except ValueError:
    pass
print("PASS")
