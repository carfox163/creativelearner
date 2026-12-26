# -*- coding: utf-8 -*-
"""生成 tem4 retelling 补量 5 套（l287-l291），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem4-l287": {
        "title": "TEM4 Listening Retelling: Dialect Survey",
        "tags": ["language", "retelling"],
        "passage_title": "A Field Trip to Record Local Dialect",
        "text": "Last semester, a linguistics class visited a county town to record the local dialect. Students divided into small groups and interviewed elderly residents, who had preserved the most traditional pronunciation. They recorded greetings, daily expressions and numbers, and noted how vowels differed from the standard variety. Early on, some speakers felt shy and slowed their speech, so the interviewers began with casual chats before asking questions. After the trip, the recordings were transcribed and compared with older dictionaries. The group found that several local words were gradually disappearing as younger residents shifted to standard speech. The project taught them that dialects carry living memory and deserve careful documentation.",
        "ans": "Last semester a linguistics class recorded the local dialect in a county town. In small groups they interviewed elderly residents who kept traditional pronunciation, recording greetings, expressions and numbers and noting vowel differences. At first speakers were shy, so interviewers chatted casually first. Recordings were transcribed and compared with old dictionaries; several local words were fading as younger residents switched to standard speech. The project showed dialects carry living memory and deserve documentation.",
        "translation": [
            "上学期，一门语言学课程前往一座县城记录当地方言。学生分成小组，采访保存了最传统发音的老年居民。他们录下问候语、日常表达和数字，记录元音与标准语的差别。起初有些受访者腼腆、语速放慢，采访者便先闲聊再提问。结束后，录音被转写并与旧词典对照。小组发现，随着年轻居民改用标准语，一些本地词正逐渐消失。这个项目让他们认识到，方言承载着鲜活的记忆，值得认真记录。",
        ],
        "vocab": [
            {"term": "dialect", "pos": "n.", "meaning": "方言；土话。", "note": "形容词 dialectal。", "example": "Record the local dialect."},
            {"term": "transcribe", "pos": "v.", "meaning": "转写；誊录。", "note": "名词 transcription。", "example": "Recordings were transcribed."},
            {"term": "document", "pos": "v.", "meaning": "记录；存档。", "note": "名词 documentation。", "example": "Deserve careful documentation."},
        ],
        "analysis": [
            {"sentence": "The project taught them that dialects carry living memory and deserve careful documentation.", "structure": "宾语从句：项目带来的两点认识。", "translation": "方言承载记忆，值得记录存档。", "note": "dialect=方言。"}
        ],
    },
    "tem4-l288": {
        "title": "TEM4 Listening Retelling: Translation Workshop",
        "tags": ["language", "retelling"],
        "passage_title": "Practicing Translation in Class",
        "text": "The translation workshop focused on an essay describing a traditional festival. First, students worked alone to render the Chinese paragraphs into English, keeping the original tone and detail. Then they compared versions in pairs and explained the choices behind each word. The instructor pointed out that several phrases could not be translated word for word, and that images should be chosen to sound natural in English rather than literal. One student had struggled with a cultural term, but after checking parallel examples she settled on a clear equivalent. The class concluded that good translation balances faithfulness to the source with readability in the target language.",
        "ans": "The translation workshop practiced on an essay about a traditional festival. Students first translated Chinese paragraphs into English alone, keeping tone and detail, then compared versions in pairs and explained word choices. The instructor said some phrases could not be translated word for word and images should sound natural in English rather than literal. One student found a cultural term hard but settled on a clear equivalent after checking examples. The class concluded good translation balances faithfulness with readability.",
        "translation": [
            "翻译讲习班以一篇描写传统节日的文章为练习材料。学生先独立把中文段落译成英文，保留原文语气和细节；再两人一组对照译文，解释每个用词的选择。老师指出，有些短语不能逐字翻译，比喻应选自然的英文表达，而非直译。一名学生起初对一个文化词拿捏不准，但对照同类例子后，找到了清晰的对应译法。课堂总结认为，好的翻译要在忠于原文与译文可读性之间取得平衡。",
        ],
        "vocab": [
            {"term": "render", "pos": "v.", "meaning": "翻译；表达。", "note": "名词 rendition。", "example": "Render the paragraphs into English."},
            {"term": "literal", "pos": "adj.", "meaning": "逐字的；字面的。", "note": "副词 literally。", "example": "Rather than literal."},
            {"term": "faithfulness", "pos": "n.", "meaning": "忠实；信。", "note": "形容词 faithful。", "example": "Faithfulness to the source."},
        ],
        "analysis": [
            {"sentence": "The class concluded that good translation balances faithfulness to the source with readability in the target language.", "structure": "宾语从句：平衡信与达。", "translation": "好翻译平衡忠实与可读。", "note": "literal=字面的。"}
        ],
    },
    "tem4-l289": {
        "title": "TEM4 Listening Retelling: English Drama Club",
        "tags": ["campus", "retelling"],
        "passage_title": "Joining the English Play Society",
        "text": "Chen joined the campus English drama society to improve her spoken language. The group was preparing a one-act play based on a short story, and she was given a minor role with several monologues. At rehearsals, she practiced pronunciation and rhythm, and listened to native recordings to catch natural stress. Her first read-through was nervous, and she forgot lines twice, but the director encouraged her to breathe and speak slowly. By the final performance, she could deliver her lines smoothly and respond to partners on stage. Chen felt the club had built her confidence more than textbooks alone could, and she also made friends who shared her interest in acting.",
        "ans": "Chen joined the English drama club to improve spoken language. The group rehearsed a one-act play from a short story, and she got a small role with monologues. At rehearsals she practiced pronunciation and rhythm, listening to native recordings for natural stress. Her first read-through was nervous and she forgot lines twice, but the director told her to breathe and speak slowly. By the final show she delivered lines smoothly and responded on stage. The club built her confidence beyond textbooks, and she made friends with a shared interest in acting.",
        "translation": [
            "小陈加入校园英语剧社，想提高口语。剧社正在排一出根据短篇小说改编的独幕剧，她分到一个有几段独白的小角色。排练时，她练习发音和节奏，听母语录音把握自然重音。第一次朗读她很紧张，忘词两次，但导演鼓励她放慢呼吸、从容说话。到正式演出时，她已能流畅说出台词，并在台上与搭档配合。小陈感到，剧社比课本更能建立她的自信，她还结识了同样热爱表演的朋友。",
        ],
        "vocab": [
            {"term": "rehearsal", "pos": "n.", "meaning": "排练；彩排。", "note": "动词 rehearse。", "example": "At rehearsals."},
            {"term": "monologue", "pos": "n.", "meaning": "独白。", "note": "复数 monologues。", "example": "Several monologues."},
            {"term": "stress", "pos": "n.", "meaning": "重音；重读。", "note": "也可作动词。", "example": "Natural stress."},
        ],
        "analysis": [
            {"sentence": "Her first read-through was nervous, and she forgot lines twice, but the director encouraged her to breathe and speak slowly.", "structure": "转折并列：紧张忘词与导演鼓励对照。", "translation": "初读紧张忘词，导演嘱其放慢。", "note": "rehearsal=排练。"}
        ],
    },
    "tem4-l290": {
        "title": "TEM4 Listening Retelling: Book Report",
        "tags": ["study", "retelling"],
        "passage_title": "Preparing a Linguistics Book Review",
        "text": "For her course assignment, Diana read an introductory book on how children acquire language. She took notes on each chapter and marked examples that supported the author's main claim. When she began the review, her first draft summarized too much of the book and offered too little analysis. Her tutor advised her to state the book's aim early, then evaluate its evidence and methods rather than retell every section. Diana revised the structure, comparing the book with an earlier study and pointing out where its sample was limited. The final report judged the work clear and useful, while noting that its conclusions called for broader data.",
        "ans": "Diana read an introductory book on children's language acquisition for her assignment, taking chapter notes and marking examples supporting the author's claim. Her first draft over-summarized and analyzed little. Her tutor advised stating the aim early, then evaluating evidence and methods instead of retelling every section. She restructured it, comparing an earlier study and noting the limited sample. The final report called the book clear and useful, but said its conclusions needed broader data.",
        "translation": [
            "课程作业中，戴安娜读了一本介绍儿童如何习得语言的入门书。她逐章做笔记，标出支持作者主要观点的例子。写书评时，初稿对书的内容概括过多，分析不足。指导老师建议她先点明本书目的，再评价其证据和方法，而不是复述每一节。戴安娜调整了结构，把本书与一项早期研究对照，并指出其样本的局限。最终报告认为该书清晰实用，但也指出其结论还需要更广泛的数据支撑。",
        ],
        "vocab": [
            {"term": "acquisition", "pos": "n.", "meaning": "习得；获得。", "note": "动词 acquire。", "example": "How children acquire language."},
            {"term": "draft", "pos": "n.", "meaning": "草稿；初稿。", "note": "动词 draft。", "example": "Her first draft."},
            {"term": "evaluate", "pos": "v.", "meaning": "评价；评估。", "note": "名词 evaluation。", "example": "Evaluate its evidence and methods."},
        ],
        "analysis": [
            {"sentence": "Her tutor advised her to state the book's aim early, then evaluate its evidence and methods rather than retell every section.", "structure": "建议句：先点明目的，再评价，而非复述。", "translation": "先明目的，再评证据方法。", "note": "acquisition=习得。"}
        ],
    },
    "tem4-l291": {
        "title": "TEM4 Listening Retelling: International Week",
        "tags": ["culture", "retelling"],
        "passage_title": "Hosting the International Culture Week",
        "text": "The university held an International Culture Week to welcome exchange students from abroad. Each participating country set up a booth displaying food, photos and short videos of daily life. Volunteers guided visitors and explained cultural customs, and several groups performed traditional music and dance. Mei volunteered at the Chinese booth, introducing tea culture and paper-cutting to curious guests. She had worried about speaking English under pressure, but preparing explanations ahead made her conversations smoother. The week ended with a shared meal, and Mei exchanged contacts with students she had met. She found the event valuable for making friends and seeing how different cultures express hospitality.",
        "ans": "The university held an International Culture Week for exchange students; each country ran a booth with food, photos and videos. Volunteers guided visitors and explained customs, and groups performed traditional music and dance. Mei volunteered at the Chinese booth, introducing tea culture and paper-cutting. She had worried about pressured English, but preparing explanations ahead smoothed conversations. The week ended with a shared meal; Mei exchanged contacts and found the event valuable for friendship and seeing how cultures show hospitality.",
        "translation": [
            "学校举办国际文化周，欢迎来自国外的交换生。每个参与国家设展位，展示食物、照片和日常生活短片。志愿者引导参观者、讲解文化习俗，几个团体表演了传统音乐和舞蹈。小美在中国展位做志愿者，向感兴趣的客人介绍茶文化和剪纸。她原本担心在压力下说不好英语，但提前准备讲解后，交流顺畅了许多。文化周在共餐中结束，小美与认识的同学互留联系方式。她觉得活动有助于交友，也让人看到不同文化如何表达热情好客。",
        ],
        "vocab": [
            {"term": "booth", "pos": "n.", "meaning": "展位；摊位。", "note": "复数 booths。", "example": "Set up a booth."},
            {"term": "custom", "pos": "n.", "meaning": "习俗；风俗。", "note": "复数 customs。", "example": "Explained cultural customs."},
            {"term": "hospitality", "pos": "n.", "meaning": "好客；款待。", "note": "形容词 hospitable。", "example": "Express hospitality."},
        ],
        "analysis": [
            {"sentence": "She had worried about speaking English under pressure, but preparing explanations ahead made her conversations smoother.", "structure": "转折并列：担忧与提前准备带来的改善。", "translation": "提前准备使交流更顺畅。", "note": "booth=展位。"}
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
                "id": fid, "level": "tem4", "lang": "en",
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
            "file": fn, "level": "tem4", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
