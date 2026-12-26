# -*- coding: utf-8 -*-
"""生成 mhk4 summary 概括题补量 5 套（l296-l300），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk4-l296": {
        "title": "MHK四级听力「概括题」练习：垃圾分类",
        "tags": ["环保", "概括"],
        "passage_title": "校园垃圾分类",
        "text": "M: 咱们学校现在垃圾桶分了好几种颜色，你分得清吗？\nW: 分得清，可回收物、厨余垃圾、有害垃圾和其他垃圾各放一个桶。\nM: 为什么要特意把垃圾分类？\nW: 分类之后能回收的再利用，有害的单独处理，减少污染。\n垃圾分类是建设绿色校园的重要一环。学校在教学楼、宿舍和食堂楼下都设置了分类垃圾桶，并张贴了投放指引。可回收的纸张、塑料瓶经过集中回收后再加工利用；厨余垃圾可作为肥料原料；电池、过期药品等有害垃圾单独收集，避免污染土壤和水源。各班还开展了分类主题班会，志愿者在投放时段现场指导。坚持做好垃圾分类，既能节约资源，也能培养同学们爱护环境的习惯。",
        "ans": "垃圾分类是绿色校园的重要一环，学校在教学楼、宿舍、食堂设分类桶并贴指引。可回收物回收再加工，厨余垃圾作肥料原料，有害垃圾单独收集以防污染水土。班级开主题班会、志愿者现场指导。坚持分类可节约资源、培养环保习惯。",
        "q": "用60-80字概括校园垃圾分类的做法与意义。",
        "explain": "列出4-6个信息点：分类桶与指引、各类垃圾去向、主题班会、志愿指导、节约资源与习惯。",
        "translation": [
            "M: The school now has bins of several colors; can you tell them apart?",
            "W: Yes: recyclables, kitchen waste, hazardous waste and other waste each go in their own bin.",
            "M: Why separate waste this way?",
            "W: Recyclable items can be reused, and hazardous waste is treated separately to reduce pollution.",
            "Sorting waste is a key part of a green campus. The school has set up classified bins below teaching buildings, dorms and canteens, with drop-off guides. Recycled paper and plastic bottles are collected and reprocessed; kitchen waste becomes fertilizer material; batteries and expired medicine are collected separately to avoid polluting soil and water. Classes held sorting-themed meetings, and volunteers guided drop-off at peak times. Keeping up sorting saves resources and builds students' environmental habits.",
        ],
        "vocab": [
            {"term": "垃圾分类", "pos": "名词", "meaning": "按类别分开投放处理垃圾。", "note": "做好垃圾分类。", "example": "为什么要特意把垃圾分类。"},
            {"term": "可回收", "pos": "形容词", "meaning": "可以回收再利用。", "note": "可回收物。", "example": "可回收的纸张、塑料瓶。"},
            {"term": "污染", "pos": "名词", "meaning": "有害物质对环境的损害。", "note": "减少污染。", "example": "避免污染土壤和水源。"},
        ],
        "analysis": [
            {"sentence": "可回收的纸张、塑料瓶经过集中回收后再加工利用；厨余垃圾可作为肥料原料；电池、过期药品等有害垃圾单独收集，避免污染土壤和水源。", "structure": "并列三类：分别说明不同垃圾的处理去向。", "translation": "Different waste is processed by category to protect soil and water.", "note": "厨余垃圾=kitchen waste。"}
        ],
    },
    "mhk4-l297": {
        "title": "MHK四级听力「概括题」练习：勤工俭学",
        "tags": ["社会实践", "概括"],
        "passage_title": "课余勤工俭学",
        "text": "M: 你听说了吗？咱们学校有不少同学课余在图书馆帮忙。\nW: 听说了，这是勤工俭学岗位，能挣一点生活费，也锻炼能力。\nM: 会不会影响学习？\nW: 只要安排好时间，工作和学习并不冲突，反而更懂得珍惜时间。\n勤工俭学是学生参与社会实践的重要途径。学校在图书馆、教务处和学生活动中心设有岗位，工作时间一般安排在课后或周末，内容包括整理资料、登记信息、引导活动。学生按工时领取补贴，既补贴了部分生活开支，也接触了校园行政工作。参与的同学普遍反映，自己学会了守时、沟通和安排事务，抗压能力也有所提高。学校提醒同学们优先保证学业，岗位工作量适度，避免因打工影响上课和复习。",
        "ans": "勤工俭学是参与社会实践的重要途径。学校在图书馆、教务处、活动中心设岗位，安排在课后或周末，做整理资料、登记信息、引导活动等工作，按工时领补贴。同学借此补贴开支、接触行政工作，学会守时沟通与安排事务。学校要求优先保证学业，工作量适度。",
        "q": "用60-80字概括勤工俭学的岗位安排与收获。",
        "explain": "列出4-6个信息点：岗位地点、工作时间、工作内容、补贴、能力收获、学业优先。",
        "translation": [
            "M: Did you hear that many of our classmates help in the library after class?",
            "W: Yes, these are work-study posts; they earn some living money and build skills.",
            "M: Will it interfere with study?",
            "W: With good time management, work and study do not clash; it makes them value time more.",
            "Work-study is an important way for students to take part in social practice. The school offers posts in the library, academic affairs office and activity center, usually after class or on weekends, organizing materials, registering information and guiding activities. Students receive a wage by hours, covering some expenses and gaining exposure to campus administration. Participants say they learned punctuality, communication and task organization, and grew more resilient. The school reminds students to keep study first, with a moderate workload so work does not affect classes or revision.",
        ],
        "vocab": [
            {"term": "勤工俭学", "pos": "名词", "meaning": "课余工作补贴学费生活的学习方式。", "note": "勤工俭学岗位。", "example": "这是勤工俭学岗位。"},
            {"term": "补贴", "pos": "名词", "meaning": "补助的费用。", "note": "领取补贴。", "example": "学生按工时领取补贴。"},
            {"term": "学业", "pos": "名词", "meaning": "在校的学习任务。", "note": "保证学业。", "example": "优先保证学业。"},
        ],
        "analysis": [
            {"sentence": "参与的同学普遍反映，自己学会了守时、沟通和安排事务，抗压能力也有所提高。", "structure": "并列：收获涵盖习惯、社交、事务与心理四方面。", "translation": "Participants gained punctuality, communication, organization and resilience.", "note": "勤工俭学=work-study。"}
        ],
    },
    "mhk4-l298": {
        "title": "MHK四级听力「概括题」练习：网络学习",
        "tags": ["学习方式", "概括"],
        "passage_title": "用好线上学习资源",
        "text": "M: 你平时会在网上看课程视频吗？\nW: 会，遇到没听懂的知识点，我会找相关讲解再看一遍。\nM: 网络学习和课堂听课比，有什么不同？\nW: 线上可以反复回看，进度自己控制，但需要自律。\n随着教育信息化发展，网络学习已成为课堂学习的重要补充。平台上有系统课程、专题讲座和练习题，覆盖语言、编程、写作等多个领域。学习者可以根据自己的薄弱环节选择内容，反复观看讲解，暂停做笔记，遇到难题还能在讨论区提问。与面授相比，线上学习时间更灵活，资源选择也更多。不过，长时间看屏幕容易疲劳，缺少同学间的当面交流。合理安排进度、主动参与互动，才能把线上资源用好，真正补齐自己的短板。",
        "ans": "网络学习是课堂学习的重要补充，平台有系统课程、讲座和练习题，覆盖语言、编程、写作等领域。学习者可按薄弱环节选内容、反复回看、暂停记笔记、讨论区提问。线上时间灵活、资源多，但易疲劳、缺少当面交流。合理安排进度、主动互动，才能补齐短板。",
        "q": "用60-80字概括网络学习的特点与注意事项。",
        "explain": "列出4-6个信息点：课程资源、自主选择回看、灵活多样、疲劳与交流不足、进度自律。",
        "translation": [
            "M: Do you watch course videos online?",
            "W: Yes; for points I did not follow, I find related explanations and watch again.",
            "M: How does online learning differ from classroom study?",
            "W: Online you can replay and control pace, but you need self-discipline.",
            "With educational digitalization, online learning has become an important supplement to class. Platforms offer systematic courses, lectures and exercises in language, programming, writing and more. Learners choose content by their weak areas, replay explanations, pause to take notes, and ask questions in forums. Compared with face-to-face teaching, online study is more flexible and offers more choices. Yet long screen time causes fatigue and lacks face-to-face peer contact. Planning the pace and joining interactions actively lets learners use online resources well and address their weak spots.",
        ],
        "vocab": [
            {"term": "网络学习", "pos": "名词", "meaning": "通过网络进行的学习。", "note": "线上学习。", "example": "网络学习已成为课堂学习的重要补充。"},
            {"term": "薄弱", "pos": "形容词", "meaning": "不够扎实、不足。", "note": "薄弱环节。", "example": "根据自己的薄弱环节选择内容。"},
            {"term": "自律", "pos": "名词", "meaning": "自我约束、自觉。", "note": "需要自律。", "example": "需要自律。"},
        ],
        "analysis": [
            {"sentence": "合理安排进度、主动参与互动，才能把线上资源用好，真正补齐自己的短板。", "structure": "条件复句：安排进度与主动互动是用好资源的条件。", "translation": "Plan pace and engage actively to use online resources well.", "note": "短板=weak spot。"}
        ],
    },
    "mhk4-l299": {
        "title": "MHK四级听力「概括题」练习：体育锻炼",
        "tags": ["健康运动", "概括"],
        "passage_title": "坚持体育锻炼",
        "text": "M: 你平时一般做什么运动？\nW: 每周跑三次步，偶尔打羽毛球，身体状态比以前好。\nM: 锻炼为什么不能三天打鱼两天晒网？\nW: 运动要长期坚持才有效果，偶尔练一次作用不大。\n体育锻炼是保持身心健康的基础。规律运动能增强心肺功能，改善睡眠，缓解学习带来的紧张和疲劳。常见的项目有跑步、快走、球类和游泳，强度应循序渐进，避免一开始就剧烈运动造成损伤。运动前要热身，运动后做放松整理，注意补充水分。同学们可以结伴锻炼，互相督促，更容易坚持。学校也通过运动会、课间操和社团活动营造运动氛围。把锻炼融入日常，长期坚持，才能换来充沛的精力和强健的体魄。",
        "ans": "体育锻炼是身心健康的基础，规律运动能增强心肺、改善睡眠、缓解紧张疲劳。项目有跑步、快走、球类、游泳，强度循序渐进，避免损伤；运动前后热身放松、补充水分。结伴锻炼更容易坚持，学校也通过运动会、课间操营造氛围。把锻炼融入日常、长期坚持，才能精力充沛、体魄强健。",
        "q": "用60-80字概括体育锻炼的作用与科学做法。",
        "explain": "列出4-6个信息点：锻炼作用、常见项目、循序渐进与防护、结伴坚持、学校氛围、长期习惯。",
        "translation": [
            "M: What sports do you usually do?",
            "W: I run three times a week and play badminton now and then; I feel better than before.",
            "M: Why can exercise be done on and off?",
            "W: Exercise works only with long-term persistence; one-off sessions help little.",
            "Physical exercise is the basis of physical and mental health. Regular activity strengthens heart and lungs, improves sleep, and eases tension and fatigue from study. Common options include running, brisk walking, ball games and swimming; intensity should build up gradually to avoid injury. Warm up before and stretch after, and drink enough water. Exercising with friends helps keep it up. The school fosters an active atmosphere through sports meets, breaks and clubs. Fitting exercise into daily life and persisting long term brings energy and a strong body.",
        ],
        "vocab": [
            {"term": "体育锻炼", "pos": "名词", "meaning": "进行身体运动以增强体质。", "note": "坚持锻炼。", "example": "体育锻炼是保持身心健康的基础。"},
            {"term": "循序渐进", "pos": "成语", "meaning": "逐步深入提高。", "note": "强度循序渐进。", "example": "强度应循序渐进。"},
            {"term": "热身", "pos": "动词", "meaning": "运动前使身体活动开。", "note": "运动前热身。", "example": "运动前要热身。"},
        ],
        "analysis": [
            {"sentence": "规律运动能增强心肺功能，改善睡眠，缓解学习带来的紧张和疲劳。", "structure": "并列：运动在体质、睡眠、情绪三方面的作用。", "translation": "Regular exercise strengthens heart and lungs, improves sleep and relieves stress.", "note": "心肺=heart and lungs。"}
        ],
    },
    "mhk4-l300": {
        "title": "MHK四级听力「概括题」练习：家乡变化",
        "tags": ["家乡发展", "概括"],
        "passage_title": "家乡这几年的变化",
        "text": "M: 你老家现在和以前比变化大吗？\nW: 很大，以前的土路变成了柏油路，家家户户也通了自来水。\nM: 除了交通和生活条件，还有什么变化？\nW: 村口开了超市和卫生室，老人看病、买东西都方便了。\n近年来，家乡面貌发生了明显变化。过去狭窄泥泞的土路被平整的水泥路取代，客车可以直接开到村口；住房翻新，屋顶和院落整洁，不少人家盖起了两层小楼。基础设施方面，自来水、稳定供电和网络陆续接通，村民通过手机就能了解外面的消息。村里还修建了文化广场和健身器材，傍晚老人孩子聚在一起活动。外出务工的人多了，也有人回乡创业，办起农产品种植和加工。家乡在发展中保留了熟悉的乡情，生活条件一步步改善。",
        "ans": "近年来家乡面貌变化明显：土路变成平整水泥路，客车直达村口；住房翻新、院落整洁，不少人家盖起小楼。自来水、供电、网络陆续接通，手机可了解外界；村口有超市、卫生室，建起文化广场和健身器材。有人外出务工，也有人回乡创业搞种植加工。家乡保留乡情，生活条件逐步改善。",
        "q": "用60-80字概括家乡近年来的主要变化。",
        "explain": "列出4-6个信息点：道路交通、住房、基础设施、商业医疗、文化设施、返乡创业。",
        "translation": [
            "M: Has your hometown changed much compared with before?",
            "W: A lot; the old dirt road became paved, and running water reaches every home.",
            "M: What else besides transport and living conditions?",
            "W: A supermarket and clinic opened at the village gate, making shopping and medical care easy.",
            "In recent years the hometown has changed markedly. Narrow muddy dirt roads gave way to level concrete roads, and buses reach the village gate directly. Houses were renovated with tidy roofs and yards; many families built two-story homes. Running water, stable electricity and internet were connected in turn, so villagers keep up with news on their phones. A cultural square and fitness equipment were built, where elders and children gather in the evening. Many villagers work away, while some return to start businesses in farming and processing. The hometown keeps its warm bonds while living conditions improve step by step.",
        ],
        "vocab": [
            {"term": "面貌", "pos": "名词", "meaning": "整体外观与景象。", "note": "家乡面貌。", "example": "家乡面貌发生了明显变化。"},
            {"term": "基础设施", "pos": "名词", "meaning": "道路水电等基础公共设施。", "note": "完善基础设施。", "example": "基础设施方面。"},
            {"term": "回乡创业", "pos": "动宾", "meaning": "外出后回到家乡创办事业。", "note": "回乡创业。", "example": "也有人回乡创业。"},
        ],
        "analysis": [
            {"sentence": "基础设施方面，自来水、稳定供电和网络陆续接通，村民通过手机就能了解外面的消息。", "structure": "承接：先列设施接通，再讲带来的便利。", "translation": "Water, power and internet were connected, bringing outside news to phones.", "note": "基础设施=infrastructure。"}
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
                "id": fid, "level": "mhk4", "lang": "zh",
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
            "file": fn, "level": "mhk4", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
