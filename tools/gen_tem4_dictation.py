# -*- coding: utf-8 -*-
"""生成 tem4 dictation 补量 5 套（l282-l286），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem4-l282": {
        "title": "TEM4 Listening Dictation: Language and Culture",
        "tags": ["language", "dictation"],
        "passage_title": "Language as a Carrier of Culture",
        "text": "Language is far more than a set of words and grammar rules. It carries the values, history and daily habits of the community that speaks it. Every idiom, proverb and manner of expression reflects a particular way of seeing the world. Learning a foreign language therefore opens a window onto another culture, allowing the learner to grasp not only meanings but also the assumptions behind them. Translation can convey much of the surface sense, yet subtle shades often depend on shared cultural background. To understand another language deeply, one should read widely, listen carefully and observe how speakers use words in real situations.",
        "translation": [
            "语言远不止一组词语和语法规则。它承载着使用该语言群体的价值观、历史和日常习惯。每一个习语、谚语和表达方式，都反映出一种独特的看待世界的方式。学习一门外语因此打开了通向另一种文化的窗口，使学习者不仅理解词义，也能把握词义背后的预设。翻译可以传达表层含义的大部分，但细微差别往往依赖共同的文化背景。要深入理解一门语言，应当广泛阅读、细心倾听，并观察说话者在真实情境中如何用词。",
        ],
        "vocab": [
            {"term": "idiom", "pos": "n.", "meaning": "习语；惯用语。", "note": "复数 idioms。", "example": "Every idiom and proverb."},
            {"term": "assumption", "pos": "n.", "meaning": "预设；假定。", "note": "动词 assume。", "example": "The assumptions behind them."},
            {"term": "subtle", "pos": "adj.", "meaning": "细微的；微妙的。", "note": "副词 subtly。", "example": "Subtle shades."},
        ],
        "analysis": [
            {"sentence": "Learning a foreign language therefore opens a window onto another culture, allowing the learner to grasp not only meanings but also the assumptions behind them.", "structure": "结果句：动名词主语 + 伴随状语，not only...but also 并列。", "translation": "学外语打开文化窗口，理解词义与背后预设。", "note": "idiom=习语。"}
        ],
    },
    "tem4-l283": {
        "title": "TEM4 Listening Dictation: Reading Literature",
        "tags": ["literature", "dictation"],
        "passage_title": "Why We Read Fiction",
        "text": "Fiction invites readers to enter lives not their own and to view the world through another pair of eyes. A novel may describe a distant city, an unfamiliar family, or a period of history that the reader has never lived through. Through characters' choices, readers observe how values and circumstances shape behavior. Literary reading also trains attention: a sentence may carry several layers, and careful readers notice what is left unsaid as well as what is stated. Unlike quick online posts, a book rewards patience, and the feelings it awakens often remain long after the last page.",
        "translation": [
            "小说邀请读者进入不属于自己的人生，透过另一双眼睛看世界。一部小说可以描写遥远的城市、陌生的家庭，或读者从未经历过的一段历史。通过人物的选择，读者观察价值观和环境如何塑造行为。文学阅读也训练注意力：一句话可能含有多层含义，细心的读者既留意明说的内容，也留意未言明之处。与快速浏览的网络帖子不同，一本书回报耐心，它唤起的感受往往在读完最后一页后仍留存很久。",
        ],
        "vocab": [
            {"term": "fiction", "pos": "n.", "meaning": "小说；虚构作品。", "note": "反义词 non-fiction。", "example": "Why We Read Fiction."},
            {"term": "character", "pos": "n.", "meaning": "人物；角色。", "note": "复数 characters。", "example": "Through characters' choices."},
            {"term": "layer", "pos": "n.", "meaning": "层次；层面。", "note": "复数 layers。", "example": "Several layers."},
        ],
        "analysis": [
            {"sentence": "Unlike quick online posts, a book rewards patience, and the feelings it awakens often remain long after the last page.", "structure": "对照并列：与网络帖子对照，说明书本的持久影响。", "translation": "书本回报耐心，感受历久留存。", "note": "character=人物。"}
        ],
    },
    "tem4-l284": {
        "title": "TEM4 Listening Dictation: Cross-cultural Communication",
        "tags": ["culture", "dictation"],
        "passage_title": "Meeting Across Cultures",
        "text": "Cross-cultural communication has become common as people travel, study and work abroad more often. When two speakers come from different backgrounds, a polite gesture in one culture may be misread in another. Misunderstanding often arises not from bad manners, but from unspoken assumptions about what counts as appropriate. Effective communicators stay patient and open to correction, and they seek clarification rather than relying on first impressions. Learning about another culture's customs before contact reduces awkwardness, yet respect and genuine curiosity matter as much as knowledge. In the long run, cross-cultural exchange broadens one's outlook and reduces prejudice.",
        "translation": [
            "随着人们更频繁地出国旅行、求学和工作，跨文化交流已变得常见。当两位说话者来自不同背景时，在一种文化中礼貌的举动，在另一种文化中可能被误解。误解往往并非出于失礼，而是源于对何为得体的心照不宣的预设。善于沟通者保持耐心、乐于纠正，遇到疑问主动澄清，而不是依赖第一印象。接触前了解另一文化的习俗能减少尴尬，但尊重和真诚的好奇与知识同样重要。从长远看，跨文化交流开阔视野，减少偏见。",
        ],
        "vocab": [
            {"term": "clarification", "pos": "n.", "meaning": "澄清；说明。", "note": "动词 clarify。", "example": "Seek clarification."},
            {"term": "custom", "pos": "n.", "meaning": "习俗；风俗。", "note": "复数 customs。", "example": "Another culture's customs."},
            {"term": "prejudice", "pos": "n.", "meaning": "偏见；成见。", "note": "也可作动词。", "example": "Reduces prejudice."},
        ],
        "analysis": [
            {"sentence": "Misunderstanding often arises not from bad manners, but from unspoken assumptions about what counts as appropriate.", "structure": "对照句：not from...but from... 说明误解真正来源。", "translation": "误解源于未言明的预设，而非失礼。", "note": "prejudice=偏见。"}
        ],
    },
    "tem4-l285": {
        "title": "TEM4 Listening Dictation: Equality in Education",
        "tags": ["education", "dictation"],
        "passage_title": "Fair Access to Education",
        "text": "A fair society tries to give every child a reasonable chance to learn, regardless of family income or background. Quality education should not be reserved for those who can afford private tutoring or well-equipped schools. Public resources matter here: trained teachers, up-to-date materials and safe facilities help students develop at their own pace. When some regions are left underfunded, the gap between groups widens and opportunities are passed from one generation to the next. Targeted support can compensate for uneven conditions, but lasting improvement also depends on stable investment and trained staff.",
        "translation": [
            "公平的社会努力给每个孩子合理的学习机会，不论家庭收入或背景。优质教育不应只留给请得起家教、上得起设施完善学校的人。公共资源在此十分关键：训练有素的教师、最新的材料和安全的设施，帮助学生按自身节奏发展。当部分地区资金不足，群体间的差距就会扩大，机会也会代代延续。有针对性的扶持可以弥补条件不均，但持久改善还依赖稳定投入和训练有素的人员。",
        ],
        "vocab": [
            {"term": "reasonable", "pos": "adj.", "meaning": "合理的；适度的。", "note": "名词 reason。", "example": "A reasonable chance."},
            {"term": "resource", "pos": "n.", "meaning": "资源。", "note": "复数 resources。", "example": "Public resources matter."},
            {"term": "compensate", "pos": "v.", "meaning": "弥补；补偿。", "note": "compensate for。", "example": "Compensate for uneven conditions."},
        ],
        "analysis": [
            {"sentence": "When some regions are left underfunded, the gap between groups widens and opportunities are passed from one generation to the next.", "structure": "时间复合句：条件从句 + 两个并列结果。", "translation": "资金不足则差距扩大、机会代际延续。", "note": "resource=资源。"}
        ],
    },
    "tem4-l286": {
        "title": "TEM4 Listening Dictation: Language in the City",
        "tags": ["society", "dictation"],
        "passage_title": "Signs and Speech in Public Space",
        "text": "The signs and notices we see on city streets form a silent record of how a community communicates. Shop signs, bus stops and street labels carry information for residents and visitors alike. In many districts, more than one language appears on public signs, reflecting a diverse population and the needs of travelers. Careful wording matters: a clear label should be easy to read, consistent in style, and free of misleading information. Public language also evolves over time, as new terms enter daily use and older expressions fall out of fashion. Reading these signs tells us much about a city's values and its ways of welcoming outsiders.",
        "translation": [
            "我们在城市街道上看到的标识和告示，构成了一个群体如何交流的无声记录。店铺招牌、公交站和路牌为居民和游客提供信息。许多街区的公共标识上不止一种语言，反映出人口的多元和旅行者的需求。措辞用心十分重要：清晰的标牌应易读、风格统一，且不含误导信息。公共语言也随时间演变，新词进入日常使用，旧表达逐渐过时。阅读这些标识，能让我们了解一座城市的价值观，以及它欢迎外来者的方式。",
        ],
        "vocab": [
            {"term": "resident", "pos": "n.", "meaning": "居民。", "note": "动词 reside。", "example": "Residents and visitors alike."},
            {"term": "consistent", "pos": "adj.", "meaning": "一致的；连贯的。", "note": "名词 consistency。", "example": "Consistent in style."},
            {"term": "outsider", "pos": "n.", "meaning": "外来者；局外人。", "note": "复合词。", "example": "Welcoming outsiders."},
        ],
        "analysis": [
            {"sentence": "A clear label should be easy to read, consistent in style, and free of misleading information.", "structure": "并列表语：易读、风格统一、无误导三项要求。", "translation": "标牌易读、统一、无误导。", "note": "resident=居民。"}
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
                "id": fid, "level": "tem4", "lang": "en",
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
            "file": fn, "level": "tem4", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
