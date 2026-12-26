# -*- coding: utf-8 -*-
"""生成 mhk4 translation 翻译题补量 5 套（l301-l305），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk4-l301": {
        "title": "MHK四级听力「翻译题」练习：宿舍报修",
        "tags": ["宿舍事务", "翻译"],
        "passage_title": "报修宿舍台灯",
        "text": "W: 您好，我是三号宿舍楼的，房间里的台灯不亮了，想报修一下。\nM: 好的，请把您的房间号留下，维修师傅明天上午过去查看。\nW: 请问大概几点？我上午有课，最好安排在下午。",
        "translation": [
            "W: Hello, I'm from Dormitory Building 3. The desk lamp in my room stopped working; I'd like to report it for repair.",
            "M: Sure, please leave your room number. The repairman will check it tomorrow morning.",
            "W: What time would that be? I have classes in the morning, so afternoon would be best.",
        ],
        "vocab": [
            {"term": "报修", "pos": "动词", "meaning": "报告设备损坏要求修理。", "note": "报修台灯。", "example": "想报修一下。"},
            {"term": "台灯", "pos": "名词", "meaning": "放在桌上的照明灯。", "note": "宿舍台灯。", "example": "房间里的台灯不亮了。"},
            {"term": "维修", "pos": "动词", "meaning": "修理损坏的物品。", "note": "维修师傅。", "example": "维修师傅明天上午过去查看。"},
        ],
        "analysis": [
            {"sentence": "我是三号宿舍楼的，房间里的台灯不亮了，想报修一下。", "structure": "说明身份、状况与诉求三句连贯。", "translation": "I'm from Building 3; my lamp is broken and I report it for repair.", "note": "报修=report for repair。"}
        ],
    },
    "mhk4-l302": {
        "title": "MHK四级听力「翻译题」练习：社团招新",
        "tags": ["社团活动", "翻译"],
        "passage_title": "报名参加演讲社",
        "text": "M: 请问演讲社每周活动几次？新成员需要面试吗？\nW: 每周活动一次，在周五下午，新成员先交一份自我介绍，不用单独面试。\nM: 那我想报名，需要带什么材料吗？",
        "translation": [
            "M: How often does the speech club meet each week? Do new members need an interview?",
            "W: Once a week, on Friday afternoon. New members submit a self-introduction first; there is no separate interview.",
            "M: Then I'd like to sign up. What materials should I bring?",
        ],
        "vocab": [
            {"term": "演讲社", "pos": "名词", "meaning": "练习演讲的学生团体。", "note": "加入演讲社。", "example": "请问演讲社每周活动几次。"},
            {"term": "面试", "pos": "名词", "meaning": "当面考核选拔。", "note": "需要面试。", "example": "新成员需要面试吗。"},
            {"term": "报名", "pos": "动词", "meaning": "登记参加活动。", "note": "报名参加。", "example": "那我想报名。"},
        ],
        "analysis": [
            {"sentence": "新成员先交一份自我介绍，不用单独面试。", "structure": "并列：先讲报名方式，再讲免除事项。", "translation": "New members hand in a self-introduction, no separate interview.", "note": "社团=club。"}
        ],
    },
    "mhk4-l303": {
        "title": "MHK四级听力「翻译题」练习：寄快递",
        "tags": ["邮寄", "翻译"],
        "passage_title": "去快递点寄包裹",
        "text": "W: 您好，我想把这个包裹寄到外省，大概多久能到？\nM: 普通快递三到四天，加急的话明天就能到，价格要贵一些。\nW: 那就走普通快递吧，里面是书本，不算贵重物品。",
        "translation": [
            "W: Hello, I'd like to send this parcel to another province. About how long will it take?",
            "M: Regular delivery takes three to four days; express arrives tomorrow, but costs more.",
            "W: Regular delivery then. It contains books, so it is not a valuable item.",
        ],
        "vocab": [
            {"term": "包裹", "pos": "名词", "meaning": "打包寄出的物品。", "note": "寄包裹。", "example": "把这个包裹寄到外省。"},
            {"term": "快递", "pos": "名词", "meaning": "快速递送的邮件。", "note": "普通快递。", "example": "普通快递三到四天。"},
            {"term": "贵重", "pos": "形容词", "meaning": "价值高、珍贵。", "note": "贵重物品。", "example": "不算贵重物品。"},
        ],
        "analysis": [
            {"sentence": "普通快递三到四天，加急的话明天就能到，价格要贵一些。", "structure": "对比复句：普通与加急在时间、价格上对比。", "translation": "Regular takes three to four days; express is faster but pricier.", "note": "加急=express。"}
        ],
    },
    "mhk4-l304": {
        "title": "MHK四级听力「翻译题」练习：请假",
        "tags": ["请假手续", "翻译"],
        "passage_title": "向老师请假",
        "text": "M: 老师您好，我明天感冒发烧，想请一天假，后天再来上课。\nW: 注意休息，按时吃药。请假条我帮你记下，落下的课要及时补上。\nM: 好的，谢谢老师，我会把作业按时交上来。",
        "translation": [
            "M: Hello teacher. I have a cold and fever tomorrow, so I'd like to ask for one day off and return to class the day after.",
            "W: Rest well and take medicine on time. I'll record your leave; catch up on the missed classes promptly.",
            "M: Thank you, teacher. I will hand in the assignment on time.",
        ],
        "vocab": [
            {"term": "请假", "pos": "动词", "meaning": "请求准许离开学习工作。", "note": "请一天假。", "example": "想请一天假。"},
            {"term": "发烧", "pos": "名词", "meaning": "体温升高。", "note": "感冒发烧。", "example": "我明天感冒发烧。"},
            {"term": "请假条", "pos": "名词", "meaning": "说明请假的字条。", "note": "写请假条。", "example": "请假条我帮你记下。"},
        ],
        "analysis": [
            {"sentence": "我明天感冒发烧，想请一天假，后天再来上课。", "structure": "因果连贯：身体不适导致请假并说明返课时间。", "translation": "I have a fever and ask for one day off, returning the day after.", "note": "请假=ask for leave。"}
        ],
    },
    "mhk4-l305": {
        "title": "MHK四级听力「翻译题」练习：英语角",
        "tags": ["学习活动", "翻译"],
        "passage_title": "参加英语角",
        "text": "W: 你知道学校的英语角每周什么时候开始吗？\nM: 每周三晚七点在教学楼前的小花园，大家可以自由聊天、分享读物。\nW: 我口语不太好，去了会不会跟不上？要不要先准备几个话题？",
        "translation": [
            "W: Do you know when the school English corner starts each week?",
            "M: At seven every Wednesday evening in the small garden in front of the teaching building. People chat freely and share readings.",
            "W: My speaking is not very good; will I be left behind? Should I prepare some topics first?",
        ],
        "vocab": [
            {"term": "英语角", "pos": "名词", "meaning": "练习英语口语的聚会。", "note": "参加英语角。", "example": "学校的英语角每周什么时候开始。"},
            {"term": "口语", "pos": "名词", "meaning": "口头表达的语言能力。", "note": "口语不好。", "example": "我口语不太好。"},
            {"term": "话题", "pos": "名词", "meaning": "谈话的题目。", "note": "准备话题。", "example": "要不要先准备几个话题。"},
        ],
        "analysis": [
            {"sentence": "每周三晚七点在教学楼前的小花园，大家可以自由聊天、分享读物。", "structure": "先时间地点，再讲活动内容。", "translation": "At seven Wednesday in the garden, people chat and share readings.", "note": "口语=spoken English。"}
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
        n_seg = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(b["translation"]) == n_seg, f"{fn} 译文段数不符"
        ans = " ".join(b["translation"])
        doc = {
            "meta": {
                "id": fid, "level": "mhk4", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "translation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "请将这段对话翻译成英文。", "score": 0,
                    "explain": "关键信息+关键表达+漏译错译扣分",
                    "type": "translation", "ans": ans, "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "mhk4", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
