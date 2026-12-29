"""Manually reviewed public sources for the private planning workflow."""
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

DATA = Path(__file__).resolve().parent / "data/romance-sources.json"


def catalog():
    data = json.loads(DATA.read_text(encoding="utf8"))
    if data["schema"] != 1:
        raise ValueError("invalid source catalog")
    sources = {s["id"]: s for s in data["sources"]}
    evidence = {e["id"]: e for e in data["evidence"]}
    scenes = {s["id"]: s for s in data["scenes"]}
    if (len(sources) != len(data["sources"]) or len(evidence) != len(data["evidence"])
            or len(scenes) != len(data["scenes"])):
        raise ValueError("duplicate source")
    for e in evidence.values():
        u = urlsplit(e["url"])
        if (u.scheme != "https" or not u.hostname or u.username or u.password
                or e["source"] not in sources or e["rights"] != "link"
                or e["basis"] != "reported" or not e["locator"] or not e["checkedAt"]):
            raise ValueError("invalid evidence")
    for scene in scenes.values():
        if not scene["evidenceIds"] or any(k not in evidence for k in scene["evidenceIds"]):
            raise ValueError("missing evidence")
    return data


def select(scene_id, intent=None):
    data = catalog()
    scene = next((s for s in data["scenes"] if s["id"] == scene_id
                  and (intent is None or s["intent"] == intent)), None)
    if not scene:
        return None
    evidence = {e["id"]: e for e in data["evidence"]}
    sources = {s["id"]: s for s in data["sources"]}
    return dict(scene=scene, evidence=[dict(observation=evidence[k],
                source=sources[evidence[k]["source"]]) for k in scene["evidenceIds"]])


if __name__ == "__main__":
    if len(sys.argv) in (3, 4) and sys.argv[1] == "scene":
        print(json.dumps(select(sys.argv[2], sys.argv[3] if len(sys.argv) == 4 else None),
                         ensure_ascii=False))
    else:
        print('{"status":"invalid"}')
        sys.exit(2)
