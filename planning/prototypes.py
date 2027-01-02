"""Locate existing original prototypes without treating them as market evidence."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STUDIES = (
    ("passenger-ballot-study.json", "participation",
     ("次の車内展示、どれを残す", "passenger-ballot"),
     ("車内展示", "車内"), ("投票", "参加型")),
    ("last-reservation-study.json", "image",
     ("金曜19時の予約", "last-reservation"),
     ("飲食店", "予約", "キャンセル"), ("4コマ", "漫画", "マンガ")), 
    ("meal-cleanup-study.json", "participation",
     ("夕飯の片付け", "meal-cleanup"),
     ("自炊", "献立", "一人分"), ("片付け", "洗い物", "選択", "参加型")),
    ("shadow-owner-study.json", "participation",
     ("影の持ち主", "shadow-owner"),
     ("展示", "立体", "二人用"), ("参加型", "ゲーム", "協力")),
    ("paper-sound-quiz-study.json", "sound",
     ("紙の音、どっち", "paper-sound-quiz"),
     ("紙", "音", "音響"), ("音当て", "クイズ", "聞き比べ")), 
    ("letter-after-close-study.json", "sound",
     ("閉店後の呼び鈴", "letter-after-close"),
     ("音響", "効果音", "音声"), ("謎解き", "推理")),
)

def select(q, norm, used):
    goal = norm(q['goal'])
    excluded = set(q.get('exclude', []))
    results = []
    for filename, kind, names, subjects, contexts in STUDIES:
        if q.get('mediaKind') and q['mediaKind'] != kind:
            continue
        direct = any(norm(term) in goal for term in names)
        subject = any(norm(term) in goal for term in subjects)
        context = any(norm(term) in goal for term in contexts)
        if not direct and not (subject and context):
            continue
        study_path = ROOT / 'data' / filename
        study = json.loads(study_path.read_text(encoding='utf8'))
        artifacts = study.get('artifacts') or [study['artifact']]
        if study['schema'] != 1 or study['status'] != 'prototype' or not artifacts:
            raise ValueError('invalid prototype study')
        for artifact in artifacts:
            path = Path(artifact)
            if (path.parts[:2] != ('planning', 'artifacts') or '..' in path.parts
                    or not (ROOT.parent / path).is_file()):
                raise ValueError('missing prototype artifact')
        if excluded.intersection([study['id'], filename, *artifacts]):
            continue
        results.append(dict(
            id=study['id'], title=study['title'], kind=kind, basis='fiction',
            effect='unmeasured', checked=study['checked'], artifacts=artifacts,
            study='planning/data/' + filename, references=study['references'],
            audience=study['audience'], sourceInfluence=study['sourceInfluence'],
            baseline=study.get('baseline') or study.get('ordinaryBaseline'),
            change=study.get('change') or study.get('comparison'),
            test=study.get('evaluationPlan') or study.get('test')))
    return sorted(results, key=lambda x: x['id'] in used)[:q.get('limit', 3)]
