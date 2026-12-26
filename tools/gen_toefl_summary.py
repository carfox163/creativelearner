# -*- coding: utf-8 -*-
"""生成 toefl summary 概括题补量 5 套（l297-l301），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "toefl-l297": {
        "title": "TOEFL Listening Summary: Seminar Participation",
        "tags": ["education", "summary"],
        "passage_title": "Taking Part in Discussion",
        "text": "College seminars rely on active participation rather than lectures alone. Students read before class, bring questions, and respond to classmates' ideas. Speaking up helps test an argument and hear viewpoints that differ from one's own. Quiet learners may prepare short notes ahead so they can join with confidence. Professors reward clear reasoning more than a long speech, and respect thoughtful disagreement over silence. Over a semester, regular participation builds both understanding and confidence, turning a passive listener into someone who contributes.",
        "translation": [
            "大学研讨课依赖主动参与，而非只靠听讲。学生课前阅读、提出问题，并回应同学的观点。发言有助于检验论证、听到不同看法。腼腆的学习者可以提前准备简短笔记，以便自信地加入讨论。教授看重清晰的推理，胜过长篇大论，也尊重有分寸的异议，胜过沉默。一个学期下来，经常参与既加深理解，也增强自信，使被动听众变为能贡献观点的人。",
        ],
        "ans": "Seminars rely on active participation, not lectures alone. Students read beforehand, bring questions and respond to classmates, testing arguments and hearing differing viewpoints. Quiet learners prepare notes to join confidently. Professors value clear reasoning over a long speech and thoughtful disagreement over silence. Regular participation over a semester builds understanding and confidence, turning a passive listener into a contributor.",
        "q": "Summarize how to take part in seminar discussion in 50-70 words.",
        "explain": "Cover preparation, purpose of speaking up, quiet-student strategy, professor values and long-term effect.",
        "vocab": [
            {"term": "participation", "pos": "n.", "meaning": "参与；参加。", "note": "动词 participate。", "example": "Active participation."},
            {"term": "viewpoint", "pos": "n.", "meaning": "观点；看法。", "note": "复合词。", "example": "Differing viewpoints."},
            {"term": "reasoning", "pos": "n.", "meaning": "推理；论证。", "note": "动词 reason。", "example": "Clear reasoning."},
        ],
        "analysis": [
            {"sentence": "Over a semester, regular participation builds both understanding and confidence, turning a passive listener into someone who contributes.", "structure": "伴随状语：参与带来理解与自信。", "translation": "参与加深理解、增强自信。", "note": "participation=参与。"}
        ],
    },
    "toefl-l298": {
        "title": "TOEFL Listening Summary: Choosing a Major",
        "tags": ["study", "summary"],
        "passage_title": "Weighing Interest and Outlook",
        "text": "Picking a major is an early college decision. Students should weigh personal interest, career outlook and course load rather than follow friends. Enjoying a subject keeps learners motivated through hard assignments, while a popular field may bore someone whose strengths lie elsewhere. Most universities allow a year of general courses before declaring, so newcomers can explore early. A major does not lock a graduate into one career; many employers value broad skills such as writing, analysis and problem-solving as much as the field itself.",
        "translation": [
            "选择专业是大学早期的一项决定。学生应权衡个人兴趣、职业前景和课程负担，而不是跟随朋友。喜欢某一学科能让人在困难作业中保持动力，而热门领域若不合长处，也可能让人厌倦。多数大学允许先用一年修通识课再定专业，新生可尽早探索。专业不会把毕业生锁死在某一行；许多雇主看重写作、分析和解决问题等通用技能，其程度不亚于具体专业。",
        ],
        "ans": "Picking a major is an early college choice. Students weigh interest, career outlook and course load instead of following friends. Enjoying a subject keeps them motivated through hard assignments, while a popular field may bore those whose strengths differ. Most universities allow a year of general courses before declaring, so newcomers can explore. A major does not lock a graduate into one career; employers value broad skills like writing and analysis as much as the field.",
        "q": "Summarize how to choose a major wisely in 50-70 words.",
        "explain": "Cover factors to weigh, interest vs popularity, exploration period and career flexibility.",
        "vocab": [
            {"term": "major", "pos": "n.", "meaning": "专业；主修。", "note": "也可作动词。", "example": "Picking a major."},
            {"term": "strength", "pos": "n.", "meaning": "长处；优势。", "note": "复数 strengths。", "example": "Whose strengths lie elsewhere."},
            {"term": "analysis", "pos": "n.", "meaning": "分析；分析能力。", "note": "动词 analyze。", "example": "Writing, analysis and problem-solving."},
        ],
        "analysis": [
            {"sentence": "A major does not lock a graduate into one career; many employers value broad skills such as writing, analysis and problem-solving as much as the field itself.", "structure": "并列：专业不锁职业，通用技能受重视。", "translation": "专业不锁职业，通用技能同样受重视。", "note": "major=专业。"}
        ],
    },
    "toefl-l299": {
        "title": "TOEFL Listening Summary: Campus Recycling",
        "tags": ["environment", "summary"],
        "passage_title": "Cutting Waste on Campus",
        "text": "A modern campus produces large amounts of paper, plastic and food waste each semester. Recycling bins in halls and dining halls help separate paper, bottles and cans, but students must rinse containers and keep food out of the paper bin. Reusable bottles and lunch boxes cut single-use plastic, while old textbooks can be resold or passed to lower-year students. Cafeterias adjust portions to reduce leftovers. Small choices by thousands of students add up, lowering the university's waste and teaching habits that continue after graduation.",
        "translation": [
            "一座现代校园每学期产生大量纸张、塑料和餐厨垃圾。宿舍楼和食堂的回收箱有助于分类纸张、瓶罐，但学生应冲洗容器，并把食物留在废纸箱之外。可重复使用的水杯和饭盒减少一次性塑料，旧教材可转卖或传给低年级学生。食堂调整分量以减少剩饭。数千名学生的小选择累积起来，降低校园垃圾，并养成毕业后延续的习惯。",
        ],
        "ans": "Campuses produce large amounts of paper, plastic and food waste each semester. Recycling bins help separate paper, bottles and cans, but students rinse containers and keep food out of paper bins. Reusable bottles and lunch boxes cut single-use plastic; old textbooks are resold or passed down. Cafeterias adjust portions to cut leftovers. Small choices by thousands of students add up, lowering waste and building habits that last after graduation.",
        "q": "Summarize how a campus can reduce its waste in 50-70 words.",
        "explain": "Cover waste types, recycling rules, reusable items, textbook reuse, food portions and cumulative effect.",
        "vocab": [
            {"term": "recycling", "pos": "n.", "meaning": "回收利用。", "note": "动词 recycle。", "example": "Recycling bins."},
            {"term": "container", "pos": "n.", "meaning": "容器。", "note": "复数 containers。", "example": "Rinse containers."},
            {"term": "portion", "pos": "n.", "meaning": "分量；一份。", "note": "复数 portions。", "example": "Adjust portions."},
        ],
        "analysis": [
            {"sentence": "Small choices by thousands of students add up, lowering the university's waste and teaching habits that continue after graduation.", "structure": "伴随状语：小选择累积减废。", "translation": "小选择累积减废，习惯延续毕业后。", "note": "recycling=回收。"}
        ],
    },
    "toefl-l300": {
        "title": "TOEFL Listening Summary: Online Learning",
        "tags": ["technology", "summary"],
        "passage_title": "Staying on Track Online",
        "text": "Online courses allow study from home, but demand stronger self-discipline than a physical classroom. Learners can replay recorded lectures, review slides at their own pace, and join discussions by message board. Without a fixed room and schedule, however, it is easy to delay reading or miss deadlines. Successful online learners keep a fixed study time, check the course page daily, and ask questions early rather than waiting for the exam. They stay in touch with classmates so the course does not feel isolated. Balanced use of digital tools, not their absence, keeps the course on track.",
        "translation": [
            "在线课程允许在家学习，但比实体课堂要求更强的自律。学习者可重听录播、按节奏回看幻灯片，通过留言板参与讨论。然而缺少固定教室和作息，很容易拖延阅读或错过截止日期。成功的在线学习者保持固定学习时间、每天查看课程页面，尽早提问而非等到考试。他们与同学保持联系，避免课程显得孤立。保持课程不落轨道的，是对数字工具的合理使用，而非完全不用。",
        ],
        "ans": "Online courses allow home study but demand stronger self-discipline than a classroom. Learners replay lectures, review slides at their pace and join board discussions. Without a fixed room and schedule, reading may be delayed or deadlines missed. Successful learners keep a fixed study time, check the page daily, ask early and stay in touch with classmates. Balanced use of digital tools, not avoiding them, keeps the course on track.",
        "q": "Summarize how to succeed in an online course in 50-70 words.",
        "explain": "Demand: self-discipline; advantages, risks, habits for success and balanced digital use.",
        "vocab": [
            {"term": "self-discipline", "pos": "n.", "meaning": "自律。", "note": "复合词。", "example": "Stronger self-discipline."},
            {"term": "schedule", "pos": "n.", "meaning": "时间表；作息。", "note": "复数 schedules。", "example": "A fixed schedule."},
            {"term": "deadline", "pos": "n.", "meaning": "截止日期。", "note": "复合词。", "example": "Miss deadlines."},
        ],
        "analysis": [
            {"sentence": "Balanced use of digital tools, rather than their absence, is what keeps the course on track.", "structure": "表语从句 + 插入对照：合理使用而非弃用。", "translation": "合理使用工具，课程方不落轨道。", "note": "schedule=作息。"}
        ],
    },
    "toefl-l301": {
        "title": "TOEFL Listening Summary: Sleep and Memory",
        "tags": ["health", "summary"],
        "passage_title": "Why Rest Aids Review",
        "text": "Students often sacrifice sleep to finish papers or review for exams, yet tiredness weakens memory more than an extra study hour helps. During sleep, the brain organizes what it learned and stores new facts in long-term memory. A full night's rest improves attention the next day, making review more efficient than cramming late. Short naps after lunch restore focus, while repeated all-nighters lower both grades and mood. Rather than treating rest as wasted time, students who plan study hours protect enough sleep and return to work sharper.",
        "translation": [
            "学生常牺牲睡眠来写论文或备考，但疲惫损害记忆的程度超过多学一小时的帮助。睡眠中，大脑整理所学，把新事实存入长期记忆。充足一夜休息改善次日注意力，使复习比熬夜突击更高效。午后短盹恢复专注，反复通宵则拉低成绩和情绪。不把休息当浪费时间的学生，规划好学时并保证睡眠，回来时思路更清晰。",
        ],
        "ans": "Students sacrifice sleep for papers or exams, but tiredness weakens memory more than an extra study hour helps. During sleep the brain organizes learning and stores facts in long-term memory. A full night's rest improves next-day attention, making review more efficient than late cramming. Lunchtime naps restore focus, while all-nighters lower grades and mood. Planning study hours and protecting sleep lets students return to work sharper.",
        "q": "Summarize why sleep helps exam review in 50-70 words.",
        "explain": "Cover sleep loss cost, memory storage, attention/efficiency, naps vs all-nighters and planning.",
        "vocab": [
            {"term": "memory", "pos": "n.", "meaning": "记忆；记忆力。", "note": "复数 memories。", "example": "Weakens memory."},
            {"term": "nap", "pos": "n.", "meaning": "小睡；打盹。", "note": "复数 naps。", "example": "Short naps."},
            {"term": "review", "pos": "n.", "meaning": "复习；回顾。", "note": "也可作动词。", "example": "Review for exams."},
        ],
        "analysis": [
            {"sentence": "During sleep, the brain organizes what it learned and stores new facts in long-term memory.", "structure": "时间状语 + 并列谓语：睡眠中整理储存。", "translation": "睡眠中大脑整理并储存长期记忆。", "note": "memory=记忆。"}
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
                "type": "summary", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": b["q"], "score": 0,
                    "explain": b["explain"],
                    "type": "summary", "ans": b["ans"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "toefl", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
