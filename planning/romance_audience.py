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
    from romance_sources import catalog, select as select_sources
    reviewed = select_sources(scene, intent)
    if not decision and reviewed:
        s = reviewed["scene"]
        decision = dict(s, status="HYPOTHESIS", evidenceIds=[])
    observations = {o["id"]: o for o in data["observations"]}
    sources = {s["id"]: s for s in data["sources"]}
    evidence = []
    if decision:
        for key in decision["evidenceIds"]:
            observation = observations[key]
            evidence.append({"observation": observation, "source": sources[observation["sourceId"]]})
    result = {"id": data["id"], "release": data["release"],
            "status": "HYPOTHESIS" if decision else "UNKNOWN",
            "decision": decision, "evidence": evidence,
            "scenes": [{"id": d["id"], "intent": d["intent"], "trigger": d["trigger"]}
                       for d in data["decisions"]],
            "measurement": data["measurement"],
            "limit": "場面を明示して選択する編集仮説。個人の属性や購入意思の推定には使わない。"}
    if reviewed:
        related = next((d for d in data["decisions"] if d["id"] == reviewed["scene"]["marketScene"]), None)
        if related is None:
            raise ValueError("missing related market scene")
        result["reviewedSources"] = reviewed
        result["marketReference"] = {"id": data["id"], "release": data["release"],
            "scene": related["id"], "relation": "analogy",
            "limit": "関連する編集仮説。原典の個別事例と同一観測ではない。"}

    for s in catalog()["scenes"]:
        if not any(x["id"] == s["id"] for x in result["scenes"]):
            result["scenes"].append({k:s[k] for k in ("id", "intent", "trigger")})
    return result
