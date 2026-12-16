"""Internal offline benchmark. No customer IDs, invoice IDs or raw rows in output."""
import collections, datetime as dt, hashlib, io, itertools, json, math, re, sys, unittest, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

CUTOFF=dt.date(2011,10,1)
EXPECTED_SHA="f5385cbb54bbebf7196389109c6b0621faab0c304e3702548165e71c84aede8b"
NS="{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
def load(path):
    raw=Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=EXPECTED_SHA: raise ValueError("archive hash mismatch")
    bags={}; rows=filtered=0
    with zipfile.ZipFile(io.BytesIO(raw)) as outer:
        names=[n for n in outer.namelist() if n.lower().endswith(".xlsx")]
        assert len(names)==1 and outer.getinfo(names[0]).file_size<100_000_000
        with zipfile.ZipFile(io.BytesIO(outer.read(names[0]))) as book:
            strings=[]
            with book.open("xl/sharedStrings.xml") as source:
                for _,e in ET.iterparse(source,events=("end",)):
                    if e.tag==NS+"si":
                        strings.append("".join(t.text or "" for t in e.iter(NS+"t"))); e.clear()
            wanted=["InvoiceNo","StockCode","Description","Quantity","UnitPrice","Country","InvoiceDate"]
            cols=None
            with book.open("xl/worksheets/sheet1.xml") as source:
                for _,e in ET.iterparse(source,events=("end",)):
                    if e.tag!=NS+"row": continue
                    record={}
                    for cell in e.findall(NS+"c"):
                        col="".join(c for c in cell.attrib["r"] if c.isalpha())
                        v=cell.find(NS+"v"); val=v.text if v is not None and v.text is not None else ""
                        if cell.get("t")=="s" and val: val=strings[int(val)]
                        elif cell.get("t")=="inlineStr": val="".join(t.text or "" for t in cell.iter(NS+"t"))
                        record[col]=val
                    e.clear()
                    if cols is None:
                        byname={v:k for k,v in record.items()}
                        cols=[byname[k] for k in wanted]; continue
                    rows+=1
                    invoice,sku,label,qty,price,country,date=(record.get(c,"") for c in cols)
                    invoice,sku,label=invoice.strip(),sku.strip(),label.strip()
                    if not (re.fullmatch(r"\d{6}",invoice) and re.fullmatch(r"\d{5}[A-Z]*",sku) and label and country=="United Kingdom" and float(qty)>0 and float(price)>0):
                        filtered+=1; continue
                    day=dt.date(1899,12,30)+dt.timedelta(days=int(float(date)))
                    assert dt.date(2010,12,1)<=day<=dt.date(2011,12,9)
                    if invoice not in bags: bags[invoice]=(day,set())
                    assert bags[invoice][0]==day,"invoice dates disagree"
                    bags[invoice][1].add(sku)
    assert (rows,filtered,len(bags))==(541909,59880,17899), "source coverage mismatch"
    return bags

def fit(train):
    counts=collections.Counter(); pairs=collections.defaultdict(collections.Counter)
    for basket in train:
        counts.update(basket)
        for a,b in itertools.combinations(sorted(basket),2):
            pairs[a][b]+=1; pairs[b][a]+=1
    pop=sorted(counts,key=lambda a:(-counts[a],a))
    return counts,pairs,pop

def recommendations(anchor,counts,pairs,pop,mode,k=5):
    if mode not in ("popular","joint","lift"): raise ValueError("unknown mode")
    neighbors=pairs.get(anchor,{})
    if mode=="popular": ranked=[]
    elif mode=="joint": ranked=sorted(neighbors,key=lambda b:(-neighbors[b],b))
    else: ranked=sorted((b for b,n in neighbors.items() if n>=5),key=lambda b:(-neighbors[b]/counts[b],-neighbors[b],b))
    result=[]; seen={anchor}
    for sku in itertools.chain(ranked,pop):
        if sku in seen: continue
        seen.add(sku); result.append(sku)
        if len(result)==k: break
    return result

def evaluate(bags,cutoff=CUTOFF,k=5):
    train=[s for d,s in bags.values() if d<cutoff]
    test=[(i,s) for i,(d,s) in bags.items() if d>=cutoff]
    assert train and test
    counts,pairs,pop=fit(train)
    methods=("popular","joint","lift")
    metrics={m:collections.Counter() for m in methods}
    bands={b:{m:collections.Counter() for m in methods} for b in ("2-5","6-20","21+")}
    n=known_anchor=known_targets=total_targets=0
    cache={}
    for invoice,basket in test:
        if len(basket)<2: continue
        # One anchor per order; deterministic, independent of training popularity and outcomes.
        anchor=min(basket,key=lambda sku:hashlib.sha256(("atlas-v1|"+invoice+"|"+sku).encode()).digest())
        targets=basket-{anchor}; n+=1; known_anchor+=anchor in counts
        known_targets+=sum(t in counts for t in targets); total_targets+=len(targets)
        band="2-5" if len(basket)<=5 else "6-20" if len(basket)<=20 else "21+"
        for m in methods:
            key=(anchor,m)
            if key not in cache: cache[key]=recommendations(anchor,counts,pairs,pop,m,k)
            rec=cache[key]; hits=len(targets.intersection(rec))
            for tally in (metrics[m],bands[band][m]):
                tally.update({"orders":1,"hits":int(hits>0),"recall_sum":hits/len(targets),"precision_sum":hits/k})
    def summarize(m):
        return {"orders":m["orders"],"hit_orders":m["hits"],"hit_at_5":m["hits"]/m["orders"] if m["orders"] else None,"macro_recall_at_5":m["recall_sum"]/m["orders"] if m["orders"] else None,"precision_at_5":m["precision_sum"]/m["orders"] if m["orders"] else None}
    return {"status":"internal_research_only","cutoff":str(cutoff),"k":k,"train_orders":len(train),"test_orders":len(test),"test_multi_item_orders":n,"train_skus":len(counts),"known_anchors":known_anchor,"known_targets":known_targets,"total_targets":total_targets,"methods":{m:summarize(v) for m,v in metrics.items()},"basket_size_strata":{b:{m:summarize(v) for m,v in a.items()} for b,a in bands.items()},"limitations":["One deterministic SKU anchor per held-out multi-item invoice; remaining SKUs are targets, not chronological additions.","Training-only popularity and associations; unseen anchors fallback to popularity, unseen targets remain in denominator.","Lift requires five training co-occurrences; other methods have no support threshold. Ties use SKU. Both association methods fill with popularity.","Historical single UK retailer including wholesale, positive rows only, returns not netted; not an online test, consumer taste, or conversion estimate."]}

class Regression(unittest.TestCase):
    def test_training_only_and_fallback(self):
        counts,pairs,pop=fit([{"A","B"},{"A","B"},{"C","D"},{"C","E"},{"C","F"}])
        self.assertEqual(recommendations("A",counts,pairs,pop,"joint",2),["B","C"])
        self.assertEqual(recommendations("A",counts,pairs,pop,"popular",2),["C","B"])
        self.assertEqual(recommendations("UNKNOWN",counts,pairs,pop,"lift",2),["C","A"])
        self.assertNotIn("UNKNOWN",recommendations("A",counts,pairs,pop,"joint",5))
    def test_temporal_holdout_unseen_targets(self):
        t=dt.date(2011,1,1); u=CUTOFF
        data={"a":(t,{"A","B"}),"b":(t,{"A","B"}),"c":(u,{"A","Z"}),"d":(u,{"Z"})}
        out=evaluate(data)
        self.assertEqual(out["train_skus"],2); self.assertEqual(out["test_multi_item_orders"],1)
        self.assertEqual(out["test_orders"],2); self.assertEqual(out["total_targets"],1)
        self.assertNotIn("Z",json.dumps(out))
        self.assertEqual(out["methods"]["joint"]["orders"],1)
        self.assertEqual(out["methods"]["popular"]["orders"],1)
    def test_lift_support(self):
        counts,pairs,pop=fit([{"A","B"}]*5+[{"A","C"}]*4+[{"B","D"}]*10)
        self.assertEqual(recommendations("A",counts,pairs,pop,"lift",1),["B"])

if __name__=="__main__":
    if sys.argv[1:]==["--test"]: unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv)==2:
        result=evaluate(load(sys.argv[1]))
        print("HOLDOUT_SUMMARY="+json.dumps(result,separators=(",",":"),allow_nan=False))
    else: raise SystemExit("expected --test or pinned source archive")
