# -*- coding: utf-8 -*-
"""生成 mhk3 summary 概括题补量 5 套（l295-l299），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk3-l295": {
        "title": "MHK三级听力「概括题」练习：城市交通",
        "tags": ["城市交通", "概括"],
        "passage_title": "发展公共交通",
        "text": "M: 你觉得咱们城市的公共交通方便吗？\nW: 挺方便的，公交线路多，地铁也覆盖了主要城区，出门不用总开车。\nM: 不过高峰期路上还是会堵车，地铁站里人也很多。\nW: 是啊，所以大家更应该多乘坐公共交通，既节能又能减少拥堵。\n近年来，我市大力发展公共交通，新增多条公交线路，地铁网络不断延伸。公共交通准点、实惠，能缓解路面拥堵，也有利于减少尾气排放。相关部门增设了候车座椅和线路标识，方便老年乘客出行。专家建议，上下班高峰可优先选择公交和地铁，绿色出行。长期来看，完善的公共交通系统能提升整个城市的运行效率。",
        "ans": "我市大力发展公共交通，新增公交线路、延伸地铁网络。公共交通准点实惠，能缓解拥堵、减少尾气；部门增设候车设施方便乘客。专家建议高峰优先选择公交地铁，绿色出行；完善的公交系统可提升城市运行效率。",
        "q": "用60-80字概括发展公共交通的意义与措施。",
        "explain": "列出4-6个必含信息点：公交发展、缓解拥堵、减少尾气、便民设施、绿色出行。",
        "translation": [
            "M: Do you find public transport convenient in our city?",
            "W: Quite convenient; there are many bus lines and the subway covers the main urban area, so we need not drive everywhere.",
            "M: But roads are still jammed at rush hour and subway stations are crowded.",
            "W: Right, so people should take public transport more, which saves energy and eases congestion.",
            "In recent years the city has expanded public transport, adding bus lines and extending the subway network. Public transit is punctual and affordable, relieving road congestion and reducing exhaust. More seating and signs were added to help elderly passengers. Experts suggest choosing buses and subways at rush hour for green travel. A sound transit system improves the city's overall efficiency.",
        ],
        "vocab": [
            {"term": "公共交通", "pos": "名词", "meaning": "供公众乘坐的城市交通方式。", "note": "乘坐公共交通。", "example": "多乘坐公共交通。"},
            {"term": "拥堵", "pos": "名词", "meaning": "道路堵塞不通畅。", "note": "减少拥堵。", "example": "既节能又能减少拥堵。"},
            {"term": "尾气", "pos": "名词", "meaning": "车辆排出的废气。", "note": "尾气排放。", "example": "减少尾气排放。"},
        ],
        "analysis": [
            {"sentence": "公共交通准点、实惠，能缓解路面拥堵，也有利于减少尾气排放。", "structure": "并列：先讲优点，再讲两方面作用。", "translation": "Transit is punctual and affordable, easing congestion and cutting exhaust.", "note": "拥堵=congestion。"}
        ],
    },
    "mhk3-l296": {
        "title": "MHK三级听力「概括题」练习：校园图书馆",
        "tags": ["校园学习", "概括"],
        "passage_title": "用好学校图书馆",
        "text": "M: 你平时常去学校图书馆吗？\nW: 常去，那里安静，藏书也多，写作业、查资料都很方便。\nM: 图书馆开放时间是怎么安排的？\nW: 工作日从早上八点开到晚上十点，周末上午九点才开门。\n学校图书馆现有各类图书、期刊和电子资源，设有阅览室、自习区和借阅服务台。读者可凭学生证借阅图书，每次最多五本，期限三十天，到期前可以续借。馆内禁止大声交谈和饮食，手机需调静音。图书馆还定期举办读书分享会和讲座，帮助同学们培养阅读习惯。合理利用图书馆资源，既能丰富知识，也能营造良好的学习氛围。",
        "ans": "学校图书馆藏书丰富、环境安静，设有阅览室、自习区和服务台。凭学生证可借书五本、期限三十天并可续借；馆内保持安静、手机静音。图书馆还举办读书活动帮助学生养成阅读习惯，合理利用资源可丰富知识、营造学习氛围。",
        "q": "用60-80字概括学校图书馆的功能与使用规则。",
        "explain": "列出4-6个信息点：藏书与设施、借阅规则、馆内纪律、读书活动。",
        "translation": [
            "M: Do you often go to the school library?",
            "W: Yes, it is quiet with many books, good for doing homework and looking up materials.",
            "M: What are its opening hours?",
            "W: On weekdays 8 a.m. to 10 p.m.; at weekends it opens at 9 a.m.",
            "The library holds books, journals and electronic resources, with reading rooms, study areas and a service desk. Students may borrow up to five books with their student ID for thirty days, renewable before the due date. Talking loudly and eating are not allowed, and phones stay on silent. The library also holds reading clubs and lectures to build reading habits. Making good use of the library broadens knowledge and fosters a study atmosphere.",
        ],
        "vocab": [
            {"term": "借阅", "pos": "动词", "meaning": "把书刊借出阅读。", "note": "借阅规则。", "example": "凭学生证借阅图书。"},
            {"term": "自习", "pos": "动词", "meaning": "自主学习。", "note": "自习区。", "example": "设有阅览室、自习区和借阅服务台。"},
            {"term": "氛围", "pos": "名词", "meaning": "周围的气氛与情调。", "note": "学习氛围。", "example": "营造良好的学习氛围。"},
        ],
        "analysis": [
            {"sentence": "合理利用图书馆资源，既能丰富知识，也能营造良好的学习氛围。", "structure": "并列复句：用资源带来知识与氛围两方面结果。", "translation": "Using library resources broadens knowledge and fosters study.", "note": "氛围=atmosphere。"}
        ],
    },
    "mhk3-l297": {
        "title": "MHK三级听力「概括题」练习：均衡饮食",
        "tags": ["健康饮食", "概括"],
        "passage_title": "养成健康饮食习惯",
        "text": "M: 你平时三餐吃得规律吗？\nW: 尽量规律，早餐一定吃，很少空腹去上学。\nM: 多吃哪些东西对身体比较好？\nW: 蔬菜、水果和适量的肉蛋奶，少吃油炸和甜食。\n均衡的饮食是身体健康的基础。一日三餐应按时定量，主食搭配蔬菜、蛋白质和水果，避免只吃肉类或甜食。新鲜食材比加工食品更有营养，少油少盐有助于消化。很多学生因为赶时间忽略早餐，长期下来容易犯困、注意力下降。建议每天喝足量的水，少吃零食，坚持规律饮食，才能保持充沛的精力和良好的体质。",
        "ans": "均衡饮食是健康基础，三餐按时定量，主食搭配蔬菜、蛋白质和水果，少油腻甜食。新鲜食材更有营养，少油少盐助消化；不吃早餐会使人犯困、注意力下降。建议足量饮水、少吃零食，坚持规律饮食以保持精力与体质。",
        "q": "用60-80字概括健康饮食的要点与意义。",
        "explain": "列出4-6个信息点：按时定量、荤素搭配、少油腻、吃早餐、充足饮水。",
        "translation": [
            "M: Do you have regular meals?",
            "W: As much as possible; I always eat breakfast and rarely go to school on an empty stomach.",
            "M: What foods are good for health?",
            "W: Vegetables, fruit and moderate meat, eggs and milk; less fried food and sweets.",
            "A balanced diet is the basis of health. Meals should be regular and measured, with staples paired with vegetables, protein and fruit, avoiding too much meat or sugar. Fresh ingredients are more nutritious than processed food; less oil and salt aid digestion. Many students skip breakfast when rushed, which makes them sleepy and less attentive. Drink enough water, avoid snacks, and keep regular meals to stay energetic and fit.",
        ],
        "vocab": [
            {"term": "均衡", "pos": "形容词", "meaning": "各方面搭配得当。", "note": "营养均衡。", "example": "均衡的饮食是身体健康的基础。"},
            {"term": "蛋白质", "pos": "名词", "meaning": "构成身体的重要营养物质。", "note": "补充蛋白质。", "example": "主食搭配蔬菜、蛋白质和水果。"},
            {"term": "体质", "pos": "名词", "meaning": "身体的健康状况。", "note": "增强体质。", "example": "保持充沛的精力和良好的体质。"},
        ],
        "analysis": [
            {"sentence": "新鲜食材比加工食品更有营养，少油少盐有助于消化。", "structure": "对比复句：新鲜与加工对比，再讲清淡饮食的作用。", "translation": "Fresh ingredients are more nutritious; less oil and salt aid digestion.", "note": "蛋白质=protein。"}
        ],
    },
    "mhk3-l298": {
        "title": "MHK三级听力「概括题」练习：节约用水",
        "tags": ["环保", "概括"],
        "passage_title": "养成节水习惯",
        "text": "M: 你平时注意节约用水吗？\nW: 注意，洗菜的水会留着冲厕所，水龙头也随手关紧。\nM: 为什么要强调节约用水？\nW: 淡水是有限的，用一点就少一点，浪费很可惜。\n水是生命和生产生活不可缺少的资源。我国人均水资源并不充裕，不少城市还面临缺水问题。日常生活中，可以随手关闭水龙头，用洗菜水浇花或冲厕，缩短淋浴时间。农业和工业也在推广节水技术，提高用水效率。学校和社区通过宣传栏、讲座普及节水知识。每个人从小事做起，养成节水习惯，才能保护宝贵的水资源，保障长期用水需求。",
        "ans": "水是不可缺少的资源，我国人均水资源有限，部分城市缺水。生活中应随手关水龙头、废水二次利用、缩短淋浴；工农业也在推广节水技术。学校社区普及节水知识，人人从小事做起，养成节水习惯，才能保护水资源、保障长期用水。",
        "q": "用60-80字概括节约用水的原因与做法。",
        "explain": "列出4-6个信息点：水资源有限、生活节水、工农业节水、宣传普及、全民参与。",
        "translation": [
            "M: Do you save water in daily life?",
            "W: Yes, I reuse vegetable-washing water to flush the toilet and always turn taps off tightly.",
            "M: Why emphasize saving water?",
            "W: Fresh water is limited; every drop used is gone, so wasting it is a pity.",
            "Water is essential for life and production. China's per-capita water is limited, and many cities face shortages. At home, turn off taps, reuse washing water for plants or toilets, and shorten showers. Farming and industry are adopting water-saving technology to improve efficiency. Schools and communities spread water-saving knowledge through posters and talks. Everyone should start with small acts to protect this precious resource and ensure long-term water supply.",
        ],
        "vocab": [
            {"term": "水资源", "pos": "名词", "meaning": "可利用的淡水等水源。", "note": "保护水资源。", "example": "保护宝贵的水资源。"},
            {"term": "节水", "pos": "动词", "meaning": "节约用水。", "note": "节水技术。", "example": "推广节水技术。"},
            {"term": "缺水", "pos": "形容词", "meaning": "水量不足。", "note": "面临缺水。", "example": "不少城市还面临缺水问题。"},
        ],
        "analysis": [
            {"sentence": "每个人从小事做起，养成节水习惯，才能保护宝贵的水资源，保障长期用水需求。", "structure": "条件复句：从小事做起是保护水资源的条件。", "translation": "Small daily acts protect water resources and secure future supply.", "note": "短缺=shortage。"}
        ],
    },
    "mhk3-l299": {
        "title": "MHK三级听力「概括题」练习：春节习俗",
        "tags": ["传统节日", "概括"],
        "passage_title": "热闹的春节",
        "text": "M: 春节你一般怎么过？\nW: 一家人团圆，吃年夜饭，走亲访友，特别热闹。\nM: 春节有哪些传统习俗？\nW: 贴春联、放鞭炮、给孩子发红包，还要穿新衣服。\n春节是中国最重要的传统节日，标志着新的一年开始。节前，人们打扫房屋、置办年货，全家团聚吃年夜饭。节日期间，人们贴春联、贴福字，走亲访友互道祝福，长辈给晚辈发红包。各地还会举办庙会、舞龙舞狮等活动。这些习俗寄托着辞旧迎新、阖家团圆的愿望。如今，春节不仅是家人团聚的时刻，也成为传承中华传统文化的重要节日。",
        "ans": "春节是中国最重要的传统节日，标志新岁开始。节前扫房备年货，全家吃年夜饭；节日期间贴春联福字、走亲访友、发红包，各地还有庙会、舞狮等活动。习俗寄托辞旧迎新、阖家团圆的愿望，也是传承中华传统文化的重要时刻。",
        "q": "用60-80字概括春节的主要习俗与意义。",
        "explain": "列出4-6个信息点：年夜饭、贴春联、发红包、民俗活动、团圆寓意、文化传承。",
        "translation": [
            "M: How do you usually spend the Spring Festival?",
            "W: The family reunites, has New Year's Eve dinner, and visits relatives; it is very lively.",
            "M: What traditional customs are there?",
            "W: Hanging couplets, setting off firecrackers, giving children red envelopes, and wearing new clothes.",
            "The Spring Festival is China's most important traditional festival, marking the start of a new year. Before it, people clean houses and buy festive goods, and the family gathers for New Year's Eve dinner. During the festival, they hang couplets and Fu characters, visit relatives and exchange blessings, and elders give red envelopes to children. Temple fairs and dragon and lion dances are held in various places. These customs express farewell to the old and reunion of the family. Today the festival is both a family reunion and an important part of inheriting traditional Chinese culture.",
        ],
        "vocab": [
            {"term": "年夜饭", "pos": "名词", "meaning": "除夕团圆晚餐。", "note": "吃年夜饭。", "example": "全家团聚吃年夜饭。"},
            {"term": "春联", "pos": "名词", "meaning": "春节贴的对联。", "note": "贴春联。", "example": "人们贴春联、贴福字。"},
            {"term": "团圆", "pos": "动词", "meaning": "家人相聚在一起。", "note": "阖家团圆。", "example": "寄托辞旧迎新、阖家团圆的愿望。"},
        ],
        "analysis": [
            {"sentence": "这些习俗寄托着辞旧迎新、阖家团圆的愿望。", "structure": "主谓宾：习俗寄托辞旧迎新与团圆的愿望。", "translation": "Customs express bidding farewell to the old and family reunion.", "note": "年夜饭=New Year's Eve dinner。"}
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
                "id": fid, "level": "mhk3", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "summary", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": b["q"], "score": 0, "explain": b["explain"],
                    "type": "summary", "ans": b["ans"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "mhk3", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
