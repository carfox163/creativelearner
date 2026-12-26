# -*- coding: utf-8 -*-
"""生成 tem8 translation 翻译题补量 5 套（l302-l306），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem8-l302": {
        "title": "TEM8 Listening Translation: Essay Topic",
        "tags": ["study", "translation"],
        "passage_title": "Narrowing Down a Research Topic",
        "text": "M: My essay topic on bilingualism is too broad; how can I narrow it? W: Focus on one age group or one city, and limit the question to a setting where you can actually collect materials.",
        "translation": [
            "男：我写双语现象的论文题目太宽泛了，该怎么缩小范围？",
            "女：聚焦一个年龄段或一座城市，把问题限定在你确实能收集到材料的场景里。",
        ],
        "ans": "男：我关于双语现象的论文题目太宽泛，该怎样缩小范围？女：聚焦一个年龄段或一座城市，并把问题限定在你确实能够收集到材料的场景之中。",
        "explain": "Cover topic breadth, narrowing to one group/city and the material-collection condition.",
        "vocab": [
            {"term": "topic", "pos": "n.", "meaning": "题目；话题。", "note": "复数 topics。", "example": "Essay topic."},
            {"term": "broad", "pos": "adj.", "meaning": "宽泛的；广泛的。", "note": "反义词 narrow。", "example": "Too broad."},
        ],
        "analysis": [
            {"sentence": "Focus on one age group or one city, and limit the question to a setting where you can actually collect materials.", "structure": "祈使并列：聚焦对象，限定场景。", "translation": "聚焦一组一城，限定可取材场景。", "note": "topic=题目。"}
        ],
    },
    "tem8-l303": {
        "title": "TEM8 Listening Translation: Library Source",
        "tags": ["library", "translation"],
        "passage_title": "Finding a Scholarly Source",
        "text": "W: The older study on the shelf is reserved for reference; may I copy its main chapters? M: You may photocopy the chapters here, but the book cannot leave the room; you can renew access for another week if no one has requested it.",
        "translation": [
            "女：架上那篇较早的研究是馆藏参考书，我可以复印主要章节吗？",
            "男：可以在这里复印章节，但书不能带出房间；若无人预约，你可以再续用一周。",
        ],
        "ans": "女：架上那部较早的研究属于馆藏参考书，我可以复印其中主要章节吗？男：你可以在馆内复印章节，但书不能带出房间；如果无人预约，你还可以再续用一周。",
        "explain": "Cover reference status, photocopy on site, no removal and optional one-week renewal.",
        "vocab": [
            {"term": "study", "pos": "n.", "meaning": "研究；研究文献。", "note": "复数 studies。", "example": "The older study."},
            {"term": "renew", "pos": "v.", "meaning": "续借；延长。", "note": "名词 renewal。", "example": "Renew access."},
        ],
        "analysis": [
            {"sentence": "You may photocopy the chapters here, but the book cannot leave the room; you can renew access for another week if no one has requested it.", "structure": "转折并列 + 条件：可复印不可带出，条件续用。", "translation": "可馆内复印，不可带出，无人预约可续一周。", "note": "study=研究文献。"}
        ],
    },
    "tem8-l304": {
        "title": "TEM8 Listening Translation: Translation Workshop",
        "tags": ["translation", "workshop"],
        "passage_title": "Choosing an Equivalent",
        "text": "M: This idiom has no direct English equivalent, so I am forced to explain it. W: Check the context first; if a close word exists, use it, otherwise keep the original meaning and add a short note for readers.",
        "translation": [
            "男：这个习语在英语里没有直接对应，我只能加以解释。",
            "女：先看语境；有相近的词就用，否则保留原意，再为读者加一条简短注释。",
        ],
        "ans": "男：这个习语在英语中没有直接对应的说法，所以我只能加以解释。女：先查看语境；如果有相近的词就使用，否则保留原意，并为读者补充一条简短注释。",
        "explain": "Cover missing equivalent, context check, close word use, and meaning plus short note.",
        "vocab": [
            {"term": "equivalent", "pos": "n.", "meaning": "对应词；对等表达。", "note": "形容词 equivalent。", "example": "Direct equivalent."},
            {"term": "context", "pos": "n.", "meaning": "语境；上下文。", "note": "复数 contexts。", "example": "Check the context."},
        ],
        "analysis": [
            {"sentence": "If a close word exists, use it, otherwise keep the original meaning and add a short note for readers.", "structure": "条件对照：有近词则用，无则保义加注。", "translation": "有近词用近词，无则保义加注。", "note": "equivalent=对应词。"}
        ],
    },
    "tem8-l305": {
        "title": "TEM8 Listening Translation: Lecture Register",
        "tags": ["campus", "translation"],
        "passage_title": "Registering for a Guest Lecture",
        "text": "W: The lecture on academic style is open to all students; should I register beforehand? M: Registration is optional, but it helps us prepare seats and handouts, and you will get a reminder by email.",
        "translation": [
            "女：这场关于学术文体的讲座面向全体学生，需要提前登记吗？",
            "男：登记自愿，但便于我们准备座位和讲义，你还会收到一封邮件提醒。",
        ],
        "ans": "女：这场关于学术文体的讲座面向全体学生，我需要提前登记吗？男：登记是自愿的，但便于我们安排座位和讲义，你还会收到一封邮件提醒。",
        "explain": "Cover open audience, optional registration, seating/handout preparation and email reminder.",
        "vocab": [
            {"term": "lecture", "pos": "n.", "meaning": "讲座；演讲。", "note": "也可作动词。", "example": "The lecture on academic style."},
            {"term": "handout", "pos": "n.", "meaning": "讲义；分发材料。", "note": "复合词。", "example": "Seats and handouts."},
        ],
        "analysis": [
            {"sentence": "Registration is optional, but it helps us prepare seats and handouts, and you will get a reminder by email.", "structure": "转折并列：自愿登记与实际好处。", "translation": "登记自愿，便于备座讲义并邮件提醒。", "note": "handout=讲义。"}
        ],
    },
    "tem8-l306": {
        "title": "TEM8 Listening Translation: Extension Request",
        "tags": ["study", "translation"],
        "passage_title": "Asking for an Essay Extension",
        "text": "M: Professor, may I hand in the essay two days late? I was unwell earlier this week. W: Send a short note stating the reason, and I can approve a brief extension provided the draft is nearly complete.",
        "translation": [
            "男：老师，论文能否晚两天交？本周早些时候我身体不适。",
            "女：提交一份说明理由的简短申请，若初稿已基本完成，我可以批准短期延期。",
        ],
        "ans": "男：老师，请问我能否晚两天交论文？本周早些时候我身体不适。女：提交一份简短说明理由的申请，如果初稿已接近完成，我可以批准短期延期。",
        "explain": "Cover reason, late request, written note and the near-complete draft condition for approval.",
        "vocab": [
            {"term": "draft", "pos": "n.", "meaning": "草稿；初稿。", "note": "动词 draft。", "example": "The draft is nearly complete."},
            {"term": "extension", "pos": "n.", "meaning": "延期；展期。", "note": "动词 extend。", "example": "A brief extension."},
        ],
        "analysis": [
            {"sentence": "Send a short note stating the reason, and I can approve a brief extension provided the draft is nearly complete.", "structure": "条件祈使：交说明，初稿接近完成方可延期。", "translation": "交说明，初稿近完成则批延期。", "note": "extension=延期。"}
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
            "file": fn, "level": "tem8", "type": "translation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
