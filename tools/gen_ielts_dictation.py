# -*- coding: utf-8 -*-
"""生成 ielts dictation 补量 5 套（l282-l286），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "ielts-l282": {
        "title": "IELTS Listening Dictation: Club Recruitment Notice",
        "tags": ["campus", "dictation"],
        "passage_title": "Calling New Club Members",
        "text": "Dear students, the Students' Union is pleased to invite you to our annual club recruitment fair. More than twenty clubs will set up stands near the main hall this Wednesday, from ten in the morning until four in the afternoon. You can explore photography, debate, hiking, and volunteer clubs, and talk with current members about their activities. Joining a club is a good way to meet people with similar interests and to develop new skills. Registration for most clubs is free, and you may attend two or three trial sessions before making a choice. If you are unsure where to begin, visit the Union desk for advice on which club fits your interests and schedule.",
        "translation": [
            "亲爱的同学们，学生会很高兴邀请大家参加一年一度的社团招新集会。本周三上午十点到下午四点，二十多个社团将在主礼堂附近设展位。你可以了解摄影、辩论、徒步和志愿者社团，与现有成员交流他们的活动。加入社团是结识志趣相投的人、培养新技能的好途径。多数社团免费注册，你可以先参加两到三次体验活动再做选择。如果拿不定主意，可到学生会咨询台，了解哪个社团适合自己的兴趣和时间安排。",
        ],
        "vocab": [
            {"term": "recruitment", "pos": "n.", "meaning": "招募；招新。", "note": "动词 recruit。", "example": "Club recruitment fair."},
            {"term": "registration", "pos": "n.", "meaning": "登记；注册。", "note": "动词 register。", "example": "Registration for most clubs is free."},
            {"term": "trial", "pos": "adj.", "meaning": "试用的；试验的。", "note": "trial session 体验课。", "example": "Attend two or three trial sessions."},
        ],
        "analysis": [
            {"sentence": "Joining a club is a good way to meet people with similar interests and to develop new skills.", "structure": "主系表：动名词作主语，后接两个并列不定式说明途径。", "translation": "参加社团是结识同好、培养技能的途径。", "note": "recruitment=招募。"}
        ],
    },
    "ielts-l283": {
        "title": "IELTS Listening Dictation: Green Travel Initiative",
        "tags": ["environment", "dictation"],
        "passage_title": "Choosing Greener Ways to Travel",
        "text": "Reducing the carbon footprint of daily travel is a practical way to protect the local environment. For short journeys within town, walking or cycling produces no emissions and keeps you fit. Where distances are longer, the bus and the subway carry many passengers at once and use less energy per person than private cars. Combining these options, for example cycling to the station and taking the train, is often cheaper and faster than driving alone. Students are encouraged to plan trips in advance and to share rides with classmates when public transport is unavailable. Even small choices, repeated every day, can lower pollution and make the neighborhood a cleaner place to live.",
        "translation": [
            "减少日常出行的碳排放，是保护当地环境的切实做法。短途出行时，步行或骑车不产生尾气，还能锻炼身体。距离较远时，公交和地铁一次可载多人，人均能耗低于私家车。把这些方式结合起来，例如骑车到车站再乘火车，通常比独自开车更省钱、更快。在公共交通不便时，鼓励学生提前规划行程，与同学拼车。每天重复的微小选择，也能降低污染，让居住的街区更干净。",
        ],
        "vocab": [
            {"term": "emission", "pos": "n.", "meaning": "排放；排放物。", "note": "carbon emission 碳排放。", "example": "Walking or cycling produces no emissions."},
            {"term": "private", "pos": "adj.", "meaning": "私人的；私有的。", "note": "private car 私家车。", "example": "Less energy than private cars."},
            {"term": "neighborhood", "pos": "n.", "meaning": "街区；社区。", "note": "美式拼写。", "example": "A cleaner neighborhood to live in."},
        ],
        "analysis": [
            {"sentence": "Combining these options, for example cycling to the station and taking the train, is often cheaper and faster than driving alone.", "structure": "比较句：动名词主语 + 插入举例 + 与独自开车比较。", "translation": "组合出行常比独自开车更省钱更快。", "note": "emission=排放。"}
        ],
    },
    "ielts-l284": {
        "title": "IELTS Listening Dictation: Library Borrowing Rules",
        "tags": ["library", "dictation"],
        "passage_title": "Library Borrowing Guidelines",
        "text": "All registered students may borrow books from the main library with a valid student card. Undergraduates can take up to eight books at a time, while postgraduates may borrow twelve. Each loan is normally kept for three weeks, and one renewal is allowed if the book has not been reserved by another reader. Reference books and current journals cannot be taken out of the building, but they may be consulted in the reading room. Damaged or lost items must be reported to the desk and compensated according to the library's policy. Please keep books clean and do not remove any pages, notes, or library marks.",
        "translation": [
            "所有注册学生可凭有效学生证到主图书馆借书。本科生一次最多借八本，研究生可借十二本。借阅期一般为三周，若该书未被其他读者预约，可续借一次。参考书和现期期刊不外借，可在阅览室查阅。损坏或遗失的图书须到服务台登记，并按图书馆规定赔偿。请保持图书整洁，不得撕除任何书页、笔记或馆藏标记。",
        ],
        "vocab": [
            {"term": "renewal", "pos": "n.", "meaning": "续借；更新。", "note": "动词 renew。", "example": "One renewal is allowed."},
            {"term": "reserve", "pos": "v.", "meaning": "预约；预留。", "note": "过去式 reserved。", "example": "Not reserved by another reader."},
            {"term": "compensate", "pos": "v.", "meaning": "赔偿；补偿。", "note": "compensate for。", "example": "Compensated according to the policy."},
        ],
        "analysis": [
            {"sentence": "Each loan is normally kept for three weeks, and one renewal is allowed if the book has not been reserved by another reader.", "structure": "并列复合句：借阅期限 + 条件从句说明续借前提。", "translation": "借阅三周，未被预约可续借一次。", "note": "renewal=续借。"}
        ],
    },
    "ielts-l285": {
        "title": "IELTS Listening Dictation: Health Lecture Notice",
        "tags": ["health", "dictation"],
        "passage_title": "Talk on Student Well-being",
        "text": "The college health center will hold an open lecture on student well-being next Thursday evening, from six to eight, in Room 204 of the Arts Building. The speaker will discuss how to manage stress before exams, maintain regular sleep, and balance study with exercise. Students who feel persistently tired or anxious are welcome to raise questions during the discussion. The lecture is free, and no booking is required; simply arrive ten minutes early to collect a handout. A short guide to campus counseling services will also be available at the door. We hope the session helps you build habits that support both your studies and your general health.",
        "translation": [
            "学院健康中心将于下周四晚六点到八点，在艺术楼 204 室举办一场关于学生身心健康的公开讲座。讲者将讨论考前如何管理压力、保持规律睡眠，以及如何在学习与锻炼之间取得平衡。长期感到疲惫或焦虑的同学可在讨论环节提问。讲座免费，无需预约，提前十分钟到场领取讲义即可。门口还提供校园心理咨询服务简介手册。希望本次活动能帮助大家养成兼顾学业与整体健康的习惯。",
        ],
        "vocab": [
            {"term": "well-being", "pos": "n.", "meaning": "身心健康；幸福。", "note": "也作 welfare。", "example": "Talk on student well-being."},
            {"term": "anxious", "pos": "adj.", "meaning": "焦虑的；担忧的。", "note": "名词 anxiety。", "example": "Feel persistently anxious."},
            {"term": "counseling", "pos": "n.", "meaning": "咨询；心理辅导。", "note": "名词 counselor 辅导员。", "example": "Campus counseling services."},
        ],
        "analysis": [
            {"sentence": "The speaker will discuss how to manage stress before exams, maintain regular sleep, and balance study with exercise.", "structure": "并列不定式：manage / maintain / balance 三项宾语并列。", "translation": "讲者将讨论减压、睡眠与学习锻炼的平衡。", "note": "well-being=身心健康。"}
        ],
    },
    "ielts-l286": {
        "title": "IELTS Listening Dictation: City Travel Guide",
        "tags": ["travel", "dictation"],
        "passage_title": "Getting to Know the Old Town",
        "text": "The old town is the most popular area for visitors, and it can be explored comfortably on foot. Begin at the central square, where the town hall and a twelfth-century church stand side by side. From there, follow the narrow streets toward the river, passing several bookshops and a covered market that sells local food. On the opposite bank, the museum displays paintings and objects from the region's history. Buses run every fifteen minutes back to the station, but visitors who prefer a quieter route can take the riverside path. Allow at least half a day to see the main sights, and set aside time to rest at one of the sidewalk cafes.",
        "translation": [
            "老城区是游客最集中的区域，步行即可从容游览。从中央广场开始，市政厅和一座十二世纪教堂并排而立。再沿狭窄街道走向河边，途经几家书店和一个售卖本地食品的室内市场。对岸的博物馆展出本地区历史上的绘画和器物。公交每十五分钟一班返回车站，喜欢安静路线的游客可走河边步道。参观主要景点至少预留半天，并留出时间在街边咖啡馆休息。",
        ],
        "vocab": [
            {"term": "explore", "pos": "v.", "meaning": "探索；游览。", "note": "名词 exploration。", "example": "Explored comfortably on foot."},
            {"term": "side by side", "pos": "phrase", "meaning": "并排；并列。", "note": "固定短语。", "example": "Stand side by side."},
            {"term": "sight", "pos": "n.", "meaning": "景点；景象。", "note": "常用复数 sights。", "example": "See the main sights."},
        ],
        "analysis": [
            {"sentence": "Buses run every fifteen minutes back to the station, but visitors who prefer a quieter route can take the riverside path.", "structure": "转折复合句：公交情况 + 定语从句说明另一选择。", "translation": "公交每十五分钟一班，也可走河边步道。", "note": "sight=景点。"}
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
        doc = {
            "meta": {
                "id": fid, "level": "ielts", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "dictation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Listen and write down the passage.", "score": 0,
                    "explain": "Check against the original sentence by sentence; each missing or wrong word deducts 0.5 points.",
                    "type": "dictation", "ans": b["text"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "ielts", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
