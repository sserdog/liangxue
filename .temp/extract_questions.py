import json
import re
import sys

import pdfplumber

source = sys.argv[1]
out = sys.argv[2]

with pdfplumber.open(source) as pdf:
    pages = [page.extract_text() or "" for page in pdf.pages]

text = "\n".join(pages)
text = re.sub(r"两学题库｜逐题深度解析（联网知识点核校）\n", "", text)
text = re.sub(r"\n\d+\n", "\n", text)

sections = []
for subject in ("教育学", "心理学"):
    start = text.find("\n" + subject + "\n")
    if start < 0:
        continue
    end = len(text)
    for other in ("教育学", "心理学"):
        pos = text.find("\n" + other + "\n", start + 2)
        if pos >= 0:
            end = min(end, pos)
    sections.append((subject, text[start:end]))

type_names = ("判断题", "单选题", "多选题")
questions = []
for subject, body in sections:
    positions = [(body.find("\n" + kind + "\n"), kind) for kind in type_names]
    positions = [(p, k) for p, k in positions if p >= 0]
    positions.sort()
    for index, (start, kind) in enumerate(positions):
        end = positions[index + 1][0] if index + 1 < len(positions) else len(body)
        chunk = body[start:end]
        matches = list(re.finditer(r"(?m)^(\d+)\.\s+", chunk))
        for n, match in enumerate(matches):
            item = chunk[match.end(): matches[n + 1].start() if n + 1 < len(matches) else len(chunk)].strip()
            ans = re.search(r"\n答案：([^\n]+)", item)
            exp = re.search(r"\n解析：([\s\S]+)$", item)
            if not ans or not exp:
                continue
            question = item[:ans.start()].strip().replace("\n", "")
            answer = ans.group(1).strip()
            explanation = re.sub(r"\s+", " ", exp.group(1).strip())
            options = []
            if kind != "判断题":
                flat = re.sub(r"\s+", " ", question)
                option_matches = list(re.finditer(r"([A-D])\.\s*", flat))
                if option_matches:
                    stem = flat[:option_matches[0].start()].strip()
                    for i, option_match in enumerate(option_matches):
                        option_end = option_matches[i + 1].start() if i + 1 < len(option_matches) else len(flat)
                        options.append({"key": option_match.group(1), "text": flat[option_match.end():option_end].strip()})
                    question = stem
            questions.append({"id": f"{subject}-{kind}-{match.group(1)}", "subject": subject, "type": kind, "question": question, "options": options, "answer": answer, "explanation": explanation})

with open(out, "w", encoding="utf-8") as f:
    json.dump(questions, f, ensure_ascii=False, separators=(",", ":"))
print(json.dumps({"count": len(questions), "counts": {s: sum(q['subject']==s for q in questions) for s in ('教育学','心理学')}}, ensure_ascii=False))
