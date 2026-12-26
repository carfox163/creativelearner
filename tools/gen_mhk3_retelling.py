# -*- coding: utf-8 -*-
"""生成 mhk3 retelling 补量 5 套（l285-l289），落盘并同步 index.json。本地攒批，不推送不构建。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "mhk3-l285": {
        "title": "MHK三级听力复述练习：社区志愿活动",
        "tags": ["志愿活动", "复述"],
        "passage_title": "敬老院志愿服务",
        "text": "上周末，班级组织同学们到社区敬老院参加志愿服务。大家分成小组，有的打扫房间，有的陪老人聊天，还有的给老人表演节目。小丽教一位奶奶用智能手机视频通话，老人很快就学会了，笑得很开心。活动结束时，老人们连连道谢，同学们也觉得很有意义。大家约定，以后每个月都要来看望这些老人。",
        "ans": "上周末班级组织同学们到社区敬老院参加志愿服务。大家分成小组，有的打扫房间，有的陪老人聊天，有的表演节目。小丽教一位奶奶用智能手机视频通话，老人很快学会并开心地笑了。活动结束时老人们连连道谢，同学们觉得很有意义，并约定以后每月都来看望老人。",
        "translation": "Last weekend, our class organized a volunteer trip to a community nursing home. We split into groups: some cleaned rooms, some chatted with the elderly, and others performed. Xiao Li taught an elderly grandmother to make video calls on a smartphone; she learned quickly and smiled happily. At the end, the seniors thanked us repeatedly, and we found it meaningful, deciding to visit them every month.",
        "vocab": [
            {"term": "志愿服务", "pos": "名词", "meaning": "自愿提供的服务。", "note": "参加志愿服务。", "example": "到社区敬老院参加志愿服务。"},
            {"term": "敬老院", "pos": "名词", "meaning": "照料老人的福利机构。", "note": "社区敬老院。", "example": "到社区敬老院参加志愿服务。"},
            {"term": "视频通话", "pos": "名词", "meaning": "通过网络进行的可视通话。", "note": "视频通话。", "example": "教一位奶奶用智能手机视频通话。"},
        ],
        "analysis": [
            {"sentence": "大家分成小组，有的打扫房间，有的陪老人聊天，还有的给老人表演节目。", "structure": "并列复句：分述三个小组各自的分工。", "translation": "Split into groups, they cleaned rooms, chatted with seniors, and performed.", "note": "敬老院=nursing home。"}
        ],
    },
    "mhk3-l286": {
        "title": "MHK三级听力复述练习：中秋赏月",
        "tags": ["传统节日", "复述"],
        "passage_title": "中秋夜赏月",
        "text": "农历八月十五是中秋节，这天晚上，小明一家围坐在院子里赏月。桌上摆着月饼、柚子和茶水，月亮又圆又亮。奶奶给大家讲了嫦娥奔月的故事，小明听得入了迷。远处不时传来鞭炮声，节日的气氛十分热闹。小明一边吃月饼，一边听故事，觉得和家人团聚的时光特别幸福。",
        "ans": "农历八月十五是中秋节。晚上小明一家围坐在院子里赏月，桌上摆着月饼、柚子和茶水，月亮又圆又亮。奶奶讲了嫦娥奔月的故事，小明听得入了迷，远处不时传来鞭炮声，气氛热闹。小明一边吃月饼一边听故事，觉得和家人团聚的时光特别幸福。",
        "translation": "The Mid-Autumn Festival falls on the fifteenth day of the eighth lunar month. That evening Xiao Ming's family sat together in the yard watching the moon, with mooncakes, pomelo and tea on the table; the moon was round and bright. His grandmother told the story of Chang'e flying to the moon, and Xiao Ming listened attentively. Firecrackers could be heard now and then, making a festive atmosphere. Eating mooncakes and listening to the story, he felt the time with his family especially happy.",
        "vocab": [
            {"term": "中秋节", "pos": "名词", "meaning": "中秋传统节日。", "note": "过中秋节。", "example": "农历八月十五是中秋节。"},
            {"term": "赏月", "pos": "动词", "meaning": "观赏月亮。", "note": "赏月。", "example": "小明一家围坐在院子里赏月。"},
            {"term": "团聚", "pos": "动词", "meaning": "亲人相聚在一起。", "note": "家人团聚。", "example": "觉得和家人团聚的时光特别幸福。"},
        ],
        "analysis": [
            {"sentence": "小明一边吃月饼，一边听故事，觉得和家人团聚的时光特别幸福。", "structure": "并列复句：两个动作同时进行，后接内心感受。", "translation": "Eating mooncakes and listening to the story, he felt the family reunion especially happy.", "note": "团聚=reunion。"}
        ],
    },
    "mhk3-l287": {
        "title": "MHK三级听力复述练习：登山",
        "tags": ["运动休闲", "复述"],
        "passage_title": "周末登山",
        "text": "周末天气晴朗，爸爸带小明去爬城郊的那座小山。山路两旁绿树成荫，偶尔能听到鸟儿鸣叫。爬到半山腰时，小明有些累，想停下来休息，爸爸鼓励他再坚持一下。到达山顶后，从高处可以看见整座城市的景色，远处的楼房和街道都变得很小。小明虽然满头大汗，但看到眼前的风景，觉得一切辛苦都值得。",
        "ans": "周末天气晴朗，爸爸带小明去爬城郊的小山。山路两旁绿树成荫，偶尔听到鸟鸣。爬到半山腰时小明累得想停下，爸爸鼓励他再坚持。到山顶后，从高处能看见整座城市，楼房和街道都变得很小。小明虽然满头大汗，但看到眼前风景，觉得辛苦都值得。",
        "translation": "On a sunny weekend, Dad took Xiao Ming to climb a small hill outside the city. The path was shaded by green trees, with birds singing now and then. Halfway up, Xiao Ming grew tired and wanted to rest, but his father encouraged him to keep going. At the top, they could see the whole city from above; buildings and streets looked tiny. Though sweating all over, Xiao Ming felt the effort was worthwhile when he saw the view.",
        "vocab": [
            {"term": "半山腰", "pos": "名词", "meaning": "山的中部。", "note": "爬到半山腰。", "example": "爬到半山腰时，小明有些累。"},
            {"term": "鼓励", "pos": "动词", "meaning": "鼓动勉励他人。", "note": "鼓励坚持。", "example": "爸爸鼓励他再坚持一下。"},
            {"term": "值得", "pos": "形容词", "meaning": "有价值、合算。", "note": "值得。", "example": "觉得一切辛苦都值得。"},
        ],
        "analysis": [
            {"sentence": "到达山顶后，从高处可以看见整座城市的景色，远处的楼房和街道都变得很小。", "structure": "承接复句：先写到达位置，再写俯瞰所见。", "translation": "At the top, the whole city could be seen from above, with tiny buildings and streets.", "note": "半山腰=halfway up。"}
        ],
    },
    "mhk3-l288": {
        "title": "MHK三级听力复述练习：学骑自行车",
        "tags": ["成长经历", "复述"],
        "passage_title": "学会骑车",
        "text": "小明上小学三年级时，爸爸教他学骑自行车。一开始，他总是掌握不好平衡，骑不了几步就歪下来，膝盖还摔青了一块。爸爸在后面扶着车座，一边走一边提醒他眼睛看前方、用力要均匀。练了一个多星期，小明终于可以自己骑车了，他高兴地在小路上来回骑了好几圈。通过这件事，他明白了做事情只要坚持，就一定能学会。",
        "ans": "小明三年级时爸爸教他骑自行车。起初他掌握不好平衡，骑几步就歪下来，膝盖还摔青了。爸爸在后面扶着车座，提醒他眼睛看前方、用力均匀。练了一个多星期，小明终于能自己骑车，高兴地在小路上骑了好几圈。这件事让他明白，只要坚持，就一定能学会。",
        "translation": "When Xiao Ming was in Grade Three, his father taught him to ride a bicycle. At first he could not keep his balance and toppled after a few steps, bruising his knee. His father held the saddle from behind, telling him to look ahead and pedal steadily. After more than a week of practice, Xiao Ming could ride on his own and happily circled the path several times. He learned that as long as you keep trying, you will eventually learn.",
        "vocab": [
            {"term": "平衡", "pos": "名词", "meaning": "保持平稳的状态。", "note": "掌握平衡。", "example": "他总是掌握不好平衡。"},
            {"term": "车座", "pos": "名词", "meaning": "自行车上供人骑坐的部位。", "note": "扶着车座。", "example": "爸爸在后面扶着车座。"},
            {"term": "坚持", "pos": "动词", "meaning": "持续不放弃。", "note": "坚持练习。", "example": "只要坚持，就一定能学会。"},
        ],
        "analysis": [
            {"sentence": "通过这件事，他明白了做事情只要坚持，就一定能学会。", "structure": "条件复句：由经历得出只要坚持就能学会的道理。", "translation": "Through this he learned that persistence leads to learning.", "note": "车座=saddle。"}
        ],
    },
    "mhk3-l289": {
        "title": "MHK三级听力复述练习：坚持晨跑",
        "tags": ["健康运动", "复述"],
        "passage_title": "每天晨跑",
        "text": "为了锻炼身体，小明坚持每天早晨六点起床跑步。起初他跑两圈就气喘吁吁，腿也发酸。后来在同学的陪伴下，他逐渐增加了距离，速度也快了一些。经过一个多月的坚持，他的身体比以前结实，上课也更有精神。小明说，晨跑不仅让他更健康，还磨炼了自己的意志。他打算一直把这个好习惯保持下去。",
        "ans": "为锻炼身体，小明坚持每天早晨六点起床跑步。起初跑两圈就气喘吁吁、腿发酸，后来在同学陪伴下逐渐增加距离、加快速度。一个多月后，他身体更结实，上课也更有精神。小明说晨跑不仅让他更健康，还磨炼了意志，打算一直保持这个好习惯。",
        "translation": "To keep fit, Xiao Ming kept getting up at six every morning to run. At first he was out of breath and his legs ached after two laps. Later, with a classmate's company, he gradually increased the distance and speed. After over a month, he grew fitter and more attentive in class. He says morning running not only made him healthier but also strengthened his will, and he plans to keep this good habit.",
        "vocab": [
            {"term": "气喘吁吁", "pos": "形容词", "meaning": "呼吸急促的样子。", "note": "跑得气喘吁吁。", "example": "他跑两圈就气喘吁吁。"},
            {"term": "磨炼", "pos": "动词", "meaning": "在实践中锻炼意志。", "note": "磨炼意志。", "example": "还磨炼了自己的意志。"},
            {"term": "意志", "pos": "名词", "meaning": "决定坚持的心理素质。", "note": "坚强的意志。", "example": "还磨炼了自己的意志。"},
        ],
        "analysis": [
            {"sentence": "经过一个多月的坚持，他的身体比以前结实，上课也更有精神。", "structure": "因果复句：先写坚持的时间，再写身体与精神两方面的变化。", "translation": "After a month of persistence, he grew fitter and more attentive in class.", "note": "磨炼=strengthen。"}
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
            "file": fn, "level": "mhk3", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
