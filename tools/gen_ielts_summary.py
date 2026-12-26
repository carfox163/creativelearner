# -*- coding: utf-8 -*-
"""生成 ielts summary 概括题补量 5 套（l297-l301），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "ielts-l297": {
        "title": "IELTS Listening Summary: Campus Facilities",
        "tags": ["campus", "summary"],
        "passage_title": "A Tour of the Main Campus",
        "text": "Welcome to our university. The Library sits at the center of campus and is open twenty-four hours, with more than a million books and online journals. The Student Center next door houses cafes, club rooms and study spaces, where students can meet and work in groups. Further east, the Science Building contains laboratories and lecture halls, while the Sports Complex to the west offers a gym, swimming pool and indoor courts. Freshmen are advised to collect their ID cards at the Administration Building on their first day.",
        "translation": [
            "欢迎来到我们学校。图书馆位于校园中心，全天开放，藏有一百多万册图书和在线期刊。隔壁的学生中心设有咖啡馆、社团活动室和自习空间，供同学聚会和小组讨论。东边是理科楼，内含实验室和讲堂；西边是体育中心，配有健身房、游泳池和室内球场。新生应在第一天到行政楼领取学生证。",
        ],
        "ans": "The guide introduces campus facilities: the 24-hour central library holds over a million books and journals; the Student Center has cafes, club rooms and study spaces; the Science Building holds labs and lecture halls; the Sports Complex has a gym, pool and courts. Freshmen collect ID cards at the Administration Building.",
        "q": "Summarize the main campus facilities in 50-70 words.",
        "explain": "Cover library, student center, science building, sports complex and ID card collection.",
        "vocab": [
            {"term": "library", "pos": "n.", "meaning": "图书馆。", "note": "复合词。", "example": "The Library sits at the center."},
            {"term": "complex", "pos": "n.", "meaning": "综合建筑群。", "note": "sports complex 体育中心。", "example": "Sports Complex."},
            {"term": "freshman", "pos": "n.", "meaning": "大一新生。", "note": "复数 freshmen。", "example": "Freshmen are advised."},
        ],
        "analysis": [
            {"sentence": "Further east, the Science Building contains laboratories and lecture halls, while the Sports Complex to the west offers a gym, swimming pool and indoor courts.", "structure": "并列对照：东西两侧建筑功能对照。", "translation": "东边理科楼含实验室，西边体育中心配健身泳池球场。", "note": "library=图书馆。"}
        ],
    },
    "ielts-l298": {
        "title": "IELTS Listening Summary: Online Learning",
        "tags": ["education", "summary"],
        "passage_title": "Pros and Cons of Online Study",
        "text": "Online courses have made education more flexible, allowing students to watch lectures at their own pace and review materials whenever convenient. They are especially useful for those balancing work and study, since classes can be downloaded and viewed after hours. Yet online learning also demands self-discipline: without regular contact with teachers, some learners fall behind and miss the motivation of a classroom. Discussions are often limited to written messages, and technical problems can interrupt a lesson. A successful online student combines digital resources with a fixed study schedule and active participation.",
        "translation": [
            "在线课程让学习更灵活，学生可按自己的节奏看讲座，随时回看材料。对兼顾工作与学习的人尤其有用，因为课程可以下载、课后观看。但在线学习也需要自律：缺少与老师的定期接触，有些学生会落后，也感受不到课堂的动力。讨论常限于文字留言，技术问题还会打断课程。成功的线上学习者会把数字资源与固定学习计划、积极参与结合起来。",
        ],
        "ans": "Online courses offer flexibility: learners watch lectures at their own pace, review materials anytime, and fit study around work. They suit busy schedules. However, online study requires self-discipline, as learners may fall behind without classroom contact and motivation; discussions are limited to messages and technical issues may interrupt. Successful online students combine digital resources with a fixed schedule and active participation.",
        "q": "Summarize the advantages and disadvantages of online study in 50-70 words.",
        "explain": "Cover flexibility and convenience, alongside self-discipline, limited interaction and technical issues.",
        "vocab": [
            {"term": "self-discipline", "pos": "n.", "meaning": "自律；自我约束。", "note": "复合词。", "example": "Demands self-discipline."},
            {"term": "participation", "pos": "n.", "meaning": "参与；参加。", "note": "动词 participate。", "example": "Active participation."},
            {"term": "resource", "pos": "n.", "meaning": "资源。", "note": "learning resources 学习资源。", "example": "Digital resources."},
        ],
        "analysis": [
            {"sentence": "A successful online student combines digital resources with a fixed study schedule and active participation.", "structure": "主谓宾：combine A with B，并列两种要素。", "translation": "线上成功者结合资源、计划与参与。", "note": "self-discipline=自律。"}
        ],
    },
    "ielts-l299": {
        "title": "IELTS Listening Summary: Urban Park Plan",
        "tags": ["environment", "summary"],
        "passage_title": "Redesigning the Neighborhood Park",
        "text": "The city plans to rebuild the old neighborhood park to serve more residents. The new design keeps the central lawn and mature trees, while adding a children's playground and a paved walking loop around the pond. Two picnic shelters and benches will be placed in the shade, and a small community garden is planned near the entrance. Officials note that drainage will be improved to avoid flooding after rain, and lighting will be installed along the main path. Local residents are invited to comment on the draft before construction begins next spring.",
        "translation": [
            "城市计划改造老旧社区公园，服务更多居民。新设计保留中央草坪和成年大树，同时在池塘周边增设儿童游乐场和铺装步行环线。两处遮阳野餐亭和长椅将置于树荫下，入口附近规划一处小型社区菜园。官方说明将改善排水，避免雨后积水，并在主步道加装照明。明年春季动工前，欢迎本地居民对方案草案提出意见。",
        ],
        "ans": "The city will rebuild the old park, keeping the central lawn and mature trees while adding a playground and a walking loop around the pond. It will add shaded picnic shelters, benches and a community garden near the entrance. Drainage will be improved to prevent flooding, with lighting along the main path, and residents may comment on the draft before spring construction.",
        "q": "Summarize the neighborhood park redesign in 50-70 words.",
        "explain": "Keep preserved features, new facilities, drainage/lighting upgrades and public consultation.",
        "vocab": [
            {"term": "resident", "pos": "n.", "meaning": "居民。", "note": "动词 reside。", "example": "Serve more residents."},
            {"term": "drainage", "pos": "n.", "meaning": "排水；排水系统。", "note": "动词 drain。", "example": "Drainage will be improved."},
            {"term": "draft", "pos": "n.", "meaning": "草案；草稿。", "note": "动词 draft。", "example": "Comment on the draft."},
        ],
        "analysis": [
            {"sentence": "The new design keeps the central lawn and mature trees, while adding a children's playground and a paved walking loop around the pond.", "structure": "对照句：保留原有要素，同时新增设施。", "translation": "保留草坪大树，新增游乐场与步行环线。", "note": "resident=居民。"}
        ],
    },
    "ielts-l300": {
        "title": "IELTS Listening Summary: Reading Habits Survey",
        "tags": ["survey", "summary"],
        "passage_title": "What Young Adults Prefer to Read",
        "text": "A recent survey asked two hundred young adults about their reading habits. Fiction remained the most popular choice, with novels read mainly in the evening for relaxation. Non-fiction was favored by readers who wanted practical knowledge, such as career guides and popular science. Digital formats were common on commutes, while paper books were still preferred for long study sessions. The survey also found that many respondents read fewer physical books than five years ago, though audiobooks had gained popularity. Regular readers tended to set aside a fixed period each day rather than reading only when free.",
        "translation": [
            "近期一项调查询问了两百名年轻人的阅读习惯。小说仍是最受欢迎的选择，多在晚上读以放松身心。非虚构类受追求实用知识的读者青睐，如职业指南和科普读物。通勤时常用数字读物，长时间学习则仍偏好纸质书。调查还发现，许多受访者纸质书比五年前读得少，但有声书日渐流行。经常阅读的人往往每天固定留出一段时间，而非只在有空时才读。",
        ],
        "ans": "A survey of two hundred young adults found fiction most popular, read mainly in the evening for relaxation; non-fiction suited those wanting practical knowledge like career guides and science. Digital formats were used on commutes, while paper books remained preferred for long study. Physical books were fewer than five years ago, though audiobooks grew popular; regular readers set a fixed daily period rather than reading only when free.",
        "q": "Summarize the reading habits survey in 50-70 words.",
        "explain": "Cover preferred genres, formats by situation, decline in paper books, rise of audiobooks and regular reading habits.",
        "vocab": [
            {"term": "fiction", "pos": "n.", "meaning": "小说；虚构作品。", "note": "反义词 non-fiction。", "example": "Fiction remained the most popular choice."},
            {"term": "respondent", "pos": "n.", "meaning": "受访者。", "note": "动词 respond。", "example": "Many respondents."},
            {"term": "audiobook", "pos": "n.", "meaning": "有声读物。", "note": "复合词。", "example": "Audiobooks had gained popularity."},
        ],
        "analysis": [
            {"sentence": "Regular readers tended to set aside a fixed period each day rather than reading only when free.", "structure": "对照句：固定时段与临时有空两种习惯对照。", "translation": "常读者每天固定时段，而非有空才读。", "note": "respondent=受访者。"}
        ],
    },
    "ielts-l301": {
        "title": "IELTS Listening Summary: Healthy Eating Advice",
        "tags": ["health", "summary"],
        "passage_title": "Building a Balanced Diet",
        "text": "A balanced diet supplies the body with energy, protein and vitamins while keeping weight steady. Meals should combine grains, vegetables and fruit with moderate portions of meat, eggs and dairy. Fresh ingredients are generally more nutritious than processed food, and cooking with less oil and salt aids digestion. Breakfast should not be skipped, since a morning meal improves concentration through the day. Sugary snacks and sweet drinks are best reduced, and enough water should be taken alongside regular exercise. Small, steady changes to eating habits work better than extreme diets.",
        "translation": [
            "均衡饮食为身体提供能量、蛋白质和维生素，同时保持体重稳定。每餐应把谷物、蔬菜水果与适量肉蛋奶搭配。新鲜食材通常比加工食品更有营养，少油少盐有助于消化。早餐不应省略，因为早餐能提高白天的注意力。最好减少甜食和含糖饮料，并在规律运动的同时喝足水。对饮食习惯做小而持续的调整，比极端节食更有效。",
        ],
        "ans": "A balanced diet provides energy, protein and vitamins and keeps weight steady, combining grains, vegetables and fruit with moderate meat, eggs and dairy. Fresh ingredients are more nutritious than processed food, and less oil and salt aids digestion. Breakfast should not be skipped as it improves focus; sugary snacks and drinks should be reduced, with enough water and exercise. Small steady changes beat extreme diets.",
        "q": "Summarize the balanced diet advice in 50-70 words.",
        "explain": "Cover diet balance, fresh vs processed food, breakfast, limiting sugar, water/exercise and gradual change.",
        "vocab": [
            {"term": "balanced", "pos": "adj.", "meaning": "均衡的；平衡的。", "note": "名词 balance。", "example": "Balanced diet."},
            {"term": "moderate", "pos": "adj.", "meaning": "适度的；适量的。", "note": "moderate portion 适量份。", "example": "Moderate portions."},
            {"term": "digestion", "pos": "n.", "meaning": "消化。", "note": "动词 digest。", "example": "Aids digestion."},
        ],
        "analysis": [
            {"sentence": "Small, steady changes to eating habits work better than extreme diets.", "structure": "比较句：持续小调整与极端节食比较。", "translation": "持续小调整优于极端节食。", "note": "digestion=消化。"}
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
                "id": fid, "level": "ielts", "lang": "en",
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
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "ielts", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
