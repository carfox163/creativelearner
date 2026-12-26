# -*- coding: utf-8 -*-
"""生成 mhk4 retelling 补量 5 套（l286-l290），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk4-l286": {
        "title": "MHK四级听力复述练习：社会实践调查",
        "tags": ["社会实践", "复述"],
        "passage_title": "街头问卷调查",
        "text": "周末，班级组织了一次关于市民阅读习惯的社会调查。同学们分成三个小组，分别在商业街、社区公园和图书馆附近发放问卷。李明这一组负责商业街，一共收回了四十多份有效问卷。调查中他们发现，不少成年人平时工作繁忙，主要利用通勤和睡前的碎片时间读手机上的文章；也有人坚持每月读一到两本纸质书。活动结束后，大家把数据整理成报告，在班会上做了汇报。李明觉得，这次活动不仅锻炼了沟通能力，也让自己学会了怎样把调查结果清楚地表达出来。",
        "ans": "周末班级组织了关于市民阅读习惯的社会调查，同学分成三组，在商业街、社区公园和图书馆附近发放问卷。李明组负责商业街，收回四十多份有效问卷。调查发现不少成年人工作忙，靠通勤和睡前碎片时间读手机文章，也有人每月读一到两本纸质书。结束后大家整理数据写成报告并在班会汇报，李明认为活动锻炼了沟通能力，也学会清楚表达调查结果。",
        "translation": "On the weekend, the class organized a survey on citizens' reading habits. The class split into three groups handing out questionnaires on the commercial street, in a community park and near the library. Li Ming's group covered the commercial street and collected over forty valid forms. They found many busy adults read articles on their phones during commutes and before bed, while some still read one or two paper books a month. Afterwards they compiled the data into a report and presented it in class. Li Ming felt the activity improved his communication and taught him to present findings clearly.",
        "vocab": [
            {"term": "调查", "pos": "名词", "meaning": "为了解情况收集资料的活动。", "note": "社会调查。", "example": "关于市民阅读习惯的社会调查。"},
            {"term": "问卷", "pos": "名词", "meaning": "调查用的问题表格。", "note": "发放问卷。", "example": "发放问卷。"},
            {"term": "碎片时间", "pos": "名词", "meaning": "零散的空余时间。", "note": "利用碎片时间。", "example": "利用通勤和睡前的碎片时间。"},
        ],
        "analysis": [
            {"sentence": "李明觉得，这次活动不仅锻炼了沟通能力，也让自己学会了怎样把调查结果清楚地表达出来。", "structure": "递进复句：活动带来能力表达两方面收获。", "translation": "The activity built communication and clear presentation skills.", "note": "问卷=questionnaire。"}
        ],
    },
    "mhk4-l287": {
        "title": "MHK四级听力复述练习：校园演讲比赛",
        "tags": ["校园活动", "复述"],
        "passage_title": "参加演讲比赛",
        "text": "学校举办一年一度的英语演讲比赛，张华报名参加了。他先选定了“青年与责任”这个题目，利用课余时间写好讲稿，再反复修改语句和案例。刚开始上台练习时，他语速偏快，紧张时还会忘词。后来他对着镜子练习表情和手势，又请室友帮忙计时、听他朗读。比赛当天，他深吸一口气走上台，虽然开头有些紧张，但越讲越流畅，最终获得了二等奖。赛后张华说，名次并不重要，站在台上完整讲完自己的观点，已经是很大的进步。",
        "ans": "学校举办年度英语演讲比赛，张华报名参加。他选定“青年与责任”题目，课余写稿并反复修改。起初练习语速偏快、紧张忘词，后来对着镜子练表情手势，请室友计时朗读。比赛当天他深吸一口气上台，开头虽紧张，越讲越流畅，最终获二等奖。张华认为名次不重要，能完整讲完自己的观点已是很大进步。",
        "translation": "The school held its annual English speech contest, and Zhang Hua signed up. He chose the topic Youth and Responsibility, drafted the script after class, and revised the wording and examples repeatedly. At first he spoke too fast and froze when nervous, so he practiced expressions and gestures in front of a mirror and asked his roommate to time him and listen. On contest day he took a deep breath and stepped up; though tense at the start, he spoke more smoothly and finished second. He said the ranking mattered less than getting his ideas across on stage.",
        "vocab": [
            {"term": "演讲", "pos": "名词", "meaning": "当众讲话。", "note": "演讲比赛。", "example": "英语演讲比赛。"},
            {"term": "讲稿", "pos": "名词", "meaning": "演讲用的文稿。", "note": "写好讲稿。", "example": "利用课余时间写好讲稿。"},
            {"term": "流畅", "pos": "形容词", "meaning": "顺当不卡顿。", "note": "表达流畅。", "example": "越讲越流畅。"},
        ],
        "analysis": [
            {"sentence": "赛后张华说，名次并不重要，站在台上完整讲完自己的观点，已经是很大的进步。", "structure": "观点句：先否定名次，再肯定成长意义。", "translation": "He said finishing his ideas on stage mattered more than the prize.", "note": "手势=gesture。"}
        ],
    },
    "mhk4-l288": {
        "title": "MHK四级听力复述练习：假期书店打工",
        "tags": ["假期实践", "复述"],
        "passage_title": "假期在书店兼职",
        "text": "暑假里，王芳在学校附近的一家书店找了一份兼职。她的工作主要是整理书架、给新书分类上架，顾客询问时帮忙找书。刚开始她对书架布局不熟悉，找一本书常常要花很久。几天之后，她记住了各个区域的分类，动作快了很多。遇到带孩子来买书的家长，她会推荐适合年龄段的读物。一个月下来，她不仅熟悉了不少图书，也学会了耐心接待顾客。开学前她领到第一笔兼职报酬，决定存下来买一本一直想要的词典。",
        "ans": "暑假王芳在学校附近书店兼职，工作是整理书架、给新书上架、帮顾客找书。起初她不熟悉书架布局，找书很慢；几天后记住分类，动作快了很多，还会给带孩子的家长推荐适龄读物。一个月下来她熟悉了不少图书，也学会耐心接待顾客。开学前她领到第一笔兼职报酬，打算存下来买一本想要的词典。",
        "translation": "During summer vacation, Wang Fang took a part-time job at a bookstore near school. She organized shelves, sorted new books, and helped customers find titles. At first she did not know the layout and took a long time to locate books; after a few days she memorized the sections and worked faster, recommending age-appropriate books to parents with children. Over the month she learned about many books and how to serve customers patiently. Before term started she received her first paycheck and decided to save it for a dictionary she had wanted.",
        "vocab": [
            {"term": "兼职", "pos": "名词", "meaning": "业余时间从事的工作。", "note": "兼职工作。", "example": "找了一份兼职。"},
            {"term": "上架", "pos": "动词", "meaning": "把商品摆上货架。", "note": "新书上架。", "example": "给新书分类上架。"},
            {"term": "报酬", "pos": "名词", "meaning": "工作所得的酬劳。", "note": "兼职报酬。", "example": "领到第一笔兼职报酬。"},
        ],
        "analysis": [
            {"sentence": "几天之后，她记住了各个区域的分类，动作快了很多。", "structure": "承接复句：记住分类带来动作加快的结果。", "translation": "After memorizing sections, she worked much faster.", "note": "报酬=pay。"}
        ],
    },
    "mhk4-l289": {
        "title": "MHK四级听力复述练习：同学互助补习",
        "tags": ["同学互助", "复述"],
        "passage_title": "帮同学补数学",
        "text": "期中考试后，陈静发现同桌小林的数学成绩不太理想，几道应用题总是弄不明白。她主动提出每天放学后留出半小时，陪小林把错题一道一道讲清楚。一开始小林跟不上，有些公式记不住，陈静就从最基础的概念讲起，再配合例题练习。两人常常一起讨论解题思路，遇到争议就翻课本核对。经过半个多月的补习，小林的成绩有了明显提高，做题也更有信心。小林很感谢陈静，陈静却说，帮别人讲题的过程，自己对知识点也理解得更牢固了。",
        "ans": "期中考试后，陈静见同桌小林数学不理想，应用题弄不懂，主动提出每天放学后花半小时陪他讲错题。起初小林跟不上、记不住公式，陈静从基础概念讲起再配例题练习，两人讨论思路、翻课本核对。半个多月后小林成绩明显提高、更有信心。小林感谢陈静，她却说讲题的过程也让自己把知识点理解得更牢固。",
        "translation": "After the midterm, Chen Jing saw her deskmate Xiao Lin struggled in math, especially word problems. She offered to spend half an hour after school each day going through his mistakes with him. At first he could not keep up and forgot formulas, so she started from basic concepts and worked through examples. They discussed approaches and checked the textbook when unsure. After over two weeks, Xiao Lin's grades improved noticeably and he grew more confident. He thanked her, but she said explaining the problems had deepened her own grasp of the material.",
        "vocab": [
            {"term": "错题", "pos": "名词", "meaning": "做错的题目。", "note": "整理错题。", "example": "陪小林把错题一道一道讲清楚。"},
            {"term": "公式", "pos": "名词", "meaning": "数学等的运算式子。", "note": "记住公式。", "example": "有些公式记不住。"},
            {"term": "概念", "pos": "名词", "meaning": "基本的定义认识。", "note": "基础概念。", "example": "从最基础的概念讲起。"},
        ],
        "analysis": [
            {"sentence": "陈静却说，帮别人讲题的过程，自己对知识点也理解得更牢固了。", "structure": "转折复句：感谢之外，讲题反哺自身理解。", "translation": "Teaching others deepened her own understanding.", "note": "应用题=word problem。"}
        ],
    },
    "mhk4-l290": {
        "title": "MHK四级听力复述练习：敬老院志愿服务",
        "tags": ["志愿服务", "复述"],
        "passage_title": "周末看望老人",
        "text": "这个周末，班级志愿者小队来到街道敬老院看望那里的老人。大家分成两组，一组打扫院子和房间，另一组陪老人聊天、读报纸。赵磊陪一位耳背的奶奶坐在窗边，听她讲年轻时在工厂工作的经历。奶奶说得慢，赵磊就耐心地听，偶尔点头回应。临走前，大家给老人表演了小节目，屋里笑声不断。有位爷爷说，最盼的就是有人来说说话。这次活动让赵磊明白，陪伴对老人来说比物质帮助更重要。他和小队约定，以后每个月都来一次。",
        "ans": "周末班级志愿者小队到街道敬老院看望老人。大家分两组，一组打扫院子房间，另一组陪老人聊天读报。赵磊陪一位耳背奶奶坐在窗边，听她讲年轻时在工厂的经历，奶奶说得慢，他耐心听、偶尔点头回应。临走前大家表演小节目，屋里笑声不断，一位爷爷说最盼有人来说说话。赵磊明白陪伴比物质帮助更重要，和小队约定每月来一次。",
        "translation": "This weekend the class volunteer team visited the neighborhood nursing home. They split into two groups: one cleaned the yard and rooms, the other chatted and read newspapers with seniors. Zhao Lei sat by the window with a hard-of-hearing grandmother, listening to her stories of working in a factory when young. She spoke slowly, so he listened patiently and nodded now and then. Before leaving, they performed small acts to warm laughter. A grandfather said what he missed most was someone to talk to. Zhao Lei realized company mattered more than material help, and the team agreed to come back monthly.",
        "vocab": [
            {"term": "志愿者", "pos": "名词", "meaning": "自愿参加公益服务的人。", "note": "志愿者小队。", "example": "班级志愿者小队。"},
            {"term": "耳背", "pos": "形容词", "meaning": "听力差。", "note": "老人耳背。", "example": "陪一位耳背的奶奶。"},
            {"term": "陪伴", "pos": "动词", "meaning": "随同作伴。", "note": "陪伴老人。", "example": "陪伴对老人来说比物质帮助更重要。"},
        ],
        "analysis": [
            {"sentence": "这次活动让赵磊明白，陪伴对老人来说比物质帮助更重要。", "structure": "比较复句：陪伴与物质帮助比较，突出陪伴。", "translation": "Company matters more than material help to seniors.", "note": "敬老院=nursing home。"}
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
        doc = {
            "meta": {
                "id": fid, "level": "mhk4", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "retelling", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "请用自己的话复述这段故事（约60-80字）。", "score": 0,
                    "explain": "起因、经过、结果信息点齐全，语句通顺即可。",
                    "type": "retelling", "ans": b["ans"], "options": [],
                }],
                "translation": [b["translation"]],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "mhk4", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
