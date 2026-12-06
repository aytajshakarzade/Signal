import re,sys,json,glob
out=set()
for f in glob.glob('public/assets/v*.js')+['public/assets/app.js','public/assets/interactions.js']:
    s=open(f).read()
    for m in re.finditer(r"(?:\bt|toast|stateBox\([^,]*|confirmLabel:|title:|label:)\s*\(?\s*'((?:[^'\\]|\\.){2,300})'", s):
        v=m.group(1).replace("\\'","'")
        if re.search('[əğışçƏĞŞÇİ]',v) and '${' not in v: out.add(v)
    for m in re.finditer(r"'((?:[^'\\]|\\.){2,300})'", s):
        v=m.group(1)
        if re.search('[əğışçƏĞŞÇİ]',v) and '${' not in v and not v.startswith(('/','#','.','[')) and '<' not in v: out.add(v.replace("\\'","'"))
json.dump(sorted(out),open('/tmp/jsstr.json','w'),ensure_ascii=False)
print(len(out))
