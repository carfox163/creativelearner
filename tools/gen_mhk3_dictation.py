# -*- coding: utf-8 -*-
"""生成 mhk3 dictation 补量 4 套（l281-l284），落盘数据文件并同步 index.json。
仅本地生成攒批，不推送、不构建。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk3-l281": {
        "title": "MHK三级听写练习：图书馆借阅",
        "tags": ["校园", "阅读", "听写"],
        "passage_title": "学校图书馆借阅须知",
        "text": "同学们，学校图书馆新采购了一批图书，涵盖文学、历史、科技等多个类别。借书时请出示学生证，每人每次最多可以借五本，借阅期限为三十天。如果需要续借，可以在到期前到服务台办理。阅览室里请保持安静，不要大声交谈，手机应调到静音。请爱护图书，不要在书页上涂画或折角。希望大家合理利用图书馆资源，养成良好的阅读习惯。",
        "translation": "Boys and girls, the school library has purchased a new batch of books covering literature, history, science and many other categories. Please show your student ID when borrowing books. Each person can borrow at most five books at a time, and the loan period is thirty days. If you need to renew a book, you can do so at the service desk before it is due. Please keep quiet in the reading room, do not talk loudly, and keep your phone on silent. Take good care of the books; do not draw on the pages or fold the corners. I hope everyone makes good use of the library resources and develops a good reading habit.",
        "vocab": [
            {"term": "借阅", "pos": "动词", "meaning": "把书刊借出阅读。", "note": "借阅期限。", "example": "借阅期限为三十天。"},
            {"term": "续借", "pos": "动词", "meaning": "到期后继续借用。", "note": "办理续借。", "example": "如果需要续借，可以在到期前到服务台办理。"},
            {"term": "静音", "pos": "形容词", "meaning": "没有声响的状态。", "note": "调到静音。", "example": "手机应调到静音。"},
        ],
        "analysis": [
            {"sentence": "如果需要续借，可以在到期前到服务台办理。", "structure": "假设复句：先提出续借的条件，再说明办理的时间和地点。", "translation": "If you need to renew a book, you can do so at the service desk before it is due.", "note": "续借=renew。"}
        ],
    },
    "mhk3-l282": {
        "title": "MHK三级听写练习：端午节",
        "tags": ["传统节日", "文化", "听写"],
        "passage_title": "端午节的习俗",
        "text": "端午节是中国的传统节日，在农历五月初五。这一天，人们会吃粽子、赛龙舟，纪念伟大的诗人屈原。粽子用糯米包裹红枣或鲜肉，再用竹叶包好煮熟。龙舟比赛通常在河流或湖泊上举行，队员们整齐划一地划桨，岸边的观众纷纷加油助威。端午节也寄托着家人团聚、怀念先辈的情感。如今，这些习俗一直流传下来，成为中华民族宝贵的文化遗产。",
        "translation": "The Dragon Boat Festival is a traditional Chinese festival, falling on the fifth day of the fifth lunar month. On this day, people eat zongzi and hold dragon boat races to commemorate the great poet Qu Yuan. Zongzi is made of glutinous rice wrapped with red dates or fresh meat, then wrapped in bamboo leaves and cooked. Dragon boat races are usually held on rivers or lakes; the rowers paddle in unison while the crowds on the shore cheer them on. The festival also carries the feeling of family reunion and remembrance of ancestors. Today these customs have been passed down and become a precious cultural heritage of the Chinese nation.",
        "vocab": [
            {"term": "粽子", "pos": "名词", "meaning": "用粽叶包糯米制成的节日食品。", "note": "吃粽子。", "example": "人们会吃粽子、赛龙舟。"},
            {"term": "龙舟", "pos": "名词", "meaning": "端午竞渡的狭长船只。", "note": "赛龙舟。", "example": "龙舟比赛通常在河流或湖泊上举行。"},
            {"term": "习俗", "pos": "名词", "meaning": "历代相传的风俗习惯。", "note": "传统习俗。", "example": "这些习俗一直流传下来。"},
        ],
        "analysis": [
            {"sentence": "龙舟比赛通常在河流或湖泊上举行，队员们整齐划一地划桨，岸边的观众纷纷加油助威。", "structure": "承接复句：先交代比赛地点，再描写队员动作与观众反应。", "translation": "The dragon boat race is usually held on a river or lake, with rowers paddling in unison and spectators on the shore cheering.", "note": "划桨=paddle。"}
        ],
    },
    "mhk3-l283": {
        "title": "MHK三级听写练习：健康早餐",
        "tags": ["健康", "饮食", "听写"],
        "passage_title": "认真吃好早餐",
        "text": "早餐是一天中最重要的一餐，它能为身体提供所需的能量。不少同学因为时间紧张，常常不吃早餐就去上学，这样长期下来会影响身体健康。一份营养的早餐应当包括主食、鸡蛋和适量的水果。主食可以选择面包、馒头或粥，它们能快速补充热量。早上喝一杯温热的牛奶，也有助于增强体质。建议大家每天按时起床，留出充足的时间，认真吃好每一顿早餐。",
        "translation": "Breakfast is the most important meal of the day, providing the energy the body needs. Many students, short on time, often go to school without breakfast, which affects their health over the long term. A nutritious breakfast should include a staple food, an egg and some fruit. For the staple, you can choose bread, steamed buns or porridge, which quickly replenish calories. Drinking a cup of warm milk in the morning also helps build up your physique. It is suggested that everyone get up on time each day, set aside enough time, and have a proper breakfast.",
        "vocab": [
            {"term": "能量", "pos": "名词", "meaning": "身体活动所需的动力。", "note": "提供能量。", "example": "它能为身体提供所需的能量。"},
            {"term": "主食", "pos": "名词", "meaning": "主要的粮食类食物。", "note": "搭配主食。", "example": "一份营养的早餐应当包括主食、鸡蛋和适量的水果。"},
            {"term": "体质", "pos": "名词", "meaning": "身体的健康状况。", "note": "增强体质。", "example": "早上喝一杯温热的牛奶，也有助于增强体质。"},
        ],
        "analysis": [
            {"sentence": "不少同学因为时间紧张，常常不吃早餐就去上学，这样长期下来会影响身体健康。", "structure": "因果复句：先说明原因（时间紧张），再点出行为及其长期后果。", "translation": "Many students skip breakfast because they are short on time, and this harms their health in the long run.", "note": "长期下来=in the long run。"}
        ],
    },
    "mhk3-l284": {
        "title": "MHK三级听写练习：公交出行",
        "tags": ["交通", "文明", "听写"],
        "passage_title": "文明乘坐公共汽车",
        "text": "乘坐公共汽车出行既方便又省钱，是城市里常见的出行方式。上车前请准备好零钱或交通卡，在站台按顺序排队等候。车辆到站后，先下后上，不要拥挤。车厢内请给老人、孕妇和抱小孩的乘客让座。乘车时扶好扶手，不要把头和手伸出窗外。到达目的地后，提前按铃提醒司机下车。文明乘车，既能保障安全，也能让旅途更加愉快。",
        "translation": "Taking the bus is both convenient and affordable, and it is a common way to get around the city. Before boarding, please prepare coins or a transit card and wait in line at the stop. When the bus arrives, let passengers get off first before boarding; do not push. On board, please offer your seat to the elderly, pregnant women and passengers holding children. Hold the handrail while riding, and do not put your head or hands out of the window. When nearing your stop, ring the bell ahead of time to remind the driver. Riding politely protects safety and makes the journey more pleasant.",
        "vocab": [
            {"term": "交通卡", "pos": "名词", "meaning": "用于刷卡乘车的卡片。", "note": "刷交通卡。", "example": "上车前请准备好零钱或交通卡。"},
            {"term": "排队", "pos": "动词", "meaning": "按顺序依次排列等候。", "note": "排队等候。", "example": "在站台按顺序排队等候。"},
            {"term": "让座", "pos": "动词", "meaning": "把座位让给需要的人。", "note": "主动让座。", "example": "车厢内请给老人、孕妇和抱小孩的乘客让座。"},
        ],
        "analysis": [
            {"sentence": "车辆到站后，先下后上，不要拥挤。", "structure": "承接复句：按先后顺序规定下车、上车的规则，并提出禁止行为。", "translation": "When the bus arrives, let passengers off before boarding, and do not push.", "note": "先下后上=alight first, then board。"}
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
                "id": fid, "level": "mhk3", "lang": "zh",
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
                "translation": [b["translation"]],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "mhk3", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成文件:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
