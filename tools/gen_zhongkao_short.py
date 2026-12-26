# -*- coding: utf-8 -*-
"""生成 zhongkao_en short 问答补量 5 套（l292-l296），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "zhongkao_en-l292": {
        "title": "Zhongkao Listening Short Answer: Borrowing a Book",
        "tags": ["library", "short"],
        "passage_title": "Finding a Storybook",
        "text": "M: Can I take this storybook home? W: Sure, but you can keep it for one week; bring it back before the due date or you cannot borrow another book.",
        "translation": [
            "男：这本故事书能借回家吗？",
            "女：可以，但只能借一周；到期前归还，否则不能再借别的书。",
        ],
        "q": "How long can the boy keep the book?",
        "ans": "For one week.",
        "explain": "Score point: the book may be kept for one week.",
        "vocab": [
            {"term": "storybook", "pos": "n.", "meaning": "故事书。", "note": "复合词。", "example": "This storybook."},
            {"term": "borrow", "pos": "v.", "meaning": "借入；借阅。", "note": "反义词 lend。", "example": "Borrow another book."},
        ],
        "analysis": [
            {"sentence": "You can keep it for one week; bring it back before the due date.", "structure": "并列句：借阅期限与归还要求。", "translation": "可借一周，到期归还。", "note": "storybook=故事书。"}
        ],
    },
    "zhongkao_en-l293": {
        "title": "Zhongkao Listening Short Answer: Class Time",
        "tags": ["school", "short"],
        "passage_title": "When Does the Class Start",
        "text": "W: Does the English class start at eight? M: No, it begins at eight twenty, so you have twenty more minutes to finish your breakfast.",
        "translation": [
            "女：英语课八点开始吗？",
            "男：不，八点二十开始，所以你还有二十分钟吃完早饭。",
        ],
        "q": "When does the English class begin?",
        "ans": "At eight twenty.",
        "explain": "Score point: the class begins at eight twenty.",
        "vocab": [
            {"term": "class", "pos": "n.", "meaning": "课程；班级。", "note": "复数 classes。", "example": "English class."},
            {"term": "breakfast", "pos": "n.", "meaning": "早餐。", "note": "复合词。", "example": "Finish your breakfast."},
        ],
        "analysis": [
            {"sentence": "It begins at eight twenty, so you have twenty more minutes to finish your breakfast.", "structure": "因果句：开课时间与余裕时间。", "translation": "八点二十开课，还有二十分钟。", "note": "breakfast=早餐。"}
        ],
    },
    "zhongkao_en-l294": {
        "title": "Zhongkao Listening Short Answer: Price",
        "tags": ["shopping", "short"],
        "passage_title": "Buying a Pen",
        "text": "M: How much is this pen? W: It is five yuan, and the notebooks next to it are two yuan each. If you buy three, the total is eleven yuan.",
        "translation": [
            "男：这支笔多少钱？",
            "女：五元，旁边的笔记本每本两元。买三样的话，一共十一元。",
        ],
        "q": "How much does the pen cost?",
        "ans": "Five yuan.",
        "explain": "Score point: the pen costs five yuan.",
        "vocab": [
            {"term": "pen", "pos": "n.", "meaning": "钢笔；笔。", "note": "复数 pens。", "example": "This pen."},
            {"term": "total", "pos": "n.", "meaning": "总计；合计。", "note": "形容词 total。", "example": "The total is eleven yuan."},
        ],
        "analysis": [
            {"sentence": "It is five yuan, and the notebooks next to it are two yuan each.", "structure": "并列句：笔与笔记本价格。", "translation": "笔五元，笔记本两元一本。", "note": "total=合计。"}
        ],
    },
    "zhongkao_en-l295": {
        "title": "Zhongkao Listening Short Answer: Weekend Plan",
        "tags": ["weather", "short"],
        "passage_title": "A Sunny Saturday",
        "text": "W: It is going to be sunny this Saturday. Shall we go cycling in the park? M: Good idea, but let's meet at nine, so we can avoid the strong midday sun.",
        "translation": [
            "女：这周六晴天，我们去公园骑车好吗？",
            "男：好主意，不过九点碰面，这样可以避开正午的烈日。",
        ],
        "q": "What will the weather be like on Saturday?",
        "ans": "Sunny.",
        "explain": "Score point: Saturday will be sunny.",
        "vocab": [
            {"term": "sunny", "pos": "adj.", "meaning": "晴朗的。", "note": "名词 sun。", "example": "Going to be sunny."},
            {"term": "cycling", "pos": "n.", "meaning": "骑自行车。", "note": "动词 cycle。", "example": "Go cycling."},
        ],
        "analysis": [
            {"sentence": "Let's meet at nine, so we can avoid the strong midday sun.", "structure": "目的句：九点出发避开烈日。", "translation": "九点碰面，避开正午烈日。", "note": "sunny=晴朗的。"}
        ],
    },
    "zhongkao_en-l296": {
        "title": "Zhongkao Listening Short Answer: Homework Help",
        "tags": ["study", "short"],
        "passage_title": "Explaining the Math Problem",
        "text": "M: I don't understand this math problem. Can you help me? W: Sure, read the question aloud first, and I will show you the steps one by one.",
        "translation": [
            "男：这道数学题我不懂，能帮我吗？",
            "女：可以，先把题目念出来，我一步步讲给你听。",
        ],
        "q": "What does the girl ask the boy to do first?",
        "ans": "Read the question aloud.",
        "explain": "Score point: read the question aloud first.",
        "vocab": [
            {"term": "problem", "pos": "n.", "meaning": "题目；问题。", "note": "复数 problems。", "example": "This math problem."},
            {"term": "step", "pos": "n.", "meaning": "步骤。", "note": "复数 steps。", "example": "Steps one by one."},
        ],
        "analysis": [
            {"sentence": "Read the question aloud first, and I will show you the steps one by one.", "structure": "并列祈使：先念题，再讲步骤。", "translation": "先念题，再一步步讲。", "note": "problem=题目。"}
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
                "id": fid, "level": "zhongkao_en", "lang": "en",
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
            "file": fn, "level": "zhongkao_en", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
