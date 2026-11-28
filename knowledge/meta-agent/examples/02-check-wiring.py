"""Checks agent/skill wiring. Run from the repo root: python3 knowledge/meta-agent/examples/02-check-wiring.py"""
import pathlib, re

root = pathlib.Path(__file__).resolve().parents[3]
skills = {p.parent.name for p in root.glob(".claude/skills/*/SKILL.md")}
used, errors, spawners = set(), [], []
for path in sorted(root.glob(".claude/agents/*.md")):
    front = path.read_text().split("---")[1]
    name = re.search(r"^name: (\S+)$", front, re.M).group(1)
    listed = re.findall(r"^  - (\S+)$", front, re.M)
    used |= set(listed)
    if name != path.stem: errors.append(f"{path.name}: name mismatch")
    if len(listed) > 32: errors.append(f"{name}: more than 32 skills")
    errors += [f"{name}: missing skill {s}" for s in listed if s not in skills]
    tools = re.search(r"^tools: (.*)$", front, re.M).group(1)
    if re.search(r"\bAgent\b", tools): spawners.append(name)
    if not (root / "knowledge" / name / "docs").is_dir(): errors.append(f"{name}: no knowledge docs")
errors += [f"unused skill {s}" for s in sorted(skills - used)]
if spawners != ["orchestrator"]: errors.append(f"agents with Agent tool: {spawners}")
assert not errors, "\n".join(errors)
print("PASS", len(list(root.glob(".claude/agents/*.md"))), "agents,", len(skills), "skills")
