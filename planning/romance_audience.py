"""Read the public romance audience projection without inferring individual preferences."""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "public/data/romance-audience-jp-v0.1.json"


def select(q):
    data = json.loads(DATA.read_text(encoding="utf8"))
    if data["id"] != "jp-romance-audience" or data["schemaVersion"] != 1:
        raise ValueError("invalid romance audience data")
    scene = q.get("romanceScene")
    intent = q.get("romanceIntent")
    if scene is not None and not isinstance(scene, str):
        raise ValueError("invalid romance scene")
    if intent is not None and intent not in ("observe", "converse", "compare"):
        raise ValueError("invalid romance intent")
    decision = next((d for d in data["decisions"] if d["id"] == scene), None)
    if decision and (decision["status"] != "HYPOTHESIS" or
                     (intent is not None and decision["intent"] != intent)):
        decision = None
    observations = {o["id"]: o for o in data["observations"]}
    sources = {s["id"]: s for s in data["sources"]}
    evidence = []
    if decision:
        for key in decision["evidenceIds"]:
            observation = observations[key]
            evidence.append({"observation": observation, "source": sources[observation["sourceId"]]})
    return {"id": data["id"], "release": data["release"],
            "status": "HYPOTHESIS" if decision else "UNKNOWN",
            "decision": decision, "evidence": evidence,
            "scenes": [{"id": d["id"], "intent": d["intent"], "trigger": d["trigger"]}
                       for d in data["decisions"]],
            "measurement": data["measurement"],
            "limit": "場面を明示して選択する編集仮説。個人の属性や購入意思の推定には使わない。"}
