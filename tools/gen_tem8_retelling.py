# -*- coding: utf-8 -*-
"""生成 tem8 retelling 补量 5 套（l287-l291），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem8-l287": {
        "title": "TEM8 Listening Retelling: Dialect Fieldwork",
        "tags": ["language", "retelling"],
        "passage_title": "Preserving a Village Dialect",
        "text": "A research team spent two weeks in a remote village to preserve a disappearing dialect. They interviewed elders who still used the traditional speech, recording stories, proverbs and household terms that had no standard written form. At first several villagers were reluctant to speak on tape, so researchers spent afternoons helping with daily chores before asking questions. The recordings were later transcribed and compared with notes taken in the same region thirty years ago. The team found that young people had largely switched to the standard language, while a few distinctive words survived only in the elders' speech. The archive they built now serves as a record of a speech form that may soon vanish.",
        "ans": "A research team spent two weeks in a remote village preserving a disappearing dialect. They interviewed elders using traditional speech, recording stories, proverbs and household terms without a written standard. Villagers were shy at first, so researchers helped with chores before asking questions. Recordings were transcribed and compared with notes from thirty years earlier; young people had switched to standard speech, while distinctive words survived only with elders. The archive now records a speech form that may soon vanish.",
        "translation": [
            "一个研究团队在偏远村庄待了两周，为保存一种正在消失的方言。他们采访仍使用传统口音的老人，录下故事、谚语和没有标准书面形式的家常用词。起初几位村民不愿对着录音说话，研究者便先帮忙做日常琐事，再提出问题。录音随后被转写，并与三十年前同一地区的笔记对照。团队发现年轻人基本改用标准语，少数独特的词只保留在老人的言语中。他们建立的档案如今成为记录一种可能很快消亡的言语形式的资料。",
        ],
        "vocab": [
            {"term": "archive", "pos": "n.", "meaning": "档案；档案库。", "note": "动词 archive。", "example": "The archive they built."},
            {"term": "proverb", "pos": "n.", "meaning": "谚语；格言。", "note": "复数 proverbs。", "example": "Stories and proverbs."},
            {"term": "vanish", "pos": "v.", "meaning": "消失；消亡。", "note": "名词 disappearance。", "example": "A speech form that may soon vanish."},
        ],
        "analysis": [
            {"sentence": "The team found that young people had largely switched to the standard language, while a few distinctive words survived only in the elders' speech.", "structure": "宾语从句 + while 对照：年轻人与老人用语对比。", "translation": "年轻人改标准语，独特词仅存于老人言语。", "note": "archive=档案。"}
        ],
    },
    "tem8-l288": {
        "title": "TEM8 Listening Retelling: Intercultural Symposium",
        "tags": ["culture", "retelling"],
        "passage_title": "A Conference on Cross-border Communication",
        "text": "Last month the department hosted a symposium on intercultural communication in an age of global media. Scholars from four countries presented studies of how stereotypes and shared assumptions shape online debate. Participants exchanged examples from chat platforms, news comments and documentary films, and discussed why a message praised in one setting may offend elsewhere. One speaker argued that understanding another culture requires more than a phrasebook; it means noticing the values behind gestures, humour and silence. The discussion ended with a proposal to keep an online reading group comparing media texts across languages. Several attendees said the event had changed their view of what fluency really means.",
        "ans": "The department hosted a symposium on intercultural communication in global media. Scholars from four countries presented studies on how stereotypes and assumptions shape online debate, exchanging examples from chat platforms, comments and films, and discussing why a message may praise in one place and offend elsewhere. One speaker said understanding a culture needs more than a phrasebook; it means noticing values behind gestures, humour and silence. They proposed an online reading group comparing cross-language media; attendees said the event changed their view of fluency.",
        "translation": [
            "上月，系里主办了一场关于全球媒体时代跨文化交流的研讨会。来自四个国家的学者展示了研究，探讨刻板印象和共同预设如何塑造网络争论。与会者交流了聊天平台、新闻评论和纪录片中的例子，并讨论为何一条信息在一处受称赞、在别处却可能冒犯他人。一位发言者认为，理解另一文化需要的不止一本常用语手册，而是留意姿态、幽默和沉默背后的价值观。讨论结束时，大家提议组建在线读书小组，跨语言比较媒体文本。几位与会者表示，活动改变了他们对何为流利的看法。",
        ],
        "vocab": [
            {"term": "symposium", "pos": "n.", "meaning": "研讨会；专题讨论会。", "note": "复数 symposia。", "example": "Hosted a symposium."},
            {"term": "stereotype", "pos": "n.", "meaning": "刻板印象；成见。", "note": "复数 stereotypes。", "example": "How stereotypes shape debate."},
            {"term": "fluency", "pos": "n.", "meaning": "流利；熟练。", "note": "形容词 fluent。", "example": "What fluency really means."},
        ],
        "analysis": [
            {"sentence": "One speaker argued that understanding another culture requires more than a phrasebook; it means noticing the values behind gestures, humour and silence.", "structure": "宾语从句 + 分号并列：理解文化不止手册，而在留意价值。", "translation": "理解文化不止手册，在留意姿态幽默沉默背后的价值。", "note": "stereotype=刻板印象。"}
        ],
    },
    "tem8-l289": {
        "title": "TEM8 Listening Retelling: Research Critique",
        "tags": ["study", "retelling"],
        "passage_title": "Reviewing a Study on Reading Habits",
        "text": "The seminar centered on a recent thesis about changes in students' reading habits. The author collected questionnaires from three universities and argued that short online posts had reduced the depth of sustained reading. In class, students examined the evidence step by step. Some praised the clear outline and the interview data, while others questioned the sample, which drew mostly from urban undergraduates and could not represent all learners. A critique also noted that the author had mixed correlation with cause: heavy online use and shallow reading appeared together, yet either might follow from a busy timetable. The revised review concluded the thesis raised a useful question but needed broader data before its claim could stand.",
        "ans": "The seminar examined a recent thesis on changes in students' reading habits. The author collected questionnaires from three universities, arguing short online posts had reduced sustained reading. Students reviewed the evidence: some praised the clear outline and interview data, while others questioned an urban undergraduate sample that could not represent all learners. A critique noted correlation was confused with cause, since online use and shallow reading appeared together but both may follow from a busy timetable. The review concluded the thesis raised a useful question but needed broader data to support its claim.",
        "translation": [
            "研讨课围绕一篇关于学生阅读习惯变化的近期论文展开。作者从三所大学收集问卷，认为网络短帖降低了持续阅读的深度。课堂上学生逐步核查证据。有人肯定其清晰提纲和访谈数据，也有人质疑样本多取自城市本科生，无法代表所有学习者。另一条批评指出作者混淆了相关与因果：频繁上网与浅阅读同时出现，但两者都可能源于日程繁忙。修改后的评述认为，论文提出了有用的问题，但要支撑其论断，还需更广泛的数据。",
        ],
        "vocab": [
            {"term": "thesis", "pos": "n.", "meaning": "论文；论题。", "note": "复数 theses。", "example": "A recent thesis."},
            {"term": "correlation", "pos": "n.", "meaning": "相关；关联。", "note": "动词 correlate。", "example": "Mixed correlation with cause."},
            {"term": "critique", "pos": "n.", "meaning": "批评；评述。", "note": "也可作动词。", "example": "A critique also noted."},
        ],
        "analysis": [
            {"sentence": "A critique also noted that the author had mixed correlation with cause: heavy online use and shallow reading appeared together, yet either might follow from a busy timetable.", "structure": "宾语从句 + 冒号解释：相关被混为因果，附转折。", "translation": "相关被混为因果，二者或皆源于忙碌。", "note": "thesis=论文。"}
        ],
    },
    "tem8-l290": {
        "title": "TEM8 Listening Retelling: Green Space Survey",
        "tags": ["environment", "retelling"],
        "passage_title": "Studying Urban Green Belts",
        "text": "A geography class carried out a survey of green space in the older districts of the city. Students mapped every park and small garden, counted mature trees, and recorded how residents used each place. The survey found that crowded blocks had little open space, while newly built areas kept wider lawns. Many residents interviewed said they valued quiet places to walk and rest, yet older parks were often overshadowed by new roads. The team recommended protecting remaining trees, adding pocket gardens along busy streets, and keeping records of green cover over time. Their report was later shared with the city planning office as evidence for future redevelopment.",
        "ans": "A geography class surveyed green space in the city's older districts. They mapped parks and gardens, counted mature trees and recorded how residents used each place. Crowded blocks had little open space, while new areas kept wider lawns; interviewed residents valued quiet places to walk and rest, but old parks were overshadowed by new roads. The team recommended protecting remaining trees, adding pocket gardens along busy streets and keeping records of green cover. Their report went to the planning office as evidence for future redevelopment.",
        "translation": [
            "一门地理课对城市老城区的绿地做了调查。学生绘制每一处公园和小花园的位置，统计成年树木，并记录居民如何使用这些场所。调查发现，拥挤的街区几乎没有空地，而新建区域保留了更宽的草坪。许多受访居民说，他们看重安静的散步和休息之处，但老公园常被新建道路挤占遮压。团队建议保护残存树木、在繁忙街道旁增建袖珍花园，并长期记录绿化覆盖情况。报告随后送交城市规划部门，作为未来再开发的依据。",
        ],
        "vocab": [
            {"term": "survey", "pos": "n.", "meaning": "调查；勘查。", "note": "也可作动词。", "example": "Carried out a survey."},
            {"term": "resident", "pos": "n.", "meaning": "居民。", "note": "动词 reside。", "example": "How residents used each place."},
            {"term": "redevelopment", "pos": "n.", "meaning": "再开发；重建。", "note": "动词 redevelop。", "example": "Future redevelopment."},
        ],
        "analysis": [
            {"sentence": "Many residents interviewed said they valued quiet places to walk and rest, yet older parks were often overshadowed by new roads.", "structure": "宾语从句 + 转折并列：居民需求与公园受挤占对照。", "translation": "居民看重静处，老公园却被道路挤占。", "note": "survey=调查。"}
        ],
    },
    "tem8-l291": {
        "title": "TEM8 Listening Retelling: Reading in the Digital Age",
        "tags": ["technology", "retelling"],
        "passage_title": "A Lecture on Sustained Attention",
        "text": "The lecture discussed how persistent notifications shape the way young people read. The speaker noted that online content is often cut into short sections, and readers grow used to skipping from one link to the next. This habit weakens the ability to follow a long argument and remember its structure. The speaker did not dismiss digital reading altogether; rather, she advised deliberate practice: set a fixed time without messages, read a full essay or chapter, and retell its main points afterwards. She added that attention, like a muscle, improves with regular exercise rather than rest. After the talk, several students stayed to ask how these habits might affect their university assignments.",
        "ans": "The lecture discussed how persistent notifications affect young people's reading. Online content is cut into short sections, and readers get used to skipping between links, which weakens the ability to follow a long argument and recall its structure. The speaker did not reject digital reading; she advised deliberate practice: set a message-free time, read a full essay or chapter, and retell main points afterwards. She said attention improves with regular exercise, like a muscle. After the talk, students asked how such habits would affect their assignments.",
        "translation": [
            "讲座讨论了持续弹出的通知如何影响年轻人的阅读方式。发言者指出，网络内容常被切成短小段落，读者习惯在一个链接跳到另一个链接。这种习惯削弱了跟随长论证、记住其结构的能力。她并未全盘否定数字阅读，而是建议有意识地练习：留出不看消息的固定时间，读完整篇文章或一章，随后复述要点。她还说，注意力像肌肉，靠经常锻炼而非休息来增强。讲座结束后，几位学生留下来询问这些习惯会如何影响大学作业。",
        ],
        "vocab": [
            {"term": "persistent", "pos": "adj.", "meaning": "持续的；反复出现的。", "note": "动词 persist。", "example": "Persistent notifications."},
            {"term": "deliberate", "pos": "adj.", "meaning": "有意识的；刻意的。", "note": "副词 deliberately。", "example": "Deliberate practice."},
            {"term": "attention", "pos": "n.", "meaning": "注意力。", "note": "复数 attentions。", "example": "Attention improves with exercise."},
        ],
        "analysis": [
            {"sentence": "She added that attention, like a muscle, improves with regular exercise rather than rest.", "structure": "宾语从句：明喻类比，说明注意力靠锻炼。", "translation": "注意力如肌肉，靠锻炼而非休息增强。", "note": "persistent=持续的。"}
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
                "id": fid, "level": "tem8", "lang": "en",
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
            "file": fn, "level": "tem8", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
