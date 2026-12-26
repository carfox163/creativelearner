# -*- coding: utf-8 -*-
"""生成 ielts short 问答补量 5 套（l292-l296），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "ielts-l292": {
        "title": "IELTS Listening Short Answer: Tutoring Service",
        "tags": ["study", "short"],
        "passage_title": "Asking About a Tutoring Course",
        "text": "M: Excuse me, I'm looking for a tutor to help me with academic writing.\nW: We run a writing workshop every Tuesday and Thursday evening. Are you preparing for an exam?",
        "translation": [
            "男：打扰一下，我想找一位辅导老师帮我练学术写作。",
            "女：我们每周二、周四晚都开写作讲习班。你是在准备考试吗？",
        ],
        "q": "What does the man want a tutor to help with?",
        "ans": "Academic writing.",
        "explain": "Score point: identify that the man needs help with academic writing.",
        "vocab": [
            {"term": "tutor", "pos": "n.", "meaning": "辅导教师；家教。", "note": "动词 tutor。", "example": "Looking for a tutor."},
            {"term": "academic", "pos": "adj.", "meaning": "学术的；学院的。", "note": "名词 academy。", "example": "Academic writing."},
        ],
        "analysis": [
            {"sentence": "I'm looking for a tutor to help me with academic writing.", "structure": "目的不定式：寻找辅导老师帮助写作。", "translation": "想找老师辅导学术写作。", "note": "tutor=辅导老师。"}
        ],
    },
    "ielts-l293": {
        "title": "IELTS Listening Short Answer: Booking a Table",
        "tags": ["service", "short"],
        "passage_title": "Reserving a Restaurant Table",
        "text": "W: Good evening, can I book a table for four this Saturday at seven?\nM: I'm afraid we're fully booked on Saturday evenings. Would a table for five on Friday work instead?",
        "translation": [
            "女：晚上好，能订本周六七点四人桌吗？",
            "男：周六晚恐怕已订满。换成周五五人桌可以吗？",
        ],
        "q": "Why can't the woman book a table for Saturday?",
        "ans": "Because the restaurant is fully booked on Saturday evenings.",
        "explain": "Score point: the Saturday evening tables are fully booked.",
        "vocab": [
            {"term": "book", "pos": "v.", "meaning": "预订；预约。", "note": "名词 booking。", "example": "Book a table for four."},
            {"term": "fully", "pos": "adv.", "meaning": "完全地；全部。", "note": "形容词 full。", "example": "Fully booked."},
        ],
        "analysis": [
            {"sentence": "I'm afraid we're fully booked on Saturday evenings.", "structure": "委婉陈述：说明订满的时段。", "translation": "周六晚已全部订满。", "note": "book=预订。"}
        ],
    },
    "ielts-l294": {
        "title": "IELTS Listening Short Answer: Lost Property",
        "tags": ["service", "short"],
        "passage_title": "Reporting a Lost Wallet",
        "text": "M: I lost my wallet on the campus bus earlier this afternoon. It has my student card and some cash inside.\nW: Please fill in this lost-property form, and call the bus station tomorrow if it turns up.",
        "translation": [
            "男：今天下午我在校园巴士上丢了钱包，里面有学生证和一些现金。",
            "女：请填这张失物登记表，如果找到，明天打车站电话联系。",
        ],
        "q": "What did the man lose, and where was it lost?",
        "ans": "A wallet, lost on the campus bus.",
        "explain": "Score points: lost wallet, on the campus bus.",
        "vocab": [
            {"term": "wallet", "pos": "n.", "meaning": "钱包。", "note": "复合词。", "example": "Lost my wallet."},
            {"term": "property", "pos": "n.", "meaning": "物品；财产。", "note": "lost property 失物。", "example": "Lost-property form."},
        ],
        "analysis": [
            {"sentence": "Please fill in this lost-property form, and call the bus station tomorrow if it turns up.", "structure": "承接祈使：填表，找到后电话联系。", "translation": "填表，找到后致电车站。", "note": "property=物品。"}
        ],
    },
    "ielts-l295": {
        "title": "IELTS Listening Short Answer: Part-time Job",
        "tags": ["work", "short"],
        "passage_title": "Asking About a Part-time Position",
        "text": "W: I saw your ad for a part-time shop assistant. How many hours a week would it involve?\nM: About fifteen hours, mostly on weekends, and the pay is listed on the notice board.",
        "translation": [
            "女：我看到你们招聘兼职店员的广告。每周大概要工作多少小时？",
            "男：约十五小时，多在周末，薪资在公告栏上有说明。",
        ],
        "q": "What are the working hours of the part-time position?",
        "ans": "About fifteen hours a week, mostly on weekends.",
        "explain": "Score points: around fifteen hours weekly, mostly weekends.",
        "vocab": [
            {"term": "assistant", "pos": "n.", "meaning": "助手；店员。", "note": "shop assistant 店员。", "example": "Part-time shop assistant."},
            {"term": "notice board", "pos": "n.", "meaning": "公告栏。", "note": "英式说法。", "example": "On the notice board."},
        ],
        "analysis": [
            {"sentence": "About fifteen hours, mostly on weekends, and the pay is listed on the notice board.", "structure": "并列：工时安排与薪资说明。", "translation": "约十五小时，多在周末，薪资见公告栏。", "note": "assistant=店员。"}
        ],
    },
    "ielts-l296": {
        "title": "IELTS Listening Short Answer: Weather and Trip",
        "tags": ["weather", "short"],
        "passage_title": "Deciding on a Day Trip",
        "text": "M: Should we still go hiking this Sunday? The forecast says it may rain in the afternoon.\nW: Then let's leave early in the morning and finish the trail before the rain sets in.",
        "translation": [
            "男：这周日还去徒步吗？预报说下午可能下雨。",
            "女：那就一早出发，趁下雨前走完这条路线。",
        ],
        "q": "How will the couple adjust their plan according to the weather?",
        "ans": "They will leave early in the morning and finish the trail before the rain.",
        "explain": "Score points: leave early, finish the trail before rain.",
        "vocab": [
            {"term": "forecast", "pos": "n.", "meaning": "预报；预测。", "note": "weather forecast 天气预报。", "example": "The forecast says it may rain."},
            {"term": "trail", "pos": "n.", "meaning": "小路；徒步路线。", "note": "也可作动词。", "example": "Finish the trail."},
        ],
        "analysis": [
            {"sentence": "Then let's leave early in the morning and finish the trail before the rain sets in.", "structure": "并列祈使：早起出发与赶在雨前完成。", "translation": "一早出发，雨前走完路线。", "note": "trail=徒步路线。"}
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
        n_lines = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(b["translation"]) == n_lines, f"{fn} 译文句数不符"
        doc = {
            "meta": {
                "id": fid, "level": "ielts", "lang": "en",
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
            "file": fn, "level": "ielts", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
