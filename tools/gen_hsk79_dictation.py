# -*- coding: utf-8 -*-
"""生成 hsk7_9 dictation 补量 5 套（l282-l286），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "hsk7_9-l282": {
        "title": "HSK七—九级听写练习：科技与人文",
        "tags": ["科技人文", "听写"],
        "passage_title": "技术进步中的人文关怀",
        "text": "科技的迅猛发展深刻改变了人们的生活方式，信息交流日益便捷，生产效率不断提高。然而，技术只是工具，其价值最终取决于使用者的价值取向。如果脱离人文关怀，再先进的技术也可能带来冷漠、疏离甚至伦理风险。因此，在鼓励创新的同时，社会应当重视技术伦理，让技术服务于人的尊严与福祉。真正理想的社会，既不拒绝技术进步，也不放弃对人的关怀，而是在效率与温情之间寻求平衡。",
        "translation": [
            "Rapid technological development has profoundly changed people's ways of life, making communication ever easier and raising productivity. Yet technology is only a tool, whose value ultimately depends on the user's values. Without humanistic care, even the most advanced technology may bring coldness, alienation or even ethical risks. Therefore, while encouraging innovation, society should attend to technology ethics so that it serves human dignity and well-being. An ideal society neither rejects progress nor abandons care for people, but balances efficiency with warmth.",
        ],
        "vocab": [
            {"term": "人文关怀", "pos": "名词", "meaning": "对人的尊严与处境的关切。", "note": "重视人文关怀。", "example": "如果脱离人文关怀。"},
            {"term": "伦理", "pos": "名词", "meaning": "处理人际关系的道德准则。", "note": "技术伦理。", "example": "带来冷漠、疏离甚至伦理风险。"},
            {"term": "福祉", "pos": "名词", "meaning": "幸福与利益。", "note": "人的福祉。", "example": "服务于人的尊严与福祉。"},
        ],
        "analysis": [
            {"sentence": "真正理想的社会，既不拒绝技术进步，也不放弃对人的关怀，而是在效率与温情之间寻求平衡。", "structure": "并列复句：既不…也不…而是…，强调平衡立场。", "translation": "An ideal society balances efficiency with warmth.", "note": "福祉=well-being。"}
        ],
    },
    "hsk7_9-l283": {
        "title": "HSK七—九级听写练习：城市与文化",
        "tags": ["城市发展", "听写"],
        "passage_title": "旧城改造中的文化传承",
        "text": "城市化进程不断加快，一座座高楼拔地而起，老旧街区逐渐被改造更新。城市建设固然需要现代化的面貌，但留存下来的历史街巷、老字号和传统民居，承载着一代又一代人的集体记忆。若一味追求崭新与统一，城市便会失去独有的性格与温度。合理的做法是在更新中保留文化根脉，把老建筑修缮利用，让历史风貌与现代生活彼此交融。这样的城市才能既有发展的活力，又有可触摸的文化底蕴。",
        "translation": [
            "As urbanization accelerates, high-rises rise and old districts are renewed. A city needs a modern face, yet surviving historic lanes, time-honored shops and traditional homes carry the collective memory of generations. Pursuing mere novelty and uniformity strips a city of its unique character and warmth. The sensible approach is to preserve cultural roots through renewal, repairing and reusing old buildings so that historic character blends with modern life. Such a city has both development vitality and a tangible cultural depth.",
        ],
        "vocab": [
            {"term": "城市化", "pos": "名词", "meaning": "人口向城市集聚、城市规模扩大的过程。", "note": "城市化进程。", "example": "城市化进程不断加快。"},
            {"term": "集体记忆", "pos": "名词", "meaning": "群体共同保存的过往印象。", "note": "承载集体记忆。", "example": "承载着一代又一代人的集体记忆。"},
            {"term": "文化底蕴", "pos": "名词", "meaning": "深厚的文化积累与内涵。", "note": "文化底蕴深厚。", "example": "又有可触摸的文化底蕴。"},
        ],
        "analysis": [
            {"sentence": "合理的做法是在更新中保留文化根脉，把老建筑修缮利用，让历史风貌与现代生活彼此交融。", "structure": "承接复句：做法、修缮目标与交融结果逐层推进。", "translation": "Preserve roots in renewal, blending old character with modern life.", "note": "底蕴=depth。"}
        ],
    },
    "hsk7_9-l284": {
        "title": "HSK七—九级听写练习：终身学习",
        "tags": ["终身学习", "听写"],
        "passage_title": "应对变化的终身学习",
        "text": "知识更新的周期越来越短，一次性求学难以支撑漫长的职业生涯。终身学习不再是一种选择，而是个人适应社会变化的必要能力。它并不要求每个人都重返校园，而是倡导保持求知的习惯：在工作中钻研业务，在阅读中拓展视野，在交流中弥补认知的局限。真正有效的学习讲究方法，善于归纳与反思，把零散的经验整理成系统的认识。唯有持续学习，人才能在快速变化的时代中保持主动，不至于被淘汰。",
        "translation": [
            "Knowledge updates ever faster, and a single period of schooling can hardly sustain a long career. Lifelong learning is no longer a choice but a necessary ability to adapt to social change. It need not mean returning to school; rather, it advocates a habit of inquiry: mastering one's work on the job, broadening horizons through reading, and filling cognitive gaps through exchange. Effective learning is methodical, good at summarizing and reflecting, and organizing scattered experience into systematic understanding. Only continuous learning lets people stay proactive in a fast-changing era and avoid being left behind.",
        ],
        "vocab": [
            {"term": "终身学习", "pos": "名词", "meaning": "贯穿一生的持续学习。", "note": "倡导终身学习。", "example": "终身学习不再是一种选择。"},
            {"term": "认知", "pos": "名词", "meaning": "认识与思维的能力和结果。", "note": "认知局限。", "example": "弥补认知的局限。"},
            {"term": "反思", "pos": "动词", "meaning": "回头思考、检讨自身。", "note": "善于反思。", "example": "善于归纳与反思。"},
        ],
        "analysis": [
            {"sentence": "它并不要求每个人都重返校园，而是倡导保持求知的习惯。", "structure": "对照复句：否定一种误解，提出真正主张。", "translation": "It does not mean returning to school, but keeping an inquiring habit.", "note": "认知=cognition。"}
        ],
    },
    "hsk7_9-l285": {
        "title": "HSK七—九级听写练习：阅读与思考",
        "tags": ["阅读思考", "听写"],
        "passage_title": "在阅读中保持独立思考",
        "text": "阅读是获取间接经验最便捷的途径之一，书籍为后人保留了前人的观察与思考。然而，阅读并不等于照搬书中的结论。缺乏独立思考的人容易被流行观点牵着走，把别人的判断当成自己的认识。成熟的读者善于辨别材料的依据，追问结论是否站得住脚，并结合自身经验加以检验。阅读的价值不在于记住多少字句，而在于借此拓展视野、锻炼判断，最终形成属于自己的见解。",
        "translation": [
            "Reading is one of the easiest ways to gain indirect experience, and books preserve earlier observations and thoughts for later generations. Yet reading does not mean copying the book's conclusions. Those without independent thinking are easily led by popular views, taking others' judgments as their own. Mature readers weigh the evidence behind materials, question whether conclusions hold up, and test them against their own experience. The value of reading lies not in memorizing words, but in broadening horizons, sharpening judgment and finally forming one's own views.",
        ],
        "vocab": [
            {"term": "独立思考", "pos": "名词", "meaning": "不盲从他人、自主判断。", "note": "保持独立思考。", "example": "缺乏独立思考的人。"},
            {"term": "依据", "pos": "名词", "meaning": "作为根据的材料或理由。", "note": "材料的依据。", "example": "辨别材料的依据。"},
            {"term": "见解", "pos": "名词", "meaning": "对事物的认识与看法。", "note": "形成见解。", "example": "形成属于自己的见解。"},
        ],
        "analysis": [
            {"sentence": "阅读的价值不在于记住多少字句，而在于借此拓展视野、锻炼判断，最终形成属于自己的见解。", "structure": "并列对照：否定记忆取向，肯定判断与见解取向。", "translation": "Reading builds judgment and one's own views, not memorization.", "note": "见解=view。"}
        ],
    },
    "hsk7_9-l286": {
        "title": "HSK七—九级听写练习：传统节日",
        "tags": ["传统文化", "听写"],
        "passage_title": "传统节日的当代价值",
        "text": "传统节日承载着民族的情感记忆与文化认同。端午的龙舟、中秋的圆月、春节的团圆，这些仪式背后寄托着人们对亲情、自然与生活的美好向往。随着生活节奏加快，节日的形式虽有所简化，但其维系家庭、凝聚社群的作用并未减弱。看待传统节日，既不必把它当作一成不变的旧俗，也不应在商业化中冲淡其文化内涵。保留习俗中的情感内核，并为其赋予贴近时代的表达方式，传统节日才能在当代生活中延续生命力。",
        "translation": [
            "Traditional festivals carry a people's emotional memory and cultural identity. Dragon boats at the Dragon Boat Festival, the full moon at Mid-Autumn, and family reunion at the Spring Festival: these rituals express longing for family, nature and life. As life speeds up, festival forms have simplified, yet their role in binding families and communities has not faded. We should neither treat festivals as frozen old customs nor let commercialization dilute their cultural meaning. Preserving the emotional core and giving it modern expression lets traditional festivals retain vitality in contemporary life.",
        ],
        "vocab": [
            {"term": "文化认同", "pos": "名词", "meaning": "对所属文化的认同与归属。", "note": "增强文化认同。", "example": "文化认同。"},
            {"term": "凝聚", "pos": "动词", "meaning": "聚集、团结在一起。", "note": "凝聚社群。", "example": "维系家庭、凝聚社群的作用。"},
            {"term": "内核", "pos": "名词", "meaning": "事物最核心的部分。", "note": "情感内核。", "example": "保留习俗中的情感内核。"},
        ],
        "analysis": [
            {"sentence": "保留习俗中的情感内核，并为其赋予贴近时代的表达方式，传统节日才能在当代生活中延续生命力。", "structure": "条件复句：保留内核与现代表达是延续生命力的条件。", "translation": "Keep the emotional core and express it in modern ways to stay vital.", "note": "内核=core。"}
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
                "id": fid, "level": "hsk7_9", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "dictation", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "请听写这段内容。", "score": 0,
                    "explain": "按原文逐句核对，漏词/错词每处扣0.5分，扣完为止",
                    "type": "dictation", "ans": b["text"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "hsk7_9", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
