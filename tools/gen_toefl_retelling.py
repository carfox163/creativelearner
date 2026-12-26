# -*- coding: utf-8 -*-
"""生成 toefl retelling 补量 5 套（l287-l291），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "toefl-l287": {
        "title": "TOEFL Listening Retelling: Course Advice",
        "tags": ["study", "retelling"],
        "passage_title": "Choosing an Elective with an Advisor",
        "text": "During freshman week, Maria met her academic advisor to plan the next semester. She wanted an elective that would fit her busy workload, so the advisor compared two options: one seminar with weekly essays and one lecture course with a final paper. He warned that the seminar sounded easy but required steady writing, while the lecture course left more free time. Maria was also advised to leave one afternoon open for discussion groups. She finally picked the lecture course, and the advisor noted her choice in the registration record. The meeting helped her avoid a schedule that would have been too heavy.",
        "ans": "During freshman week Maria met her advisor to plan the next semester. She wanted an elective fitting her busy workload, so the advisor compared a seminar with weekly essays and a lecture course with a final paper. He warned the seminar sounded easy but required steady writing, while the lecture course left more free time, and advised leaving one afternoon open for groups. Maria chose the lecture course, and her advisor recorded it. The meeting helped her avoid an over-heavy schedule.",
        "translation": [
            "新生周期间，玛丽亚见学业导师规划下学期。她想选一门不加重忙碌学业的选修课，导师比较了两个选项：一门每周写论文的研讨课，和一门只交期末论文的讲座课。他提醒，研讨课听着轻松却需要持续写作，讲座课则留出更多空闲时间。导师还建议她留一个下午给讨论小组。玛丽亚最终选了讲座课，导师把选择记入选课记录。这次会面帮她避开了负担过重的课表。",
        ],
        "vocab": [
            {"term": "advisor", "pos": "n.", "meaning": "指导教师；顾问。", "note": "动词 advise。", "example": "Academic advisor."},
            {"term": "elective", "pos": "n.", "meaning": "选修课。", "note": "反义词 required。", "example": "An elective."},
            {"term": "workload", "pos": "n.", "meaning": "课业负担。", "note": "复合词。", "example": "Busy workload."},
        ],
        "analysis": [
            {"sentence": "He warned that the seminar sounded easy but required steady writing, while the lecture course left more free time.", "structure": "宾语从句 + while 对照：两门课负担对比。", "translation": "研讨课需持续写作，讲座课更空闲。", "note": "advisor=导师。"}
        ],
    },
    "toefl-l288": {
        "title": "TOEFL Listening Retelling: Class Survey",
        "tags": ["study", "retelling"],
        "passage_title": "Running a Small Study",
        "text": "A research methods class carried out a survey of student attitudes toward campus dining. Each team drafted a short questionnaire, then collected responses from classmates and nearby students. At first the hypothesis was that most students complained about variety, but the sample mainly covered freshmen, so the team questioned its wider value. They compared their answers with an older campus report and noted the small sample as a clear limitation. The final conclusion was cautious: the survey suggested mild dissatisfaction with meal quality, but it could not speak for the whole student body. The team learned that a careful conclusion depends on a representative sample.",
        "ans": "A research methods class surveyed student attitudes toward campus dining. Teams drafted a questionnaire and collected responses from classmates and nearby students. At first the hypothesis was that most students complained about variety, but the sample mainly covered freshmen, so its wider value was questioned. Comparing an older report, they noted the small sample as a limitation. The cautious conclusion was mild dissatisfaction with meal quality, not representative of the whole body; the team learned a careful conclusion needs a representative sample.",
        "translation": [
            "一门研究方法课开展了学生对校园餐饮态度的调查。各组起草简短问卷，再收集同班和附近学生的回答。起初假设是多数学生抱怨菜品单一，但样本主要来自大一新生，因此小组质疑其推广价值。他们与一份较早的校园报告对照，并把样本偏小明确列为局限。最终结论很谨慎：调查显示对饭菜质量略有不满，但不能代表全体学生。小组认识到，谨慎的结论依赖有代表性的样本。",
        ],
        "vocab": [
            {"term": "hypothesis", "pos": "n.", "meaning": "假设；假说。", "note": "复数 hypotheses。", "example": "The hypothesis was."},
            {"term": "sample", "pos": "n.", "meaning": "样本。", "note": "复数 samples。", "example": "The sample mainly covered."},
            {"term": "conclusion", "pos": "n.", "meaning": "结论。", "note": "复数 conclusions。", "example": "The final conclusion."},
        ],
        "analysis": [
            {"sentence": "The final conclusion was cautious: the survey suggested mild dissatisfaction with meal quality, but it could not speak for the whole student body.", "structure": "冒号解释 + 转折：结论谨慎且代表性有限。", "translation": "结论谨慎，不满轻微且不代表全体。", "note": "hypothesis=假设。"}
        ],
    },
    "toefl-l289": {
        "title": "TOEFL Listening Retelling: Volunteer Club",
        "tags": ["campus", "retelling"],
        "passage_title": "Organizing a Charity Sale",
        "text": "The campus volunteer club planned a charity sale to raise money for a local shelter. Members divided tasks: some booked the hall, others collected donated books and kitchenware, and a few designed posters. On the day, they set up tables, priced items, and talked to visitors who stopped by. Some goods sold slowly at first, so the team bundled a few items together to attract buyers. By closing time, the club had collected a decent amount, which was handed to the shelter's representative. Several members said the event taught them planning and teamwork, and they hoped to repeat it next term.",
        "ans": "The campus volunteer club held a charity sale to raise money for a local shelter. Members divided tasks: booking the hall, collecting donated books and kitchenware, and designing posters. On the day they set up tables, priced items and talked to visitors. Some goods sold slowly, so the team bundled items together to attract buyers. By closing they collected a decent amount, handed to the shelter's representative. Members learned planning and teamwork and hoped to repeat it next term.",
        "translation": [
            "校园志愿社团筹办义卖，为当地收容所筹款。成员分工：有人订场地，有人募集捐赠的书籍和厨具，少数人设计海报。当天他们摆好桌子、给物品定价，并与路过的参观者交谈。有些货物起初卖得慢，小组便把几件捆在一起吸引买家。闭摊时社团筹到一笔可观款项，交给了收容所代表。几位成员说活动让他们学会了规划和团队合作，希望下学期再办一次。",
        ],
        "vocab": [
            {"term": "club", "pos": "n.", "meaning": "社团；俱乐部。", "note": "复数 clubs。", "example": "Volunteer club."},
            {"term": "shelter", "pos": "n.", "meaning": "收容所；庇护所。", "note": "复数 shelters。", "example": "A local shelter."},
            {"term": "teamwork", "pos": "n.", "meaning": "团队合作。", "note": "复合词。", "example": "Planning and teamwork."},
        ],
        "analysis": [
            {"sentence": "Some goods sold slowly at first, so the team bundled a few items together to attract buyers.", "structure": "因果句：滞销促成捆绑销售。", "translation": "卖得慢则捆绑以吸引买家。", "note": "club=社团。"}
        ],
    },
    "toefl-l290": {
        "title": "TOEFL Listening Retelling: Library Research",
        "tags": ["library", "retelling"],
        "passage_title": "Finding Sources for a Paper",
        "text": "Kevin needed scholarly sources for his history paper, so he went to the library reference desk. The librarian showed him the online catalogue and how to limit results to peer-reviewed journals. He copied citations for several articles, but one source was only available on reserve and could not be checked out. With that book, he took notes in the reading room rather than borrowing it. The librarian also reminded him to record each source carefully so the final citation list would match his notes. Kevin left with enough material, feeling that knowing how to search saved him more time than reading.",
        "ans": "Kevin needed scholarly sources for his history paper and went to the library reference desk. The librarian showed the online catalogue and how to limit results to peer-reviewed journals. He copied citations for several articles, but one source was reserve-only and could not be borrowed, so he took notes in the reading room. The librarian reminded him to record each source carefully so the citation list matched his notes. Kevin left with enough material, feeling search skills saved more time than reading.",
        "translation": [
            "凯文的历史论文需要学术文献，于是去了图书馆咨询台。馆员向他演示在线目录，以及如何把结果限定为同行评审期刊。他抄下几篇文章的出处，但有一部文献仅限馆内阅览、不能外借。对那本书，他在阅览室做了笔记而没有借出。馆员还提醒他认真记录每一处来源，使最终参考文献与笔记一致。凯文带着足够的资料离开，他感到学会检索比单纯阅读更省时间。",
        ],
        "vocab": [
            {"term": "catalogue", "pos": "n.", "meaning": "目录；检索系统。", "note": "美式 catalog。", "example": "Online catalogue."},
            {"term": "source", "pos": "n.", "meaning": "来源；文献。", "note": "复数 sources。", "example": "Scholarly sources."},
            {"term": "citation", "pos": "n.", "meaning": "引用；出处标注。", "note": "动词 cite。", "example": "Copied citations."},
        ],
        "analysis": [
            {"sentence": "The librarian also reminded him to record each source carefully so the final citation list would match his notes.", "structure": "目的复合句：认真记录以保证文献一致。", "translation": "认真记录，使参考文献与笔记一致。", "note": "citation=出处。"}
        ],
    },
    "toefl-l291": {
        "title": "TOEFL Listening Retelling: Exam Schedule",
        "tags": ["health", "retelling"],
        "passage_title": "Balancing Review and Rest",
        "text": "Finals week was approaching, and Lily planned her review schedule rather than cramming each night. She split each subject into short blocks and left a lunchtime nap to restore focus. Her roommate reviewed until late and grew tired, so Lily advised her to sleep enough instead of adding more hours. They attended review sessions together, and Lily wrote down questions she could not answer. She avoided last-minute repetition and went to bed early before each exam. When results came out, her grades were steady, and she concluded that regular rest, not all-nighters, had kept her work efficient.",
        "ans": "As finals approached, Lily planned a review schedule instead of cramming nightly. She split subjects into short blocks and kept a lunchtime nap to restore focus. Her roommate reviewed late and grew tired, so Lily advised enough sleep rather than more hours. They attended review sessions together, and Lily wrote down unanswered questions. She avoided last-minute repetition and slept early before exams. Her grades were steady; she concluded regular rest, not all-nighters, kept her work efficient.",
        "translation": [
            "期末考试临近，莉莉制定了复习计划，而不是每晚突击。她把各科分成短时段落，留出午间小睡恢复专注。室友复习到很晚、越来越疲惫，莉莉劝她睡够，而不是再加时间。两人一起参加复习课，莉莉记下自己答不出的问题。她避免临考重复，每场考试前早睡。成绩出来后保持稳定，她认为让自己高效的是规律休息，而非通宵。",
        ],
        "vocab": [
            {"term": "schedule", "pos": "n.", "meaning": "时间表；安排。", "note": "复数 schedules。", "example": "Review schedule."},
            {"term": "nap", "pos": "n.", "meaning": "小睡；打盹。", "note": "复数 naps。", "example": "A lunchtime nap."},
            {"term": "review", "pos": "n.", "meaning": "复习；回顾。", "note": "也可作动词。", "example": "Review sessions."},
        ],
        "analysis": [
            {"sentence": "She split each subject into short blocks and left a lunchtime nap to restore focus.", "structure": "并列谓语：分段复习与留出小睡。", "translation": "分段复习，留小睡恢复专注。", "note": "schedule=安排。"}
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
        tr = b["translation"] if isinstance(b["translation"], list) else [b["translation"]]
        n_seg = len([x for x in b["text"].split("\n") if x.strip()])
        assert len(tr) == n_seg, f"{fn} 译文段数不符"
        doc = {
            "meta": {
                "id": fid, "level": "toefl", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "retelling", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "Retell the passage in your own words (about 70-90 words).", "score": 0,
                    "explain": "Cover cause, process and result clearly; fluent and coherent.",
                    "type": "retelling", "ans": b["ans"], "options": [],
                }],
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "toefl", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
