# -*- coding: utf-8 -*-
"""生成 tem8 short 问答补量 5 套（l292-l296），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem8-l292": {
        "title": "TEM8 Listening Short Answer: Literature Review",
        "tags": ["study", "short"],
        "passage_title": "Scope of a Literature Review",
        "text": "M: How wide should the literature review be? W: It should cover the core studies on your question, but you need not list every old source; focus on works that shaped the current debate.",
        "translation": [
            "男：文献综述要覆盖多广？",
            "女：应涵盖与你问题相关的核心研究，但不必罗列每篇旧文献，聚焦塑造当前争论的著作即可。",
        ],
        "q": "What sources should the review focus on?",
        "ans": "Core studies that shaped the current debate, rather than every old source.",
        "explain": "Score points: core studies shaping the current debate; not every old source.",
        "vocab": [
            {"term": "literature", "pos": "n.", "meaning": "文献；文学。", "note": "literature review 文献综述。", "example": "The literature review."},
            {"term": "debate", "pos": "n.", "meaning": "争论；辩论。", "note": "复数 debates。", "example": "The current debate."},
        ],
        "analysis": [
            {"sentence": "It should cover the core studies on your question, but you need not list every old source; focus on works that shaped the current debate.", "structure": "转折并列：覆盖核心，不必罗列旧源。", "translation": "聚焦核心研究，不罗列旧文献。", "note": "literature=文献。"}
        ],
    },
    "tem8-l293": {
        "title": "TEM8 Listening Short Answer: Academic Integrity",
        "tags": ["study", "short"],
        "passage_title": "When Paraphrase Becomes Plagiarism",
        "text": "W: If I rewrite an idea in my own words, may I skip the citation? M: No, even a paraphrased argument belongs to its original author; the source must be noted, and close copying without quotation marks counts as plagiarism.",
        "translation": [
            "女：如果我用自己的话改写观点，也可以不标注出处吗？",
            "男：不行，即便转述的论证也归原作者所有；必须注明来源，不加引号的近似照抄即算抄袭。",
        ],
        "q": "According to the man, what counts as plagiarism?",
        "ans": "Close copying without quotation marks, and using paraphrased ideas without citing the source.",
        "explain": "Score points: close copying without quotes; paraphrased ideas without citation.",
        "vocab": [
            {"term": "plagiarism", "pos": "n.", "meaning": "抄袭；剽窃。", "note": "动词 plagiarize。", "example": "Counts as plagiarism."},
            {"term": "source", "pos": "n.", "meaning": "来源；出处。", "note": "复数 sources。", "example": "The source must be noted."},
        ],
        "analysis": [
            {"sentence": "No, even a paraphrased argument belongs to its original author; the source must be noted, and close copying without quotation marks counts as plagiarism.", "structure": "并列：转述须署名，近抄无引号即抄袭。", "translation": "转述归原作者，近抄无引号算抄袭。", "note": "plagiarism=抄袭。"}
        ],
    },
    "tem8-l294": {
        "title": "TEM8 Listening Short Answer: Sample Limitation",
        "tags": ["study", "short"],
        "passage_title": "A Non-representative Sample",
        "text": "M: Why does the report warn that its conclusion may not generalize? W: The sample came only from one city's undergraduates, so it may not represent readers of different ages or regions; the authors state this limitation openly.",
        "translation": [
            "男：报告为何提醒结论未必能推广？",
            "女：样本只来自一座城市的本科生，可能代表不了不同年龄或地区的读者；作者已公开说明这一局限。",
        ],
        "q": "What is the limitation of the sample?",
        "ans": "It drew only from one city's undergraduates, so it may not represent other ages or regions.",
        "explain": "Score points: one-city undergraduate sample; not representative of other ages or regions.",
        "vocab": [
            {"term": "sample", "pos": "n.", "meaning": "样本。", "note": "复数 samples。", "example": "The sample came only."},
            {"term": "represent", "pos": "v.", "meaning": "代表；体现。", "note": "名词 representation。", "example": "Represent different readers."},
        ],
        "analysis": [
            {"sentence": "The sample came only from one city's undergraduates, so it may not represent readers of different ages or regions.", "structure": "因果句：样本局限导致代表性不足。", "translation": "单城本科生样本，代表性不足。", "note": "sample=样本。"}
        ],
    },
    "tem8-l295": {
        "title": "TEM8 Listening Short Answer: Culture-loaded Words",
        "tags": ["translation", "short"],
        "passage_title": "Translating a Culture-loaded Term",
        "text": "M: There is no English word that matches this festival term exactly. What should I do? W: Look at the context first; if a close equivalent exists, use it, otherwise explain the custom briefly rather than forcing a literal word.",
        "translation": [
            "男：这个节日术语在英语里没有完全对应的词，该怎么办？",
            "女：先看语境；有相近对应就用，否则简要解释习俗，不要硬凑字面词。",
        ],
        "q": "What does the woman advise when no exact equivalent exists?",
        "ans": "Explain the custom briefly instead of forcing a literal word.",
        "explain": "Score points: explain the custom; avoid forcing a literal word.",
        "vocab": [
            {"term": "context", "pos": "n.", "meaning": "语境；上下文。", "note": "复数 contexts。", "example": "Look at the context."},
            {"term": "equivalent", "pos": "n.", "meaning": "对应词；对等物。", "note": "形容词 equivalent。", "example": "A close equivalent."},
        ],
        "analysis": [
            {"sentence": "If a close equivalent exists, use it, otherwise explain the custom briefly rather than forcing a literal word.", "structure": "条件对照：有对应则用，无则解释。", "translation": "有对应用对应，无则简释习俗。", "note": "context=语境。"}
        ],
    },
    "tem8-l296": {
        "title": "TEM8 Listening Short Answer: Critical Reading",
        "tags": ["education", "short"],
        "passage_title": "Checking the Evidence",
        "text": "W: How should I read a persuasive essay critically? M: Ask what assumption the writer hides, check the source of each figure, and watch whether the same word keeps one meaning throughout; don't accept a confident claim at face value.",
        "translation": [
            "女：该怎样批判地读一篇说服性文章？",
            "男：追问作者隐藏了什么预设，核查每个数据的来源，留意同一词是否前后一致；不要按表面价值接受自信的论断。",
        ],
        "q": "What should a critical reader check?",
        "ans": "The hidden assumption, the source of each figure, and the consistent meaning of key words.",
        "explain": "Score points: hidden assumption; source of figures; consistent word meaning.",
        "vocab": [
            {"term": "assumption", "pos": "n.", "meaning": "预设；假定。", "note": "动词 assume。", "example": "What assumption the writer hides."},
            {"term": "figure", "pos": "n.", "meaning": "数据；数字。", "note": "复数 figures。", "example": "The source of each figure."},
        ],
        "analysis": [
            {"sentence": "Ask what assumption the writer hides, check the source of each figure, and watch whether the same word keeps one meaning throughout.", "structure": "祈使并列：查预设、数据来源、词义一致。", "translation": "查预设、来源与词义一致。", "note": "figure=数据。"}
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
        n_seg = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(b["translation"]) == n_seg, f"{fn} 译文段数不符"
        doc = {
            "meta": {
                "id": fid, "level": "tem8", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "short", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": b["q"], "score": 0,
                    "explain": b["explain"],
                    "type": "short", "ans": b["ans"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "tem8", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
