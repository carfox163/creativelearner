# -*- coding: utf-8 -*-
"""生成 toefl short 问答补量 5 套（l292-l296），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "toefl-l292": {
        "title": "TOEFL Listening Short Answer: Prerequisite Course",
        "tags": ["study", "short"],
        "passage_title": "Checking a Course Requirement",
        "text": "M: Can I sign up for advanced statistics this term? W: It requires a prerequisite in basic statistics, so check your transcript first; if that course is missing, you must register for the basic one.",
        "translation": [
            "男：这学期能报高级统计吗？",
            "女：它要求先修基础统计，先看你的成绩单；若缺这门课，就得先注册基础课。",
        ],
        "q": "What must the man do if the prerequisite is missing?",
        "ans": "Register for the basic statistics course first.",
        "explain": "Score point: take the basic statistics prerequisite first.",
        "vocab": [
            {"term": "prerequisite", "pos": "n.", "meaning": "先修课程；先决条件。", "note": "pre- 前缀。", "example": "A prerequisite in basic statistics."},
            {"term": "register", "pos": "v.", "meaning": "注册；报名。", "note": "名词 registration。", "example": "Register for the basic one."},
        ],
        "analysis": [
            {"sentence": "It requires a prerequisite in basic statistics, so check your transcript first; if that course is missing, you must register for the basic one.", "structure": "因果 + 条件：先修要求与缺课处置。", "translation": "先修基础统计，缺则先注册基础课。", "note": "prerequisite=先修课。"}
        ],
    },
    "toefl-l293": {
        "title": "TOEFL Listening Short Answer: Citation Rule",
        "tags": ["study", "short"],
        "passage_title": "Citing an Online Source",
        "text": "W: Do I have to cite an online article I rewrite in my own words? M: Yes, even paraphrased ideas belong to their original author; note the source and avoid close copying without quotation marks.",
        "translation": [
            "女：我用自己的话改写的网络文章，也要标注出处吗？",
            "男：要，即便转述的观点也归原作者；注明来源，不加引号不要近似照抄。",
        ],
        "q": "What should the student do with paraphrased online ideas?",
        "ans": "Cite the original source and avoid close copying without quotation marks.",
        "explain": "Score points: cite the source; avoid close copying without quotes.",
        "vocab": [
            {"term": "article", "pos": "n.", "meaning": "文章；论文。", "note": "复数 articles。", "example": "An online article."},
            {"term": "source", "pos": "n.", "meaning": "来源；出处。", "note": "复数 sources。", "example": "Note the source."},
        ],
        "analysis": [
            {"sentence": "Even paraphrased ideas belong to their original author; note the source and avoid close copying without quotation marks.", "structure": "并列：转述须署名，近抄须引号。", "translation": "转述归原作者，注明来源不照抄。", "note": "article=文章。"}
        ],
    },
    "toefl-l294": {
        "title": "TOEFL Listening Short Answer: Dorm Noise",
        "tags": ["campus", "short"],
        "passage_title": "Sharing a Quiet Study Room",
        "text": "M: The dorm study room is noisy after dinner. W: Keep voices low there, and agree on a study schedule so everyone knows when to stay quiet; the room is meant for review, not social calls.",
        "translation": [
            "男：宿舍自习室晚饭后很吵。",
            "女：在那里压低声音，商量好学习时段，让大家都知道何时保持安静；自习室用于复习，不是串门聊天的地方。",
        ],
        "q": "What does the woman suggest to keep the room quiet?",
        "ans": "Keep voices low and agree on a shared study schedule for quiet hours.",
        "explain": "Score points: low voices; agreed shared study schedule.",
        "vocab": [
            {"term": "schedule", "pos": "n.", "meaning": "时间表；安排。", "note": "复数 schedules。", "example": "A study schedule."},
            {"term": "review", "pos": "n.", "meaning": "复习；回顾。", "note": "也可作动词。", "example": "Meant for review."},
        ],
        "analysis": [
            {"sentence": "Keep voices low there, and agree on a study schedule so everyone knows when to stay quiet.", "structure": "并列目的句：低声 + 商定时段以保安静。", "translation": "低声并商定学习时段。", "note": "schedule=安排。"}
        ],
    },
    "toefl-l295": {
        "title": "TOEFL Listening Short Answer: Essay Extension",
        "tags": ["study", "short"],
        "passage_title": "Asking for a Few Extra Days",
        "text": "W: Professor, may I hand in the paper two days late? I was unwell this week. M: Send a short note stating the reason, and I can approve a brief extension provided the draft is nearly complete.",
        "translation": [
            "女：老师，论文能晚两天交吗？这周我身体不适。",
            "男：提交一份说明理由的简短申请，若初稿已基本完成，我可以批准短期延期。",
        ],
        "q": "On what condition can the man approve the extension?",
        "ans": "The draft is nearly complete, and a short note states the reason.",
        "explain": "Score points: near-complete draft; written note of the reason.",
        "vocab": [
            {"term": "extension", "pos": "n.", "meaning": "延期；展期。", "note": "动词 extend。", "example": "A brief extension."},
            {"term": "draft", "pos": "n.", "meaning": "草稿；初稿。", "note": "动词 draft。", "example": "The draft is nearly complete."},
        ],
        "analysis": [
            {"sentence": "Send a short note stating the reason, and I can approve a brief extension provided the draft is nearly complete.", "structure": "条件祈使：交说明，初稿近完成则延期。", "translation": "交说明，初稿近完成则批延期。", "note": "extension=延期。"}
        ],
    },
    "toefl-l296": {
        "title": "TOEFL Listening Short Answer: Part-time Job",
        "tags": ["campus", "short"],
        "passage_title": "Balancing Work and Study",
        "text": "M: I want a part-time job, but I worry about my workload. W: Check the hours first; a limited on-campus shift usually fits a class schedule, while a long commute may leave you too tired for review.",
        "translation": [
            "男：我想找份兼职，但担心课业负担。",
            "女：先看工时；校内短时班通常配合课表，而通勤过长可能让你疲惫得无暇复习。",
        ],
        "q": "Which job suits the student's schedule?",
        "ans": "A limited on-campus shift, rather than a job with a long commute.",
        "explain": "Score points: short on-campus hours; avoid long commute.",
        "vocab": [
            {"term": "workload", "pos": "n.", "meaning": "课业负担。", "note": "复合词。", "example": "My workload."},
            {"term": "shift", "pos": "n.", "meaning": "轮班；班次。", "note": "也可作动词。", "example": "On-campus shift."},
        ],
        "analysis": [
            {"sentence": "A limited on-campus shift usually fits a class schedule, while a long commute may leave you too tired for review.", "structure": "while 对照：校内短时与长通勤对比。", "translation": "校内短时合课表，长通勤则疲惫。", "note": "workload=课业负担。"}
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
            "file": fn, "level": "toefl", "type": "short",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
