# -*- coding: utf-8 -*-
"""生成 toefl dictation 补量 5 套（l282-l286），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "toefl-l282": {
        "title": "TOEFL Listening Dictation: Choosing a Major",
        "tags": ["study", "dictation"],
        "passage_title": "Picking a Major Wisely",
        "text": "Choosing a major is one of the first big decisions a college student makes. It helps to weigh personal interest, career outlook and the required course load rather than following what friends choose. Students who enjoy a subject often stay motivated through difficult assignments, while a popular field may leave someone bored if it does not fit their strengths. Most universities allow a year of general courses before declaring, so newcomers can explore without committing too early. A major does not lock a graduate into one career either; many employers value broad skills such as writing, analysis and problem-solving as much as the field itself.",
        "translation": [
            "选择专业是大学生做出的第一批重大决定之一。应权衡个人兴趣、职业前景和课程负担，而不是跟随朋友的选择。喜欢某一学科的学生，往往能在困难的作业中保持动力；而热门领域若与自身长处不符，也可能让人感到乏味。多数大学允许先用一年修通识课再定专业，新生可以探索而不必过早承诺。专业也不会把毕业生锁死在某一行；许多雇主看重写作、分析和解决问题等通用技能，其程度不亚于具体专业。",
        ],
        "vocab": [
            {"term": "major", "pos": "n.", "meaning": "专业；主修。", "note": "也可作动词。", "example": "Choosing a major."},
            {"term": "motivated", "pos": "adj.", "meaning": "有动力的；积极的。", "note": "名词 motivation。", "example": "Stay motivated."},
            {"term": "career", "pos": "n.", "meaning": "职业；事业。", "note": "复数 careers。", "example": "Career outlook."},
        ],
        "analysis": [
            {"sentence": "Students who enjoy a subject often stay motivated through difficult assignments, while a popular field may leave someone bored if it does not fit their strengths.", "structure": "定语从句 + while 对照：兴趣与热门领域对比。", "translation": "有兴趣则有动力，热门不合长处则乏味。", "note": "major=专业。"}
        ],
    },
    "toefl-l283": {
        "title": "TOEFL Listening Dictation: Classroom Participation",
        "tags": ["education", "dictation"],
        "passage_title": "Speaking Up in Seminars",
        "text": "Many college seminars depend on active participation rather than lectures alone. Students are expected to read before class, bring questions, and respond to the ideas of their classmates. Speaking up is not only about grade; it helps everyone test an argument and hear viewpoints that differ from their own. Quiet students may prepare short notes ahead of time so they can join the discussion with confidence. Professors often reward clear reasoning more than a long speech, and they value respectful disagreement over silence. Over a semester, regular participation builds both understanding and confidence.",
        "translation": [
            "许多大学研讨课依赖主动参与，而不只是听讲。学生应课前阅读、提出问题，并回应同学的观点。发言不仅关系到分数，它让大家检验论证、听到不同的看法。腼腆的学生可以提前准备简短笔记，以便自信地加入讨论。教授通常更看重清晰的推理，而非长篇大论，也尊重有分寸的不同意见，胜过沉默。一个学期下来，经常参与既能加深理解，也能增强自信。",
        ],
        "vocab": [
            {"term": "participation", "pos": "n.", "meaning": "参与；参加。", "note": "动词 participate。", "example": "Active participation."},
            {"term": "viewpoint", "pos": "n.", "meaning": "观点；看法。", "note": "复合词。", "example": "Hear different viewpoints."},
            {"term": "reasoning", "pos": "n.", "meaning": "推理；论证。", "note": "动词 reason。", "example": "Clear reasoning."},
        ],
        "analysis": [
            {"sentence": "Professors often reward clear reasoning more than a long speech, and they value respectful disagreement over silence.", "structure": "比较并列：重推理轻篇幅，重异议轻沉默。", "translation": "重推理与有分寸异议，轻长篇与沉默。", "note": "participation=参与。"}
        ],
    },
    "toefl-l284": {
        "title": "TOEFL Listening Dictation: Campus Recycling",
        "tags": ["environment", "dictation"],
        "passage_title": "Reducing Waste on Campus",
        "text": "A modern campus produces a large amount of paper, plastic and food waste each semester. Recycling bins in halls and dining halls help separate paper, bottles and cans, but students must rinse containers and keep food out of the paper bin. Reusable water bottles and lunch boxes cut single-use plastic, while used textbooks can be resold or passed to lower-year students. Cafeterias also adjust food portions to reduce leftovers. These habits add up: small choices by thousands of students lower the university's waste and teach habits that continue after graduation.",
        "translation": [
            "一座现代校园每学期产生大量纸张、塑料和餐厨垃圾。宿舍楼和食堂的回收箱有助于分类纸张、瓶罐，但学生应冲洗容器，并把食物留在废纸箱之外。可重复使用的水杯和饭盒减少一次性塑料，旧教材可转卖或传给低年级学生。食堂也调整饭菜分量以减少剩饭。这些习惯累积起来：数千名学生的小选择降低了校园垃圾，并养成毕业后仍延续的习惯。",
        ],
        "vocab": [
            {"term": "recycling", "pos": "n.", "meaning": "回收利用。", "note": "动词 recycle。", "example": "Recycling bins."},
            {"term": "container", "pos": "n.", "meaning": "容器。", "note": "复数 containers。", "example": "Rinse containers."},
            {"term": "portion", "pos": "n.", "meaning": "分量；一份。", "note": "复数 portions。", "example": "Adjust food portions."},
        ],
        "analysis": [
            {"sentence": "These habits add up: small choices by thousands of students lower the university's waste and teach habits that continue after graduation.", "structure": "冒号解释 + 定语从句：小选择累积成校园减废。", "translation": "小选择累积减废，习惯延续毕业之后。", "note": "recycling=回收。"}
        ],
    },
    "toefl-l285": {
        "title": "TOEFL Listening Dictation: Online Learning",
        "tags": ["technology", "dictation"],
        "passage_title": "Studying Online",
        "text": "Online courses make learning possible from home, yet they demand stronger self-discipline than a physical classroom. Students can replay recorded lectures, review slides at their own pace, and join discussions by message board. Without a set room and schedule, however, it is easy to delay reading or miss deadlines. Successful online learners keep a fixed study time, check the course page daily, and ask questions early instead of waiting for the exam. They also stay in touch with classmates, so the course does not feel isolated. Balanced use of digital tools, rather than their absence, is what keeps the course on track.",
        "translation": [
            "在线课程让在家学习成为可能，但它比实体课堂要求更强的自律。学生可以重听录播、按自身节奏回看幻灯片，通过留言板参与讨论。然而缺少固定教室和作息，很容易拖延阅读或错过截止日期。成功的在线学习者保持固定学习时间、每天查看课程页面，并尽早提问，而不是等到考试。他们也与同学保持联系，避免课程显得孤立。保持课程不落轨道的，是对数字工具的合理使用，而非完全不用。",
        ],
        "vocab": [
            {"term": "self-discipline", "pos": "n.", "meaning": "自律。", "note": "复合词。", "example": "Stronger self-discipline."},
            {"term": "schedule", "pos": "n.", "meaning": "时间表；作息。", "note": "复数 schedules。", "example": "A set room and schedule."},
            {"term": "deadline", "pos": "n.", "meaning": "截止日期。", "note": "复合词。", "example": "Miss deadlines."},
        ],
        "analysis": [
            {"sentence": "Balanced use of digital tools, rather than their absence, is what keeps the course on track.", "structure": "表语从句 + 插入对照：合理使用而非弃用。", "translation": "合理使用工具，课程方能不掉队。", "note": "schedule=时间表。"}
        ],
    },
    "toefl-l286": {
        "title": "TOEFL Listening Dictation: Sleep and Study",
        "tags": ["health", "dictation"],
        "passage_title": "Rest Helps Memory",
        "text": "Many students sacrifice sleep to finish papers or review for exams, yet tiredness often weakens memory more than an extra hour of studying helps. During sleep, the brain organizes what it learned and stores new facts in long-term memory. A full night's rest also improves attention the next day, making review more efficient than cramming late into the night. Short naps after lunch can restore focus, while repeated all-nighters lower both grades and mood. Rather than treating rest as wasted time, students who plan study hours protect enough sleep and return to work sharper.",
        "translation": [
            "许多学生牺牲睡眠来写论文或备考，但疲惫往往比多学一小时更损害记忆。睡眠中，大脑整理所学内容，把新事实存入长期记忆。充足一夜的休息还能改善次日注意力，使复习比熬夜突击更高效。午后短盹可恢复专注，而反复通宵则拉低成绩和情绪。把休息当作浪费时间并不可取；安排好学习时段的学生保证充足睡眠，回来时思路更清晰。",
        ],
        "vocab": [
            {"term": "sacrifice", "pos": "v.", "meaning": "牺牲；舍弃。", "note": "名词 sacrifice。", "example": "Sacrifice sleep."},
            {"term": "memory", "pos": "n.", "meaning": "记忆；记忆力。", "note": "复数 memories。", "example": "Weakens memory."},
            {"term": "nap", "pos": "n.", "meaning": "小睡；打盹。", "note": "复数 naps。", "example": "Short naps."},
        ],
        "analysis": [
            {"sentence": "Rather than treating rest as wasted time, students who plan study hours protect enough sleep and return to work sharper.", "structure": "状语前置 + 定语从句：不把休息当浪费。", "translation": "规划学时者保睡眠，回来更清醒。", "note": "memory=记忆。"}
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
                "id": fid, "level": "toefl", "lang": "en",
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
            "file": fn, "level": "toefl", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
