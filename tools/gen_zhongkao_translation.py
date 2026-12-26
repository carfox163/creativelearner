# -*- coding: utf-8 -*-
"""生成 zhongkao_en translation 翻译题补量 5 套（l302-l306），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "zhongkao_en-l302": {
        "title": "Zhongkao Listening Translation: Library Loan",
        "tags": ["library", "translation"],
        "passage_title": "Renewing a Book",
        "text": "W: May I keep this book for another week? M: Sure, if no one else has asked for it; bring it back before the due date.",
        "translation": [
            "女：这本书能再借一周吗？",
            "男：可以，如果没人预约；到期前归还即可。",
        ],
        "ans": "女：这本书我可以再借一周吗？男：可以，如果没有别人预约的话；请在到期前归还。",
        "explain": "Cover one-week renewal if unrequested and the due-date return.",
        "vocab": [
            {"term": "book", "pos": "n.", "meaning": "书；书籍。", "note": "复数 books。", "example": "This book."},
            {"term": "due", "pos": "adj.", "meaning": "到期的；应付的。", "note": "due date 截止日期。", "example": "The due date."},
        ],
        "analysis": [
            {"sentence": "Sure, if no one else has asked for it; bring it back before the due date.", "structure": "条件并列：无人预约可续，按期归还。", "translation": "无人预约可续，到期归还。", "note": "due=到期的。"}
        ],
    },
    "zhongkao_en-l303": {
        "title": "Zhongkao Listening Translation: Asking the Way",
        "tags": ["travel", "translation"],
        "passage_title": "Finding the Station",
        "text": "M: Excuse me, how can I get to the bus station? W: Go straight along this street and turn left at the second crossing; it is next to the supermarket.",
        "translation": [
            "男：打扰一下，去公交车站怎么走？",
            "女：沿这条街直走，第二个路口左转；车站就在超市旁边。",
        ],
        "ans": "男：打扰一下，请问去公交车站怎么走？女：沿这条街直走，在第二个路口左转；车站就在超市旁边。",
        "explain": "Cover straight direction, second left turn and the station beside the supermarket.",
        "vocab": [
            {"term": "station", "pos": "n.", "meaning": "车站。", "note": "复数 stations。", "example": "Bus station."},
            {"term": "crossing", "pos": "n.", "meaning": "十字路口。", "note": "动词 cross。", "example": "Second crossing."},
        ],
        "analysis": [
            {"sentence": "Go straight along this street and turn left at the second crossing.", "structure": "并列祈使：直走与左转指路。", "translation": "直走，第二个路口左转。", "note": "crossing=路口。"}
        ],
    },
    "zhongkao_en-l304": {
        "title": "Zhongkao Listening Translation: Buying Pens",
        "tags": ["shopping", "translation"],
        "passage_title": "Choosing a Pen",
        "text": "W: How much is this blue pen? M: It is three yuan, and the red ones are two yuan each. If you buy two, the total is five yuan.",
        "translation": [
            "女：这支蓝笔多少钱？",
            "男：三元，红笔每支两元。买两支的话，一共五元。",
        ],
        "ans": "女：这支蓝色的笔多少钱？男：三元，红色的每支两元。如果你买两支，一共五元。",
        "explain": "Cover blue pen price, red pen price and the two-piece total.",
        "vocab": [
            {"term": "pen", "pos": "n.", "meaning": "钢笔；笔。", "note": "复数 pens。", "example": "This blue pen."},
            {"term": "total", "pos": "n.", "meaning": "总计；合计。", "note": "形容词 total。", "example": "The total is five yuan."},
        ],
        "analysis": [
            {"sentence": "If you buy two, the total is five yuan.", "structure": "条件句：两支合计金额。", "translation": "买两支共五元。", "note": "total=合计。"}
        ],
    },
    "zhongkao_en-l305": {
        "title": "Zhongkao Listening Translation: Weekend Plan",
        "tags": ["weather", "translation"],
        "passage_title": "Cycling in the Park",
        "text": "M: It will be sunny on Saturday. Shall we cycle in the park? W: Good idea; let's meet at the gate at nine, so we can avoid the strong midday sun.",
        "translation": [
            "男：周六晴天，我们去公园骑车好吗？",
            "女：好主意；九点在门口碰面，这样可以避开正午的烈日。",
        ],
        "ans": "男：周六会是晴天，我们去公园骑车好吗？女：好主意；我们九点在大门口碰面，这样可以避开正午的烈日。",
        "explain": "Cover sunny Saturday, cycling plan, nine meeting time and avoiding midday sun.",
        "vocab": [
            {"term": "cycle", "pos": "v.", "meaning": "骑自行车。", "note": "名词 cycling。", "example": "Cycle in the park."},
            {"term": "gate", "pos": "n.", "meaning": "大门；门口。", "note": "复数 gates。", "example": "Meet at the gate."},
        ],
        "analysis": [
            {"sentence": "Let's meet at the gate at nine, so we can avoid the strong midday sun.", "structure": "目的句：九点碰面避开烈日。", "translation": "九点门口碰面，避开烈日。", "note": "gate=大门。"}
        ],
    },
    "zhongkao_en-l306": {
        "title": "Zhongkao Listening Translation: Math Homework",
        "tags": ["study", "translation"],
        "passage_title": "Explaining the Problem",
        "text": "W: I don't understand this math problem. Can you help me? M: Sure, read the question aloud first, and I will show you the steps one by one.",
        "translation": [
            "女：这道数学题我不懂，能帮我吗？",
            "男：可以，先把题目念出来，我一步步讲给你听。",
        ],
        "ans": "女：这道数学题我不懂，你能帮我吗？男：当然可以，先把题目大声念出来，我再一步步把步骤讲给你听。",
        "explain": "Cover the request for help, read aloud first and step-by-step explanation.",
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
                "type": "translation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Translate the dialogue into Chinese.", "score": 0,
                    "explain": b["explain"],
                    "type": "translation", "ans": b["ans"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "zhongkao_en", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
