# -*- coding: utf-8 -*-
"""生成 tem4 short 问答补量 5 套（l292-l296），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem4-l292": {
        "title": "TEM4 Listening Short Answer: Borrowing a Dictionary",
        "tags": ["study", "short"],
        "passage_title": "Asking About a Reference Dictionary",
        "text": "M: Excuse me, may I borrow the bilingual dictionary on the shelf? W: It's a reference book, so it can't leave the room, but you may use it at the reading table.",
        "translation": [
            "男：打扰一下，能借架子上那本双语词典吗？",
            "女：那是参考书，不能带出房间，但可以在阅览桌上使用。",
        ],
        "q": "Why can't the dictionary be taken out?",
        "ans": "Because it is a reference book that must stay in the room.",
        "explain": "Score point: it is a reference book kept inside the room.",
        "vocab": [
            {"term": "dictionary", "pos": "n.", "meaning": "词典；字典。", "note": "复合词。", "example": "Bilingual dictionary."},
            {"term": "reference", "pos": "n.", "meaning": "参考；参考书。", "note": "reference book 参考书。", "example": "A reference book."},
        ],
        "analysis": [
            {"sentence": "It's a reference book, so it can't leave the room.", "structure": "因果句：参考书所以不可带出。", "translation": "参考书不可带出房间。", "note": "reference=参考书。"}
        ],
    },
    "tem4-l293": {
        "title": "TEM4 Listening Short Answer: Citation Rule",
        "tags": ["study", "short"],
        "passage_title": "Citing Sources in an Essay",
        "text": "W: Must every quote in the essay include a citation? M: Direct quotations need the source noted, and paraphrased ideas should also be credited to the original author.",
        "translation": [
            "女：文章里每处引用都要标注出处吗？",
            "男：直接引语需要注明来源，转述的观点也应归到原作者名下。",
        ],
        "q": "What should be cited according to the man?",
        "ans": "Both direct quotations and paraphrased ideas should be cited.",
        "explain": "Score points: direct quotations and paraphrased ideas.",
        "vocab": [
            {"term": "quotation", "pos": "n.", "meaning": "引语；引文。", "note": "动词 quote。", "example": "Direct quotations."},
            {"term": "paraphrase", "pos": "v.", "meaning": "转述；改写。", "note": "名词 paraphrase。", "example": "Paraphrased ideas."},
        ],
        "analysis": [
            {"sentence": "Direct quotations need the source noted, and paraphrased ideas should also be credited to the original author.", "structure": "并列：直接引语与转述观点均须署名。", "translation": "引语与转述都要标注出处。", "note": "quotation=引语。"}
        ],
    },
    "tem4-l294": {
        "title": "TEM4 Listening Short Answer: Course Choice",
        "tags": ["study", "short"],
        "passage_title": "Choosing Between Two Electives",
        "text": "M: I'm unsure whether to take the phonetics course or the academic writing one. W: Phonetics is heavier on practice, while writing focuses on structure and revision; pick the one that matches your weak point.",
        "translation": [
            "男：我拿不定主意，选语音课还是学术写作课。",
            "女：语音偏重练习，写作侧重结构和修改；选与你弱项相符的那门。",
        ],
        "q": "What advice does the woman give?",
        "ans": "Choose the course matching one's weak point: phonetics for practice, writing for structure.",
        "explain": "Score points: match the course to the weak point; compare the two courses.",
        "vocab": [
            {"term": "phonetics", "pos": "n.", "meaning": "语音学。", "note": "形容词 phonetic。", "example": "The phonetics course."},
            {"term": "revision", "pos": "n.", "meaning": "修改；修订。", "note": "动词 revise。", "example": "Structure and revision."},
        ],
        "analysis": [
            {"sentence": "Phonetics is heavier on practice, while writing focuses on structure and revision.", "structure": "对照句：两门课程侧重对照。", "translation": "语音重练习，写作重结构修改。", "note": "phonetics=语音学。"}
        ],
    },
    "tem4-l295": {
        "title": "TEM4 Listening Short Answer: English Corner",
        "tags": ["campus", "short"],
        "passage_title": "When the English Corner Meets",
        "text": "W: Is the English Corner still held on Friday evenings? M: It moved to Thursday afternoons, and it now meets in the lounge by the language lab instead of the main hall.",
        "translation": [
            "女：英语角还是周五晚上办吗？",
            "男：改到周四下午了，地点也从主礼堂换到语言实验室旁的休息室。",
        ],
        "q": "Where and when does the English Corner meet now?",
        "ans": "On Thursday afternoons, in the lounge by the language lab.",
        "explain": "Score points: Thursday afternoon, lounge by the language lab.",
        "vocab": [
            {"term": "lounge", "pos": "n.", "meaning": "休息室；休息厅。", "note": "也可作动词。", "example": "In the lounge."},
            {"term": "lab", "pos": "n.", "meaning": "实验室；语音室。", "note": "laboratory 缩写。", "example": "Language lab."},
        ],
        "analysis": [
            {"sentence": "It moved to Thursday afternoons, and it now meets in the lounge by the language lab instead of the main hall.", "structure": "并列：时间与地点变更。", "translation": "周四下午，语音室旁休息室。", "note": "lounge=休息室。"}
        ],
    },
    "tem4-l296": {
        "title": "TEM4 Listening Short Answer: Speech Contest",
        "tags": ["campus", "short"],
        "passage_title": "Signing Up for the Contest",
        "text": "M: Can I still enter the English speech contest? W: The sign-up sheet closes Wednesday, and each speaker prepares a three-minute talk on a topic of their choice.",
        "translation": [
            "男：我还能报名英语演讲比赛吗？",
            "女：报名表周三截止，每位选手自选题目，准备三分钟演讲。",
        ],
        "q": "What is required of each contestant?",
        "ans": "A three-minute talk on a topic of their own choice.",
        "explain": "Score points: three-minute speech, self-chosen topic.",
        "vocab": [
            {"term": "contestant", "pos": "n.", "meaning": "参赛者；选手。", "note": "动词 contest。", "example": "Each contestant."},
            {"term": "sign-up", "pos": "n.", "meaning": "报名；登记。", "note": "也作 signup。", "example": "The sign-up sheet."},
        ],
        "analysis": [
            {"sentence": "Each speaker prepares a three-minute talk on a topic of their choice.", "structure": "主谓宾：时长与题目要求。", "translation": "三分钟自选题目演讲。", "note": "contestant=选手。"}
        ],
    },
}

def main():
    idx_path = os.path.join(BASE, "index.json")
    idx = json.load(open(idx_path, encoding="utf-8"))
    existing = {it["file"] for it in idx["items"]}
    new_items = []
    for fid, b in BOOKS.items():
        fn = fid + ".json"
        assert fn not in existing, f"{fn} 已存在"
        b["text"] = b["text"].replace(" W:", "\nW:").replace(" M:", "\nM:")
        n_lines = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(b["translation"]) == n_lines, f"{fn} 译文句数不符"
        doc = {
            "meta": {
                "id": fid, "level": "tem4", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "short", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "type": "short", "q": b["q"], "options": [],
                    "ans": b["ans"], "explain": b["explain"], "score": 0,
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "tem4", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
