# -*- coding: utf-8 -*-
"""生成 mhk4 dictation 补量 5 套（l281-l285），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk4-l281": {
        "title": "MHK四级听写练习：图书馆借阅通知",
        "tags": ["校园通知", "听写"],
        "passage_title": "图书馆借阅须知",
        "text": "各位读者，学校图书馆本学期延长了开放时间，工作日为早上七点半至晚上十点半，周末上午九点开放。借阅图书请凭学生证登记，中文图书每次最多借八本，外文图书最多四本，借期为二十天。所借图书请妥善保管，如有损坏或遗失，需按规定赔偿。阅览室保持安静，禁止占座和大声交谈。欢迎大家合理利用馆藏资源，多读书、读好书。",
        "translation": "Dear readers, the school library has extended its opening hours this semester: 7:30 a.m. to 10:30 p.m. on weekdays, and opening at 9 a.m. on weekends. Books are borrowed with a student ID; up to eight Chinese books or four foreign-language books may be borrowed at a time, for twenty days. Please keep the books in good condition; damage or loss must be compensated according to the rules. Keep quiet in the reading room; seat-saving and loud talking are prohibited. We hope everyone makes good use of the collection and reads more good books.",
        "vocab": [
            {"term": "开放时间", "pos": "名词", "meaning": "对外提供服务的时段。", "note": "延长开放时间。", "example": "图书馆本学期延长了开放时间。"},
            {"term": "借阅", "pos": "动词", "meaning": "把书刊借出阅读。", "note": "借阅图书。", "example": "借阅图书请凭学生证登记。"},
            {"term": "赔偿", "pos": "动词", "meaning": "损坏遗失后按规定补偿。", "note": "按规定赔偿。", "example": "需按规定赔偿。"},
        ],
        "analysis": [
            {"sentence": "中文图书每次最多借八本，外文图书最多四本，借期为二十天。", "structure": "并列：分述中文、外文借阅上限与借期。", "translation": "Up to eight Chinese or four foreign books, kept for twenty days.", "note": "赔偿=compensate。"}
        ],
    },
    "mhk4-l282": {
        "title": "MHK四级听写练习：社区文明倡议",
        "tags": ["社区文明", "听写"],
        "passage_title": "共建文明社区",
        "text": "广大居民朋友：为营造整洁有序的居住环境，社区现向全体居民发出文明倡议。请自觉维护楼道卫生，不堆放杂物，不乱扔垃圾。车辆请停放在指定区域，不要占用消防通道。家中养宠物的居民，请随身清理宠物粪便，避免影响邻里休息。公共场所轻声交谈，有序排队。文明社区需要大家共同维护，感谢您的理解与配合。",
        "translation": "Dear residents, to build a clean and orderly living environment, the community now issues a civilized proposal to all residents. Please keep stairwells clean, do not store clutter or litter. Park vehicles in designated areas and keep fire lanes clear. Pet owners should clean up after their animals to avoid disturbing neighbors. Speak softly and queue in order in public places. A civilized community is maintained by everyone; thank you for your understanding and cooperation.",
        "vocab": [
            {"term": "倡议", "pos": "名词", "meaning": "公开提出的共同主张。", "note": "文明倡议。", "example": "社区现向全体居民发出文明倡议。"},
            {"term": "消防通道", "pos": "名词", "meaning": "供消防车通行的专用通道。", "note": "占用消防通道。", "example": "不要占用消防通道。"},
            {"term": "邻里", "pos": "名词", "meaning": "相邻居住的人家。", "note": "邻里休息。", "example": "避免影响邻里休息。"},
        ],
        "analysis": [
            {"sentence": "请自觉维护楼道卫生，不堆放杂物，不乱扔垃圾。", "structure": "祈使并列：一项要求配两个禁止行为。", "translation": "Keep stairwells clean; no clutter or litter.", "note": "邻里=neighbors。"}
        ],
    },
    "mhk4-l283": {
        "title": "MHK四级听写练习：校园环保倡议",
        "tags": ["环境保护", "听写"],
        "passage_title": "节约资源从我做起",
        "text": "同学们，建设绿色校园需要我们从身边小事做起。离开教室请随手关灯，最后离开的同学关好门窗。洗手后拧紧水龙头，避免长流水。作业本正面写完可以利用反面打草稿，减少纸张浪费。外卖和购物产生的包装垃圾分类投放，可回收物单独整理。少用一次性餐具，自带水杯和布袋。节约一度电、一滴水、一张纸，日积月累就能为校园环保做出贡献。",
        "translation": "Students, building a green campus starts with small acts around us. Turn off lights when leaving the classroom, and the last person closes the windows and doors. Tighten taps after washing to avoid running water. Use the blank back of notebooks for drafts to cut paper waste. Sort packaging from takeout and shopping, keeping recyclables separate. Use fewer disposable utensils and bring your own cup and cloth bag. Saving a bit of electricity, water and paper every day adds up to a real contribution to campus environmental protection.",
        "vocab": [
            {"term": "绿色校园", "pos": "名词", "meaning": "注重环保的校园。", "note": "建设绿色校园。", "example": "建设绿色校园需要我们从身边小事做起。"},
            {"term": "垃圾分类", "pos": "名词", "meaning": "按类别投放垃圾。", "note": "分类投放。", "example": "包装垃圾分类投放。"},
            {"term": "一次性", "pos": "形容词", "meaning": "只使用一次的。", "note": "一次性餐具。", "example": "少用一次性餐具。"},
        ],
        "analysis": [
            {"sentence": "节约一度电、一滴水、一张纸，日积月累就能为校园环保做出贡献。", "structure": "条件承接：点滴节约积累成环保贡献。", "translation": "Small savings of power, water and paper add up to a green contribution.", "note": "可回收物=recyclables。"}
        ],
    },
    "mhk4-l284": {
        "title": "MHK四级听写练习：有效学习方法",
        "tags": ["学习方法", "听写"],
        "passage_title": "提高学习效率",
        "text": "要提高学习效率，首先要制定合理的计划，把大任务拆成每天能够完成的小目标。学习时保持专注，把手机放在一边，避免被消息和娱乐打断。课前预习标出不懂的地方，课后及时复习，趁热打铁巩固知识。遇到难题先独立思考，实在不会再请教老师或同学。定期整理笔记，把重点和错题归类。劳逸结合，保证睡眠和适度运动，才能长期保持良好的学习状态。",
        "translation": "To improve learning efficiency, first make a reasonable plan, breaking big tasks into small daily goals. Stay focused while studying; put your phone aside and avoid interruptions from messages and entertainment. Preview before class to mark unclear points, and review promptly after class to consolidate knowledge while it is fresh. Think independently on hard problems before asking teachers or classmates. Organize notes regularly, sorting key points and mistakes. Balance work and rest, ensuring enough sleep and exercise, to keep a good study state over the long term.",
        "vocab": [
            {"term": "效率", "pos": "名词", "meaning": "单位时间完成的效果。", "note": "学习效率。", "example": "要提高学习效率。"},
            {"term": "复习", "pos": "动词", "meaning": "再学已学过的内容。", "note": "课后复习。", "example": "课后及时复习。"},
            {"term": "劳逸结合", "pos": "成语", "meaning": "学习与休息适当结合。", "note": "注意劳逸结合。", "example": "劳逸结合，保证睡眠和适度运动。"},
        ],
        "analysis": [
            {"sentence": "课前预习标出不懂的地方，课后及时复习，趁热打铁巩固知识。", "structure": "承接复句：课前预习到课后复习再巩固。", "translation": "Preview unclear points, then review promptly to consolidate.", "note": "趁热打铁=strike while iron is hot。"}
        ],
    },
    "mhk4-l285": {
        "title": "MHK四级听写练习：健康作息提示",
        "tags": ["健康生活", "听写"],
        "passage_title": "养成规律作息",
        "text": "健康的身体是学习和工作的基础。建议大家养成规律的作息，每天尽量在同一时间入睡和起床。晚餐不宜过饱，睡前一小时不再看手机，以免大脑过于兴奋。保证七到八小时睡眠，午休二十分钟左右即可。白天多喝温水，少吃高油高糖的零食，每天安排适量的体育锻炼。如果长期失眠或感到疲惫，应及时调整作息，必要时咨询医生。规律的饮食和睡眠，能让人精力充沛地应对每一天。",
        "translation": "A healthy body is the foundation of study and work. It is advised to keep a regular schedule, sleeping and waking at about the same time each day. Do not overeat at dinner, and stop using the phone an hour before bed so the mind is not overexcited. Get seven to eight hours of sleep; a twenty-minute nap is enough. Drink warm water in the day, avoid oily sugary snacks, and get some exercise daily. If insomnia or fatigue lasts, adjust your routine and see a doctor if necessary. Regular diet and sleep keep you energetic for each day.",
        "vocab": [
            {"term": "作息", "pos": "名词", "meaning": "起居作息的安排。", "note": "规律作息。", "example": "养成规律的作息。"},
            {"term": "失眠", "pos": "动词", "meaning": "夜间难以入睡。", "note": "长期失眠。", "example": "如果长期失眠或感到疲惫。"},
            {"term": "精力充沛", "pos": "成语", "meaning": "精神饱满旺盛。", "note": "精力充沛。", "example": "能让人精力充沛地应对每一天。"},
        ],
        "analysis": [
            {"sentence": "白天多喝温水，少吃高油高糖的零食，每天安排适量的体育锻炼。", "structure": "并列：饮水、饮食、锻炼三方面建议。", "translation": "Drink warm water, cut oily sugary snacks, and exercise daily.", "note": "作息=routine。"}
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
            "file": fn, "level": "mhk4", "type": "dictation",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
