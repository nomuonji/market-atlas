"""Public discovery and reviewed source selection for the private planning workflow."""
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from xml.etree import ElementTree as ET

DATA = Path(__file__).resolve().parent / "data/romance-sources.json"
TERMS = ("恋愛", "恋人", "婚活", "デート", "交際", "マッチング", "彼氏", "彼女", "お見合い", "結婚", "恋人", "告白")
MAX_BYTES = 2_000_000


def catalog():
    data = json.loads(DATA.read_text(encoding="utf8"))
    if data["schema"] != 1:
        raise ValueError("invalid source catalog")
    sources = {s["id"]: s for s in data["sources"]}
    evidence = {e["id"]: e for e in data["evidence"]}
    if len(sources) != len(data["sources"]) or len(evidence) != len(data["evidence"]):
        raise ValueError("duplicate source")
    for e in evidence.values():
        u = urlsplit(e["url"])
        if (u.scheme != "https" or not u.hostname or u.username or u.password
                or e["source"] not in sources or e["rights"] != "link"
                or e["basis"] != "reported" or not e["locator"] or not e["checkedAt"]):
            raise ValueError("invalid evidence")
    for scene in data["scenes"]:
        if any(k not in evidence for k in scene["evidenceIds"]):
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


def public_url(value):
    try:
        u = urlsplit(value)
        return u.scheme in ("http", "https") and bool(u.hostname) and not u.username and not u.password
    except (TypeError, ValueError):
        return False


def parse_feed(raw, feed_id):
    if len(raw) > MAX_BYTES or re.search(br"<!\s*(DOCTYPE|ENTITY)", raw, re.I):
        raise ValueError("unsafe feed")
    root = ET.fromstring(raw)
    def field(node, name):
        for child in node:
            if child.tag.rsplit("}", 1)[-1] == name:
                return (child.text or "").strip() or child.get("href", "")
        return ""
    results = []
    for item in root.iter():
        if item.tag.rsplit("}", 1)[-1] not in ("item", "entry"):
            continue
        title, url = field(item, "title"), field(item, "link")
        if title and public_url(url) and any(t in title for t in TERMS):
            results.append(dict(title=title[:250], url=url, feed=feed_id,
                                published=field(item, "date") or field(item, "pubDate") or None,
                                status="unreviewed"))
    return results


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("feed redirect requires review")


def fetch(url):
    allowed = {f["url"] for f in catalog()["feeds"]}
    if url not in allowed:
        raise ValueError("unapproved feed")
    request = Request(url, headers={"User-Agent": "MarketAtlasResearch/1.0", "Accept": "application/rss+xml, application/xml, text/xml"})
    with build_opener(NoRedirect()).open(request, timeout=12) as response:
        return response.read(MAX_BYTES + 1)


def watch(reader=fetch, pause=time.sleep):
    statuses, items, seen = [], [], set()
    for i, feed in enumerate(catalog()["feeds"]):
        if i:
            pause(1)
        try:
            found = parse_feed(reader(feed["url"]), feed["id"])
            statuses.append(dict(id=feed["id"], status="ok", candidates=len(found)))
            for item in found:
                key = item["url"].split("#", 1)[0]
                if key not in seen:
                    seen.add(key)
                    items.append(item)
        except (OSError, ValueError, ET.ParseError) as exc:
            statuses.append(dict(id=feed["id"], status="unavailable", error=type(exc).__name__))
    status = "unavailable" if all(s["status"] != "ok" for s in statuses) else (
        "partial" if any(s["status"] != "ok" for s in statuses) else "ok")
    return dict(status=status, feeds=statuses, candidates=items[:40],
                limit="題名による発見候補。原典・反応・権利・文脈の確認前は採用しない。")


if __name__ == "__main__":
    if sys.argv[1:] == ["watch"]:
        result = watch()
    elif len(sys.argv) in (3, 4) and sys.argv[1] == "scene":
        result = select(sys.argv[2], sys.argv[3] if len(sys.argv) == 4 else None)
    else:
        print('{"status":"invalid"}')
        sys.exit(2)
    print(json.dumps(result, ensure_ascii=False))
    if isinstance(result, dict) and result.get("status") == "unavailable":
        sys.exit(3)
