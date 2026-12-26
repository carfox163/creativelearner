# -*- coding: utf-8 -*-
"""生成 mhk4 short 问答题补量 5 套（l291-l295），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk4-l291": {
        "title": "MHK四级听力「问答题」练习：借自行车",
        "tags": ["借还", "问答"],
        "passage_title": "把自行车借给同学",
        "text": "M: 王芳，你的自行车今天能用吗？\nW: 我今天不骑车，你可以拿去用。\nM: 我下午要去邮局取包裹，大概傍晚还你。\nW: 没问题，钥匙在车筐里。\nM: 车子有没有哪里不方便？\nW: 车闸有点松，你骑慢一点，到家记得上锁。",
        "q": "女生提醒男生骑车要注意什么？",
        "ans": "车闸有点松，要骑慢一点，到家记得上锁。",
        "explain": "得分点1：答出车闸松、骑慢；得分点2：答出到家上锁。",
        "translation": [
            "M: Wang Fang, can I use your bike today?",
            "W: I'm not riding today, so you can take it.",
            "M: I need to pick up a parcel at the post office this afternoon and will return it by evening.",
            "W: No problem; the key is in the basket.",
            "M: Is anything wrong with the bike?",
            "W: The brake is a bit loose, so ride slowly and lock it up when you get home.",
        ],
        "vocab": [
            {"term": "自行车", "pos": "名词", "meaning": "两轮代步车。", "note": "骑自行车。", "example": "你的自行车今天能用吗。"},
            {"term": "包裹", "pos": "名词", "meaning": "包好的快递件。", "note": "取包裹。", "example": "去邮局取包裹。"},
            {"term": "车闸", "pos": "名词", "meaning": "刹车装置。", "note": "车闸松。", "example": "车闸有点松。"},
        ],
        "analysis": [
            {"sentence": "车闸有点松，你骑慢一点，到家记得上锁。", "structure": "并列提醒：刹车状况与两条注意事项。", "translation": "The brake is loose, ride slowly and lock up at home.", "note": "车闸=brake。"}
        ],
    },
    "mhk4-l292": {
        "title": "MHK四级听力「问答题」练习：选课",
        "tags": ["选课", "问答"],
        "passage_title": "选哪门选修课",
        "text": "W: 这学期你选了什么选修课？\nM: 我报了书法，每周三晚上上课。\nW: 你不是一直想报摄影吗？\nM: 摄影名额满了，我只能改选书法。\nW: 书法课作业多不多？\nM: 不算多，平时每周交一幅字，期末办一次小展览。",
        "q": "男生为什么没有选摄影？",
        "ans": "摄影名额满了，所以他改选了书法。",
        "explain": "得分点1：答出摄影名额已满；得分点2：答出改选书法。",
        "translation": [
            "W: Which elective did you take this term?",
            "M: I signed up for calligraphy; it meets Wednesday evening every week.",
            "W: Didn't you always want photography?",
            "M: Photography was full, so I switched to calligraphy.",
            "W: Is the calligraphy homework heavy?",
            "M: Not really; one calligraphy piece per week, and a small exhibition at the end.",
        ],
        "vocab": [
            {"term": "选修课", "pos": "名词", "meaning": "可自由选择的课程。", "note": "选选修课。", "example": "这学期你选了什么选修课。"},
            {"term": "书法", "pos": "名词", "meaning": "汉字书写艺术。", "note": "书法课。", "example": "我报了书法。"},
            {"term": "名额", "pos": "名词", "meaning": "可招收的人数额度。", "note": "名额满了。", "example": "摄影名额满了。"},
        ],
        "analysis": [
            {"sentence": "摄影名额满了，我只能改选书法。", "structure": "因果复句：名额满导致改选。", "translation": "Photography being full, I switched to calligraphy.", "note": "名额=quota。"}
        ],
    },
    "mhk4-l293": {
        "title": "MHK四级听力「问答题」练习：作息",
        "tags": ["生活作息", "问答"],
        "passage_title": "早上几点起床",
        "text": "M: 你平时早上几点起？\nW: 我一般六点半起床，七点出门。\nM: 这么早，晚上是不是睡得也很早？\nW: 十一点前睡，不然白天容易犯困。\nM: 中午会休息吗？\nW: 会趴二十分钟，下午听课就有精神了。",
        "q": "女生中午为什么要休息二十分钟？",
        "ans": "休息二十分钟，下午听课就有精神了。",
        "explain": "得分点1：答出午休时长；得分点2：答出为下午听课提神。",
        "translation": [
            "M: What time do you usually get up in the morning?",
            "W: I usually rise at six thirty and leave at seven.",
            "M: So early; do you go to bed early too?",
            "W: Before eleven, otherwise I feel sleepy in daytime.",
            "M: Do you rest at noon?",
            "W: I nap for twenty minutes so I have energy for afternoon classes.",
        ],
        "vocab": [
            {"term": "起床", "pos": "动词", "meaning": "睡醒起身。", "note": "几点起床。", "example": "你平时早上几点起。"},
            {"term": "犯困", "pos": "形容词", "meaning": "想睡觉、精神不振。", "note": "容易犯困。", "example": "不然白天容易犯困。"},
            {"term": "休息", "pos": "动词", "meaning": "暂停活动放松。", "note": "中午休息。", "example": "中午会休息吗。"},
        ],
        "analysis": [
            {"sentence": "我一般六点半起床，七点出门。", "structure": "连贯时间：起床与出门两个时间点。", "translation": "Rise at 6:30 and leave at seven.", "note": "犯困=feel sleepy。"}
        ],
    },
    "mhk4-l294": {
        "title": "MHK四级听力「问答题」练习：图书馆借书",
        "tags": ["图书馆", "问答"],
        "passage_title": "借一本参考书",
        "text": "W: 请问，中文参考资料在哪个区域？\nM: 在三楼东边，按学科分类排架。\nW: 我想找一本现代文学方面的参考书。\nM: 文学类在靠窗一排，你可以先查目录卡。\nW: 一次最多能借几本？\nM: 本科生一次五本，借期三十天，可以续借一次。",
        "q": "本科生一次最多能借几本？借期多久？",
        "ans": "一次五本，借期三十天，还可以续借一次。",
        "explain": "得分点1：答出五本；得分点2：答出三十天、可续借一次。",
        "translation": [
            "W: Excuse me, where are the Chinese reference materials?",
            "M: On the east side of the third floor, sorted by subject.",
            "W: I'm looking for a reference book on modern literature.",
            "M: Literature is the row by the window; you can check the catalogue card first.",
            "W: How many books can I borrow at once?",
            "M: Undergraduates may take five at a time, for thirty days, with one renewal.",
        ],
        "vocab": [
            {"term": "参考资料", "pos": "名词", "meaning": "查阅用的材料。", "note": "中文参考资料。", "example": "中文参考资料在哪个区域。"},
            {"term": "续借", "pos": "动词", "meaning": "延长借阅期限。", "note": "可以续借。", "example": "可以续借一次。"},
            {"term": "借期", "pos": "名词", "meaning": "允许借阅的时间。", "note": "借期三十天。", "example": "借期三十天。"},
        ],
        "analysis": [
            {"sentence": "本科生一次五本，借期三十天，可以续借一次。", "structure": "并列说明：数量、期限、续借三项规定。", "translation": "Five books, thirty days, one renewal.", "note": "续借=renewal。"}
        ],
    },
    "mhk4-l295": {
        "title": "MHK四级听力「问答题」练习：出游计划",
        "tags": ["周末安排", "问答"],
        "passage_title": "周六去郊外爬山",
        "text": "M: 这周六天气不错，我们去郊外爬山吧？\nW: 好啊，几点出发？\nM: 八点在校门口集合，坐大巴去，中午在山上野餐。\nW: 要不要带雨具？预报说下午可能转阴。\nM: 带上保险，再穿双防滑的鞋。\nW: 行，我再准备点水和干粮，周五晚上跟你确认。",
        "q": "男生建议大家带哪些东西？",
        "ans": "带雨具、穿防滑的鞋，女生再准备水和干粮。",
        "explain": "得分点1：答出雨具、防滑鞋；得分点2：答出水和干粮。",
        "translation": [
            "M: The weather will be nice this Saturday; let's go hiking in the countryside.",
            "W: Good idea; what time do we leave?",
            "M: Gather at the gate at eight, go by coach, and picnic on the mountain at noon.",
            "W: Should we bring rain gear? The forecast says it may turn cloudy in the afternoon.",
            "M: Bring it to be safe, and wear non-slip shoes.",
            "W: OK, I'll prepare some water and snacks and confirm with you Friday night.",
        ],
        "vocab": [
            {"term": "爬山", "pos": "动宾", "meaning": "攀登山地。", "note": "郊外爬山。", "example": "我们去郊外爬山吧。"},
            {"term": "雨具", "pos": "名词", "meaning": "防雨用品。", "note": "带雨具。", "example": "要不要带雨具。"},
            {"term": "防滑", "pos": "形容词", "meaning": "防止滑倒。", "note": "防滑鞋。", "example": "穿双防滑的鞋。"},
        ],
        "analysis": [
            {"sentence": "带上保险，再穿双防滑的鞋。", "structure": "并列建议：雨具备用与穿鞋要求。", "translation": "Bring rain gear and wear non-slip shoes.", "note": "防滑=non-slip。"}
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
                "id": fid, "level": "mhk4", "lang": "zh",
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
            "file": fn, "level": "mhk4", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
