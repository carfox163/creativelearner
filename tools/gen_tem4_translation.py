# -*- coding: utf-8 -*-
"""生成 tem4 translation 翻译题补量 5 套（l302-l306），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem4-l302": {
        "title": "TEM4 Listening Translation: Course Enquiry",
        "tags": ["study", "translation"],
        "passage_title": "Asking About an Elective",
        "text": "M: Hello, I'm wondering whether the advanced writing course is open to second-year students. W: It normally requires a prior composition course, but second-year applicants may be admitted if their portfolio shows strong writing.",
        "translation": [
            "男：你好，我想了解高级写作课是否对大二学生开放。",
            "女：通常要求先修写作课，但如果作品集写作功底扎实，大二申请者也可录取。",
        ],
        "ans": "男：你好，我想知道高级写作课是否面向大二学生开放。女：该课通常要求先修一门写作课，但如果作品集显示写作功底扎实，大二申请者也可被录取。",
        "explain": "Cover level requirement, prior course, and the portfolio condition for second-year applicants.",
        "vocab": [
            {"term": "advanced", "pos": "adj.", "meaning": "高级的；进阶的。", "note": "反义词 elementary。", "example": "Advanced writing course."},
            {"term": "portfolio", "pos": "n.", "meaning": "作品集。", "note": "复数 portfolios。", "example": "Their portfolio."},
        ],
        "analysis": [
            {"sentence": "It normally requires a prior composition course, but second-year applicants may be admitted if their portfolio shows strong writing.", "structure": "转折条件句：常规要求与例外条件。", "translation": "通常先修写作课，作品集优异者可录。", "note": "portfolio=作品集。"}
        ],
    },
    "tem4-l303": {
        "title": "TEM4 Listening Translation: Returning Books",
        "tags": ["library", "translation"],
        "passage_title": "Renewing an Overdue Book",
        "text": "W: Excuse me, this book is two days overdue. Can I renew it rather than pay the fine? M: You may renew once if no one has reserved it, but overdue items still carry a small fee for the late days.",
        "translation": [
            "女：打扰一下，这本书逾期两天了。能续借而不交罚款吗？",
            "男：若无人预约可以续借一次，但逾期天数仍需付少量费用。",
        ],
        "ans": "女：打扰一下，这本书已经逾期两天。我可以续借而不缴纳罚款吗？男：如果无人预约，可以续借一次，但逾期天数仍需支付一笔小额费用。",
        "explain": "Cover overdue status, renewal condition and the late fee that still applies.",
        "vocab": [
            {"term": "overdue", "pos": "adj.", "meaning": "逾期的；过期的。", "note": "over + due。", "example": "Two days overdue."},
            {"term": "reserve", "pos": "v.", "meaning": "预约；预留。", "note": "名词 reservation。", "example": "No one has reserved it."},
        ],
        "analysis": [
            {"sentence": "You may renew once if no one has reserved it, but overdue items still carry a small fee for the late days.", "structure": "转折条件句：可续借条件与费用保留。", "translation": "无人预约可续借，逾期费仍付。", "note": "overdue=逾期的。"}
        ],
    },
    "tem4-l304": {
        "title": "TEM4 Listening Translation: Language Exchange",
        "tags": ["language", "translation"],
        "passage_title": "Finding a Language Partner",
        "text": "M: I'd like to practice conversational English with a partner, and I can help with Chinese in return. W: There is a notice board near the canteen where students post exchange requests; you can match someone whose level fits yours.",
        "translation": [
            "男：我想找搭档练习英语口语，作为回报我可以教对方中文。",
            "女：食堂附近有公告栏，学生在上面发布交流请求，你可以找水平相匹配的人。",
        ],
        "ans": "男：我想找一位搭档练习英语口语，作为交换我可以辅导对方中文。女：食堂附近有一块公告栏，学生在上面发布语言交换请求，你可以找一位水平与你相当的人。",
        "explain": "Cover language goal, mutual exchange, board location and matching by level.",
        "vocab": [
            {"term": "partner", "pos": "n.", "meaning": "搭档；伙伴。", "note": "复数 partners。", "example": "A partner."},
            {"term": "exchange", "pos": "n.", "meaning": "交换；交流。", "note": "也可作动词。", "example": "Exchange requests."},
        ],
        "analysis": [
            {"sentence": "There is a notice board near the canteen where students post exchange requests.", "structure": "定语从句：公告栏及其用途。", "translation": "食堂旁公告栏发布交换请求。", "note": "partner=搭档。"}
        ],
    },
    "tem4-l305": {
        "title": "TEM4 Listening Translation: Lecture Sign-up",
        "tags": ["campus", "translation"],
        "passage_title": "Booking a Guest Lecture",
        "text": "W: The guest lecture on modern poetry is open to all students; do I need to register in advance? M: Registration is optional, but it helps us prepare seats and handouts, and you will receive a reminder by email.",
        "translation": [
            "女：这场现代诗歌讲座面向全体学生，需要提前登记吗？",
            "男：登记自愿，但便于我们准备座位和讲义，还会通过邮件提醒你。",
        ],
        "ans": "女：这场关于现代诗歌的讲座面向全体学生，我需要提前登记吗？男：登记是自愿的，但便于我们安排座位和讲义，你还会收到一封邮件提醒。",
        "explain": "Cover open audience, optional registration, seating/handout preparation and email reminder.",
        "vocab": [
            {"term": "lecture", "pos": "n.", "meaning": "讲座；演讲。", "note": "也可作动词。", "example": "Guest lecture."},
            {"term": "handout", "pos": "n.", "meaning": "讲义；分发材料。", "note": "复合词。", "example": "Seats and handouts."},
        ],
        "analysis": [
            {"sentence": "Registration is optional, but it helps us prepare seats and handouts, and you will receive a reminder by email.", "structure": "转折并列：自愿登记与实际好处。", "translation": "登记自愿，便于备座讲义并邮件提醒。", "note": "handout=讲义。"}
        ],
    },
    "tem4-l306": {
        "title": "TEM4 Listening Translation: Extension Request",
        "tags": ["study", "translation"],
        "passage_title": "Asking for an Essay Extension",
        "text": "M: Professor, I'm asking whether I may hand in the essay two days late, since I was unwell earlier this week. W: Submit a short note explaining the reason, and I can approve a brief extension provided the draft is nearly complete.",
        "translation": [
            "男：老师，我想请问论文能否晚两天交，因为本周早些时候我身体不适。",
            "女：提交一份说明理由的简短申请，若初稿已基本完成，我可以批准短期延期。",
        ],
        "ans": "男：老师，请问我能否晚两天交论文？因为本周早些时候我身体不适。女：提交一份简短说明理由的申请，如果初稿已接近完成，我可以批准短期延期。",
        "explain": "Cover reason, late request, written note and the near-complete draft condition for approval.",
        "vocab": [
            {"term": "extension", "pos": "n.", "meaning": "延期；展期。", "note": "动词 extend。", "example": "Brief extension."},
            {"term": "draft", "pos": "n.", "meaning": "草稿；初稿。", "note": "动词 draft。", "example": "The draft is nearly complete."},
        ],
        "analysis": [
            {"sentence": "Submit a short note explaining the reason, and I can approve a brief extension provided the draft is nearly complete.", "structure": "条件祈使：交说明，初稿接近完成方可延期。", "translation": "交说明，初稿近完成则批延期。", "note": "extension=延期。"}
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
        tr = b["translation"] if isinstance(b["translation"], list) else [b["translation"]]
        assert len(tr) == n_lines, f"{fn} 译文句数不符"
        doc = {
            "meta": {
                "id": fid, "level": "tem4", "lang": "en",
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
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "tem4", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
