# -*- coding: utf-8 -*-
"""生成 toefl translation 翻译题补量 5 套（l302-l306），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "toefl-l302": {
        "title": "TOEFL Listening Translation: Course Enquiry",
        "tags": ["study", "translation"],
        "passage_title": "Asking About an Elective",
        "text": "M: Is the debate open to first-year students? W: It requires a one-hour speaking workshop first, so sign up for that; the workshop runs twice a week and leaves time for your other classes.",
        "translation": [
            "男：辩论课对大一新生开放吗？",
            "女：需要先修一小时的口语工作坊，所以先报名那门；工作坊每周两次，不会挤占其他课程时间。",
        ],
        "ans": "男：辩论课对大一新生开放吗？女：需要先修一门一小时的口语工作坊，所以先报名那门；工作坊每周两次，会留出时间给你的其他课程。",
        "explain": "Cover prerequisite workshop, registration and that it leaves time for other classes.",
        "vocab": [
            {"term": "workshop", "pos": "n.", "meaning": "讲习班；工作坊。", "note": "复数 workshops。", "example": "A speaking workshop."},
            {"term": "class", "pos": "n.", "meaning": "课程；班级。", "note": "复数 classes。", "example": "Other classes."},
        ],
        "analysis": [
            {"sentence": "It requires a one-hour speaking workshop first, so sign up for that; the workshop runs twice a week and leaves time for your other classes.", "structure": "因果 + 并列：先修工作坊及其时间安排。", "translation": "先修口语工作坊，每周两次不挤课。", "note": "workshop=工作坊。"}
        ],
    },
    "toefl-l303": {
        "title": "TOEFL Listening Translation: Library Loan",
        "tags": ["library", "translation"],
        "passage_title": "Renewing a Borrowed Book",
        "text": "W: The reference book I need is on reserve; can I renew it? M: Reserved books can't leave the room, but you may keep access for another week if no one has requested it; just bring it to the desk to extend the loan.",
        "translation": [
            "女：我需要的参考书仅限馆内阅览，能续借吗？",
            "男：馆内阅览的书不能带出房间，但无人预约可再续用一周；把书拿到柜台办理延期即可。",
        ],
        "ans": "女：我需要的那部参考书仅限馆内阅览，我可以续借吗？男：馆内阅览的书不能带出房间，但如果无人预约，你可以再续用一周；把书拿到柜台办理借阅延期即可。",
        "explain": "Cover reserve restriction, one-week renewal if unrequested, and the desk procedure.",
        "vocab": [
            {"term": "reserve", "pos": "n.", "meaning": "馆内预约；仅限阅览。", "note": "on reserve 限定阅览。", "example": "On reserve."},
            {"term": "renew", "pos": "v.", "meaning": "续借；延长。", "note": "名词 renewal。", "example": "Renew it."},
        ],
        "analysis": [
            {"sentence": "Reserved books can't leave the room, but you may keep access for another week if no one has requested it.", "structure": "转折条件：不可带出，条件续用。", "translation": "不可带出，无人预约可续一周。", "note": "renew=续借。"}
        ],
    },
    "toefl-l304": {
        "title": "TOEFL Listening Translation: Dorm Repair",
        "tags": ["campus", "translation"],
        "passage_title": "Reporting a Broken Heater",
        "text": "M: The heater in my dorm room has stopped working; how do I request maintenance? W: Fill out the maintenance form online with your room number and the problem; staff usually visit within two working days, and urgent cases are handled sooner.",
        "translation": [
            "男：宿舍暖气坏了，怎么报修？",
            "女：在网上填写维修单，注明房间号和问题；工作人员通常两个工作日内上门，紧急情况会尽快处理。",
        ],
        "ans": "男：我宿舍房间的暖气坏了，该怎样申请维修？女：在网上填写维修申请单，注明房间号和问题；工作人员通常在两个工作日内上门，紧急情况会优先处理。",
        "explain": "Cover online form, room number and problem, two-day standard and urgent priority.",
        "vocab": [
            {"term": "maintenance", "pos": "n.", "meaning": "维修；维护。", "note": "动词 maintain。", "example": "Request maintenance."},
            {"term": "request", "pos": "v.", "meaning": "申请；请求。", "note": "名词 request。", "example": "Request maintenance."},
        ],
        "analysis": [
            {"sentence": "Fill out the maintenance form online with your room number and the problem; staff usually visit within two working days, and urgent cases are handled sooner.", "structure": "并列：报修流程与时限。", "translation": "网上填单，两个工作日内上门。", "note": "maintenance=维修。"}
        ],
    },
    "toefl-l305": {
        "title": "TOEFL Listening Translation: Lecture Sign-up",
        "tags": ["campus", "translation"],
        "passage_title": "Registering for a Talk",
        "text": "W: The guest lecture is open to all; should I register beforehand? M: Registration is optional, but it helps us prepare seats and handouts, and you will get a reminder by campus email.",
        "translation": [
            "女：这场讲座面向全体学生，需要提前登记吗？",
            "男：登记自愿，但便于我们准备座位和讲义，你还会收到校内邮件提醒。",
        ],
        "ans": "女：这场嘉宾讲座面向全体学生，我需要提前登记吗？男：登记是自愿的，但便于我们安排座位和讲义，你还会收到一封校内邮件提醒。",
        "explain": "Cover open audience, optional registration, seating/handout preparation and email reminder.",
        "vocab": [
            {"term": "handout", "pos": "n.", "meaning": "讲义；分发材料。", "note": "复合词。", "example": "Seats and handouts."},
            {"term": "register", "pos": "v.", "meaning": "登记；注册。", "note": "名词 registration。", "example": "Register beforehand."},
        ],
        "analysis": [
            {"sentence": "Registration is optional, but it helps us prepare seats and handouts, and you will get a reminder by campus email.", "structure": "转折并列：自愿登记与实际好处。", "translation": "登记自愿，便于备座讲义并邮件提醒。", "note": "handout=讲义。"}
        ],
    },
    "toefl-l306": {
        "title": "TOEFL Listening Translation: Extension Request",
        "tags": ["study", "translation"],
        "passage_title": "Asking for an Essay Extension",
        "text": "M: Professor, may I hand in the paper two days late? I was unwell earlier this week. W: Send a short note stating the reason, and I can approve a brief extension provided the draft is nearly complete.",
        "translation": [
            "男：老师，论文能晚两天交吗？本周早些时候我身体不适。",
            "女：提交一份说明理由的简短申请，若初稿已基本完成，我可以批准短期延期。",
        ],
        "ans": "男：老师，请问我能否晚两天交论文？本周早些时候我身体不适。女：提交一份简短说明理由的申请，如果初稿已接近完成，我可以批准短期延期。",
        "explain": "Cover reason, late request, written note and the near-complete draft condition.",
        "vocab": [
            {"term": "draft", "pos": "n.", "meaning": "草稿；初稿。", "note": "动词 draft。", "example": "The draft is nearly complete."},
            {"term": "extension", "pos": "n.", "meaning": "延期；展期。", "note": "动词 extend。", "example": "A brief extension."},
        ],
        "analysis": [
            {"sentence": "Send a short note stating the reason, and I can approve a brief extension provided the draft is nearly complete.", "structure": "条件祈使：交说明，初稿近完成则延期。", "translation": "交说明，初稿近完成则批延期。", "note": "extension=延期。"}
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
                "id": fid, "level": "toefl", "lang": "en",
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
            "file": fn, "level": "toefl", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
