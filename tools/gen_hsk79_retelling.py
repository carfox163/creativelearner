# -*- coding: utf-8 -*-
"""生成 hsk7_9 retelling 补量 5 套（l287-l291），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "hsk7_9-l287": {
        "title": "HSK七—九级听力复述练习：学术会议发言",
        "tags": ["学术交流", "复述"],
        "passage_title": "第一次参加学术会议",
        "text": "研究生二年级，林薇第一次随导师参加全国性学术会议。她提交的论文围绕方言词汇的演变展开，会前反复修改了讲稿和演示文稿。轮到她发言时，会场坐满了同行，她起初有些紧张，语速偏快。讲完后有专家提问，指出她样本选取上的一处局限，建议她扩大调查范围。林薇认真记下意见，会后又与几位研究者交换了联系方式。她感到，会议的价值不只在于汇报成果，更在于听取不同意见、了解前沿研究。这次经历让她对后续的研究方向有了更清晰的规划。",
        "ans": "研二的林薇第一次随导师参加全国学术会议，论文围绕方言词汇演变，会前反复修改讲稿和文稿。发言时起初紧张、语速偏快；讲完后有专家指出样本选取的局限，建议扩大调查范围。她记下意见，会后与研究者交换联系方式。她认为会议价值不只在汇报成果，更在听取意见、了解前沿；这次经历让她对后续研究方向有了更清晰的规划。",
        "translation": "In her second year of graduate study, Lin Wei attended a national academic conference with her advisor for the first time. Her paper examined the evolution of dialect vocabulary, and she revised her script and slides repeatedly before the event. When her turn came, the hall was full of peers; she was nervous at first and spoke quickly. Afterward, an expert questioned a limitation in her sample selection and suggested widening the survey. Lin Wei noted the advice carefully and exchanged contacts with several researchers after the session. She felt the conference mattered not only for presenting findings but also for hearing different views and learning the frontier. The experience gave her a clearer plan for future research.",
        "vocab": [
            {"term": "学术会议", "pos": "名词", "meaning": "学者交流研究成果的会议。", "note": "参加学术会议。", "example": "第一次随导师参加全国性学术会议。"},
            {"term": "样本", "pos": "名词", "meaning": "供研究抽取的代表性材料。", "note": "样本选取。", "example": "样本选取上的一处局限。"},
            {"term": "前沿", "pos": "名词", "meaning": "研究的最前进步伐。", "note": "了解前沿。", "example": "了解前沿研究。"},
        ],
        "analysis": [
            {"sentence": "她感到，会议的价值不只在于汇报成果，更在于听取不同意见、了解前沿研究。", "structure": "递进复句：汇报成果之外，更强调交流与前沿。", "translation": "The conference mattered for views and the frontier, not only presentations.", "note": "样本=sample。"}
        ],
    },
    "hsk7_9-l288": {
        "title": "HSK七—九级听力复述练习：古籍修复",
        "tags": ["传统文化", "复述"],
        "passage_title": "跟着师傅修复古籍",
        "text": "暑假里，周宁在图书馆的古籍修复室做志愿者。他的任务是协助师傅整理破损的旧书：先清除书页上的污渍，再按纸张纤维方向补好破洞，最后装订成册。起初他手抖得厉害，补出的纸边总是不齐，几次返工之后才渐渐掌握力道。带他的师傅说，古籍修复讲究“不遇良工，宁存故物”，能不补的地方尽量保留原样。周宁翻看着泛黄的旧纸，想象前人读过这些书页的模样，慢慢体会到这份工作的耐心与分量。活动结束时，他独立完成了一册残卷的初步修整，也理解了文物保护中尊重原貌的原则。",
        "ans": "暑假周宁在图书馆古籍修复室做志愿者，协助师傅整理破损旧书：去污、按纤维方向补洞、装订成册。起初手抖、纸边不齐，几次返工后才掌握力道。师傅讲修复讲究“不遇良工，宁存故物”，能不补尽量保留原样。周宁看着泛黄旧纸，体会到工作的耐心与分量；结束时独立完成一册残卷初步修整，也理解了文物保护尊重原貌的原则。",
        "translation": "During summer vacation, Zhou Ning volunteered in the library's ancient book restoration room. His job was to help repair damaged old books: clean stains, mend tears along the paper grain, then bind the volumes. At first his hand shook and the patched edges were uneven; after several reworks he gradually mastered the pressure. His master said restoration follows the rule that without a skilled craftsman one preserves the original, leaving as much untouched as possible. Looking at the yellowed paper, Zhou Ning imagined earlier readers and gradually felt the patience and weight of the work. By the end, he had finished a preliminary repair of one damaged volume and grasped the principle of preserving original state in heritage conservation.",
        "vocab": [
            {"term": "古籍修复", "pos": "名词", "meaning": "修补保护古旧书籍的工作。", "note": "古籍修复室。", "example": "图书馆的古籍修复室做志愿者。"},
            {"term": "纤维", "pos": "名词", "meaning": "纸张的细小丝状物。", "note": "纸张纤维。", "example": "按纸张纤维方向补好破洞。"},
            {"term": "原貌", "pos": "名词", "meaning": "原来的面貌状态。", "note": "尊重原貌。", "example": "尊重原貌的原则。"},
        ],
        "analysis": [
            {"sentence": "带他的师傅说，古籍修复讲究“不遇良工，宁存故物”，能不补的地方尽量保留原样。", "structure": "引用句：以古训说明修复尊重原貌的原则。", "translation": "Restoration preserves the original rather than over-mending.", "note": "原貌=original state。"}
        ],
    },
    "hsk7_9-l289": {
        "title": "HSK七—九级听力复述练习：乡村支教",
        "tags": ["教育志愿", "复述"],
        "passage_title": "到山区学校支教",
        "text": "大学毕业后，陈曦报名参加了为期一年的山区支教。她被安排到一所乡镇小学，承担三年级的语文和英语课。学校教具有限，她便利用课余时间制作卡片和挂图，尽量把课堂讲得生动。起初山里的孩子腼腆内向，回答问题声音很小，陈曦便多鼓励、少批评，慢慢课堂气氛活跃起来。一年下来，她和学生建立了深厚的感情，也看到了乡村教育在师资和资源上的难处。离开时，孩子们送她手绘的卡片。陈曦说，这段经历让她明白，教育改变的不只是成绩，还有孩子看待世界的眼光。",
        "ans": "大学毕业后陈曦参加一年山区支教，在乡镇小学教三年级语文和英语。教具有限，她课余制作卡片挂图把课讲生动；起初孩子腼腆、回答声小，她多鼓励少批评，课堂逐渐活跃。一年下来她与学生感情深厚，也看到乡村教育在师资资源上的难处。离开时孩子送手绘卡片，她认为教育改变的不只是成绩，还有孩子看世界的眼光。",
        "translation": "After graduation, Chen Xi signed up for a one-year rural teaching posting. She was assigned to a township primary school, teaching Chinese and English to grade three. With limited materials, she made cards and charts after class to liven lessons. At first the shy children spoke softly, so she encouraged more and criticized less, and the classroom gradually warmed up. Over the year she bonded deeply with the students and saw the difficulties rural education faces in teachers and resources. On leaving, the children gave her hand-drawn cards. She said the experience showed education changes not only grades but also how children see the world.",
        "vocab": [
            {"term": "支教", "pos": "动词", "meaning": "到偏远地区任教支援教育。", "note": "山区支教。", "example": "参加了为期一年的山区支教。"},
            {"term": "教具", "pos": "名词", "meaning": "教学用的器具材料。", "note": "教具有限。", "example": "学校教具有限。"},
            {"term": "师资", "pos": "名词", "meaning": "教师队伍与力量。", "note": "师资不足。", "example": "乡村教育在师资和资源上的难处。"},
        ],
        "analysis": [
            {"sentence": "这段经历让她明白，教育改变的不只是成绩，还有孩子看待世界的眼光。", "structure": "递进复句：成绩之外，更突出视野的改变。", "translation": "Education changes grades and children's outlook alike.", "note": "师资=teaching staff。"}
        ],
    },
    "hsk7_9-l290": {
        "title": "HSK七—九级听力复述练习：创业受挫",
        "tags": ["创业实践", "复述"],
        "passage_title": "一次失败的校园创业",
        "text": "研究生毕业后，赵磊和两位同学合伙做起了校园二手教材的回收转卖。他们先做了市场调研，估算了需求量和周转资金，再分头联系卖家和买家。开业头一个月，货源比预期充足，但定价偏高、宣传不足，成交并不理想。第二个学期，他们调整策略，降低利润、搭配附赠笔记，并在社团群里推广，销量有所回升。不过资金周转偏紧，加上考试季大家无心买书，项目最终没能维持下去。赵磊复盘后认为，自己低估了市场波动和运营成本，但也积累了谈合作、做推广的实际经验，为以后的项目打下了基础。",
        "ans": "研毕业后赵磊和同学合伙做校园二手教材回收转卖，先调研需求与资金，再分头联系买卖双方。头个月货源充足，但定价偏高、宣传不足，成交不理想；第二学期降价、附赠笔记、社团群推广，销量回升。因资金周转紧、考试季无心买书，项目最终未能维持。赵磊复盘认为低估了市场波动和运营成本，但积累了谈合作、做推广的经验，为以后打下基础。",
        "translation": "After graduate school, Zhao Lei and two classmates started reselling second-hand textbooks on campus. They surveyed the market, estimated demand and working capital, then split up to contact sellers and buyers. In the first month supply was ample, but high prices and weak promotion made sales poor. The next term they lowered margins, bundled notes and promoted through club groups, and sales recovered. Yet tight cash flow and an exam season when students had little interest in buying books ended the project. Reviewing it, Zhao Lei felt he had underestimated market swings and operating costs, but had gained practical experience in partnerships and promotion that would help future ventures.",
        "vocab": [
            {"term": "合伙", "pos": "动词", "meaning": "几人共同出资经营。", "note": "合伙创业。", "example": "和两位同学合伙做起了。"},
            {"term": "周转资金", "pos": "名词", "meaning": "维持经营流转的资金。", "note": "周转资金。", "example": "估算了需求量和周转资金。"},
            {"term": "复盘", "pos": "动词", "meaning": "事后回顾总结。", "note": "项目复盘。", "example": "赵磊复盘后认为。"},
        ],
        "analysis": [
            {"sentence": "赵磊复盘后认为，自己低估了市场波动和运营成本，但也积累了谈合作、做推广的实际经验，为以后的项目打下了基础。", "structure": "转折复句：承认不足，同时肯定经验积累。", "translation": "Despite the setback, he gained partnership and promotion experience.", "note": "复盘=review。"}
        ],
    },
    "hsk7_9-l291": {
        "title": "HSK七—九级听力复述练习：生态考察",
        "tags": ["生态调研", "复述"],
        "passage_title": "湿地保护考察",
        "text": "春季，环境专业的一支考察队进入郊外湿地，调查候鸟栖息与水质情况。队员们沿划定的样线步行，记录鸟类种类、数量和植被分布，同时采集水样带回实验室检测。考察途中，带队老师指出，湿地不仅为候鸟提供栖息地，还能调节水量、净化水质，是城市周边重要的生态缓冲带。队员们也观察到部分滩涂被侵占、垃圾散落的问题，便拍照记录并整理成报告。返程路上，队长提醒大家，生态保护需要长期监测，单次考察只能反映一时的状况。这次调研让同学们把课本上的生态知识落到了真实的野外现场。",
        "ans": "春季环境专业考察队进入郊外湿地，调查候鸟栖息与水质，沿样线记录鸟类种类数量、植被分布，采集水样回实验室检测。带队老师讲解湿地为候鸟提供栖息地，还能调节水量、净化水质，是重要生态缓冲带。队员观察到部分滩涂被侵占、垃圾散落，拍照记录整理成报告。队长提醒生态保护需长期监测，单次考察只反映一时状况；这次调研让同学们把课本生态知识落到真实野外现场。",
        "translation": "In spring, an environmental science survey team entered a suburban wetland to study migratory birds and water quality. Walking along set transects, they recorded bird species, counts and vegetation distribution, and collected water samples for lab testing. The team leader explained that wetlands not only host migratory birds but also regulate water volume and purify water, serving as an important ecological buffer around the city. The members observed some mudflats encroached and litter scattered, so they photographed and documented these in a report. On the way back, the leader reminded them that conservation needs long-term monitoring, and a single survey reflects only a snapshot. The fieldwork let students apply textbook ecology to a real outdoor site.",
        "vocab": [
            {"term": "候鸟", "pos": "名词", "meaning": "随季节迁徙的鸟类。", "note": "候鸟栖息。", "example": "调查候鸟栖息与水质情况。"},
            {"term": "缓冲带", "pos": "名词", "meaning": "起缓冲保护作用的地带。", "note": "生态缓冲带。", "example": "重要的生态缓冲带。"},
            {"term": "监测", "pos": "动词", "meaning": "持续观测记录。", "note": "长期监测。", "example": "生态保护需要长期监测。"},
        ],
        "analysis": [
            {"sentence": "湿地不仅为候鸟提供栖息地，还能调节水量、净化水质，是城市周边重要的生态缓冲带。", "structure": "递进复句：栖息之外，并列讲调水、净化两项生态功能。", "translation": "Wetlands host birds and buffer the city by regulating and purifying water.", "note": "缓冲带=buffer。"}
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
        tr = b["translation"] if isinstance(b["translation"], list) else [b["translation"]]
        assert len(tr) == n_seg, f"{fn} 译文段数不符"
        doc = {
            "meta": {
                "id": fid, "level": "hsk7_9", "lang": "zh",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "retelling", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": "请用自己的话复述这段故事（约80-100字）。", "score": 0,
                    "explain": "起因、经过、结果信息点齐全，语句通顺即可。",
                    "type": "retelling", "ans": b["ans"], "options": [],
                }],
                "translation": tr,
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "hsk7_9", "type": "retelling",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
