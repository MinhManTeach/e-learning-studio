"""Load a source-checked CSV; never accepts the summary column yccd_tt32_2018.
Usage: python3 scripts/import-verbatim-outcomes.py path/to/source-checked.csv
The importer validates provenance fields, not whether wording is a verbatim quotation.
Review the supplied PDF before committing the generated JSON.
"""
import csv, json, pathlib, sys
required = ['mon','lop','mach_noi_dung','yccd_nguyen_van','file_nguon','trang','link']
with open(sys.argv[1],encoding='utf-8-sig',newline='') as f:
    reader=csv.DictReader(f)
    if not reader.fieldnames or not set(required).issubset(reader.fieldnames):
        raise SystemExit('Thiếu cột nguyên văn và nguồn: '+', '.join(required))
    result=[]
    for number,row in enumerate(reader,2):
        item={k:row[k].strip() for k in required}
        if any(not v for v in item.values()): raise SystemExit(f'Dòng {number}: thiếu nội dung/nguồn')
        item['lop']=int(item['lop']);item['trang']=int(item['trang'])
        if item['lop'] not in range(1,10) or item['trang']<1 or not item['link'].startswith('https://'): raise SystemExit(f'Dòng {number}: lớp/trang/link không hợp lệ')
        result.append(item)
path=pathlib.Path(__file__).resolve().parents[1]/'src/curriculum/verbatim-outcomes.json'
path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(f'Đã nạp {len(result)} YCCĐ có thông tin nguồn; cần người kiểm tra đối chiếu nguyên văn.')
