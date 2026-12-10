"""Import verbatim text and optional book-to-ID mapping, preserving source strings.
Usage: python3 scripts/import-verbatim-outcomes.py outcomes.csv [book-mapping.csv]
Optional sua_doi and can_doi_chieu columns allow reviewed amendments without code changes.
The importer checks references/provenance, not whether quotations match the original PDF.
"""
import csv, json, pathlib, sys, re
root=pathlib.Path(__file__).resolve().parents[1]
reviewed_tt17='--reviewed-tt17' in sys.argv
args=[a for a in sys.argv[1:] if a!='--reviewed-tt17']
required=['id','mon','lop','mach_noi_dung','yccd_nguyen_van','file_nguon','trang','link','nhan']
def canonical(mon):
    return 'Ngoại ngữ 1' if mon=='Ngoại ngữ 1 (Tiếng Anh)' else 'Tin học và Công nghệ' if mon.startswith('Tin học và Công nghệ (') else mon
def load(path):
    with open(path,encoding='utf-8-sig',newline='') as f: return list(csv.DictReader(f))
result=[]
for number,row in enumerate(load(args[0]),2):
    if not all(k in row and row[k].strip() for k in required): raise SystemExit(f'Dòng {number}: thiếu nội dung/nguồn hoặc id')
    item={k:row[k] for k in required} # Preserve quotation bytes/spacing; no trim or paraphrase.
    item['lop']=int(item['lop']);item['trang']=int(item['trang'])
    if item['lop'] not in range(1,10) or item['trang']<1 or not item['link'].startswith('https://'): raise SystemExit(f'Dòng {number}: lớp/trang/link không hợp lệ')
    history=item['mon']=='Lịch sử và Địa lí'
    item['subject']=canonical(item['mon'])
    item['part']='Tin học' if item['mon'].endswith('(Tin học)') else 'Công nghệ' if item['mon'].endswith('(Công nghệ)') else ''
    item['sua_doi']=row.get('sua_doi') or ('cần đối chiếu Thông tư 17/2025' if history and not reviewed_tt17 else '')
    item['needsReview']=row.get('can_doi_chieu',str(history and not reviewed_tt17)).lower() in ['true','1','có']
    result.append(item)
by_id={o['id']:o for o in result}
if len(by_id)!=len(result):raise SystemExit('Trùng id YCCĐ')
books=None
if len(args)>1:
    rows=load(args[1]);keys={}
    for row in rows:
        key=(canonical(row['mon']),int(row['lop']),row['tap'],row['so_bai'],row['ten_bai'],'Tin học' if row['mon'].endswith('(Tin học)') else 'Công nghệ' if row['mon'].endswith('(Công nghệ)') else '')
        if key in keys:raise SystemExit('Trùng khóa bài')
        refs=[] if row['mon'] in ['Tiếng Việt','Ngoại ngữ 1 (Tiếng Anh)'] or 'ôn tập' in row['ten_bai'].lower() else re.findall(r'YCCD-\d+',row['yccd_tt32_2018'])
        for ref in refs:
            if ref not in by_id or (by_id[ref]['mon'],by_id[ref]['lop'])!=(row['mon'],int(row['lop'])):raise SystemExit('Ánh xạ khác môn/lớp: '+ref)
        keys[key]=refs
    books=json.loads((root/'src/curriculum/primaryBooks.json').read_text())
    for book in books:
        key=(book['subject'],book['grade'],book['volume'],book['label'],book['title'],book['part'])
        if key not in keys:raise SystemExit('Thiếu ánh xạ tên bài: '+str(key))
        book['outcomeIds']=keys[key]
(root/'src/curriculum/verbatim-outcomes.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
if books is not None:(root/'src/curriculum/primaryBooks.json').write_text(json.dumps(books,ensure_ascii=False,indent=2)+'\n')
print(f'Đã nạp {len(result)} YCCĐ, giữ nguyên câu chữ và nguồn; ánh xạ {len(books) if books else 0} bài.')
