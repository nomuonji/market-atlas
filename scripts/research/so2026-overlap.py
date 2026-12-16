# Schema-only diagnostic; no respondent values or free text.
import csv, json, os, re
from pathlib import Path
root=Path(os.environ['RUNNER_TEMP'])/'so2026'
with (root/'results.csv').open(encoding='utf-8-sig',newline='') as f:
    fields=next(csv.reader(f))
print('SCHEMA_TECH_FIELDS='+json.dumps([v for v in fields if re.search(r'language|webframe|framework|database|platform|cloud|valid|tech|tool|worked|used',v,re.I)],ensure_ascii=False))
with (root/'schema.csv').open(encoding='utf-8-sig',newline='') as f:
    reader=csv.DictReader(f)
    print('SCHEMA_HEADERS='+json.dumps(reader.fieldnames))
    # This is the questionnaire metadata file, never the response file.
    n=0
    for row in reader:
        text=' '.join(str(v or '') for v in row.values())
        if re.search(r'language|web framework|database|cloud platform|cloud service|valid_response|programming language|worked with|past year|past 12 months',text,re.I):
            print('QUESTION_METADATA='+json.dumps(row,ensure_ascii=False)[:2200])
            n+=1
            if n>=45: break
