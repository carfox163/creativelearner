# -*- coding: utf-8 -*-
"""生成 hsk7_9 summary 概括题补量 5 套（l297-l301），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "hsk7_9-l297": {
        "title": "HSK七—九级听力「概括题」练习：城市更新",
        "tags": ["城市发展", "概括"],
        "passage_title": "旧城更新与历史保护",
        "text": "M: 咱们这片老街区最近拆迁消息传得挺多，你怎么看？\nW: 更新是必要的，但不能把老房子一概拆掉，街区的风貌也是城市记忆。\nM: 那居住条件的改善和历史保护怎么兼顾？\nW: 可以保留建筑外观，内部加装水电和取暖设施，让居民住得舒适。\n城市更新并非简单的拆旧建新，而是在改善居住条件的同时延续城市文脉。不少旧城片区面临房屋老化、配套不足的问题，需要加固结构、改造管线、增设无障碍设施。规划中应梳理有价值的历史建筑和街巷格局，避免大拆大建。对具备代表性的院落与老店，采取修缮、活化利用的方式，引入社区服务、文化展示等功能。更新过程中还应听取居民意见，保留原有的邻里关系。兼顾居住质量与历史风貌的更新，才能让城市既有现代功能，也有可辨识的文化身份。",
        "ans": "城市更新不是拆旧建新，而是改善居住条件同时延续文脉。旧城片区房屋老化、配套不足，需加固结构、改造管线、增设无障碍设施；规划应梳理有价值的历史建筑与街巷格局，避免大拆大建，对代表性院落老店修缮活化，引入社区服务与文化展示。更新中听取居民意见、保留邻里关系。兼顾居住质量与历史风貌，城市才有现代功能和可辨识的文化身份。",
        "q": "用80-100字概括旧城更新的原则与做法。",
        "explain": "列出5-7个信息点：非拆旧建新、居住改造、历史梳理、修缮活化、居民参与、风貌与功能兼顾。",
        "translation": [
            "M: There are many rumors about demolition in this old district; what do you think?",
            "W: Renewal is necessary, but old buildings should not all be torn down; the street character is also urban memory.",
            "M: How to balance better living conditions with heritage protection?",
            "W: Keep the exterior while upgrading water, power and heating inside, so residents live comfortably.",
            "Urban renewal is not simple demolition and rebuilding, but continuing the city's cultural fabric while improving living conditions. Many old districts face aging housing and poor amenities, requiring structural reinforcement, utility upgrades and barrier-free access. Planning should identify valuable historic buildings and street layouts, avoiding wholesale demolition. Representative courtyards and old shops are repaired and revitalized for community services and cultural display. Residents should be heard, and original neighborhood ties preserved. Renewal that balances living quality and historic character gives the city modern function and a recognizable cultural identity.",
        ],
        "vocab": [
            {"term": "城市更新", "pos": "名词", "meaning": "对旧城片区改造提升的过程。", "note": "城市更新。", "example": "城市更新并非简单的拆旧建新。"},
            {"term": "文脉", "pos": "名词", "meaning": "延续的文化脉络。", "note": "延续城市文脉。", "example": "延续城市文脉。"},
            {"term": "活化利用", "pos": "动词", "meaning": "使旧建筑重新发挥用途。", "note": "修缮活化利用。", "example": "修缮、活化利用的方式。"},
        ],
        "analysis": [
            {"sentence": "兼顾居住质量与历史风貌的更新，才能让城市既有现代功能，也有可辨识的文化身份。", "structure": "条件复句：兼顾两者是现代功能与文化身份的条件。", "translation": "Balancing comfort and character gives the city function and identity.", "note": "文脉=cultural fabric。"}
        ],
    },
    "hsk7_9-l298": {
        "title": "HSK七—九级听力「概括题」练习：数字时代阅读",
        "tags": ["阅读方式", "概括"],
        "passage_title": "碎片化阅读与深度阅读",
        "text": "M: 你现在主要用手机看内容，还是还会读纸质书？\nW: 手机用来浏览资讯，系统的书我还是会找纸质版或电子书精读。\nM: 碎片化阅读会不会让人失去耐心？\nW: 信息太碎确实容易浅尝辄止，需要留出整块时间做深度阅读。\n数字时代，信息获取渠道空前丰富，短内容更新很快，适合快速了解概貌。然而，碎片化浏览大多停留在标题和片段，难以形成连贯深入的认识。深度阅读要求读者集中注意力，沿作者的思路完整理解论证，在阅读中比较、质疑并形成判断。这并不排斥线上资源，而是把碎片化的材料作为线索，回到完整的文本中探究。读者可通过固定阅读时段、做笔记和复述要点来锻炼专注力。在信息过载的环境中，保留深度阅读的习惯，是抵御思维浅表化的重要方式。",
        "ans": "数字时代信息渠道丰富，短内容适合快速了解概貌；但碎片化浏览多停留标题片段，难以形成深入认识。深度阅读要求集中注意力，完整理解论证，在比较质疑中形成判断，同时可把线上碎片材料作为线索回到完整文本。读者可固定阅读时段、做笔记、复述要点锻炼专注。信息过载环境中保留深度阅读，是抵御思维浅表化的重要方式。",
        "q": "用80-100字概括碎片化阅读与深度阅读的关系及建议。",
        "explain": "列出5-7个信息点：碎片内容的作用、局限、深度阅读要求、线上资源定位、专注训练、抵御浅表化。",
        "translation": [
            "M: Do you read mostly on your phone, or still read paper books?",
            "W: I browse news on the phone, but read systematic books in paper or e-book carefully.",
            "M: Does fragmented reading erode patience?",
            "W: Too much fragmented input leads to shallow habits; we need blocks of time for deep reading.",
            "In the digital age information channels are abundant, and short content updates fast, good for quick overviews. Yet fragmented browsing mostly stays at titles and snippets, hard to form coherent deep understanding. Deep reading demands focused attention, following the author's argument fully, comparing, questioning and forming judgment. It does not reject online resources, but uses fragments as clues to return to complete texts. Readers can train focus with fixed reading times, notes and summaries. Keeping deep reading in an information-overloaded world is a key defense against superficial thinking.",
        ],
        "vocab": [
            {"term": "碎片化", "pos": "形容词", "meaning": "信息零散不成系统。", "note": "碎片化阅读。", "example": "碎片化浏览大多停留在标题和片段。"},
            {"term": "深度阅读", "pos": "名词", "meaning": "专注完整、深入理解的阅读。", "note": "深度阅读。", "example": "留出整块时间做深度阅读。"},
            {"term": "浅表化", "pos": "名词", "meaning": "认识停留表面、不深入。", "note": "思维浅表化。", "example": "抵御思维浅表化的重要方式。"},
        ],
        "analysis": [
            {"sentence": "深度阅读要求读者集中注意力，沿作者的思路完整理解论证，在阅读中比较、质疑并形成判断。", "structure": "承接并列：注意力、理解论证、比较质疑判断逐层推进。", "translation": "Deep reading follows the argument and builds judgment through comparison and questioning.", "note": "浅表化=superficiality。"}
        ],
    },
    "hsk7_9-l299": {
        "title": "HSK七—九级听力「概括题」练习：心理健康",
        "tags": ["心理健康", "概括"],
        "passage_title": "关注青年心理压力",
        "text": "M: 现在学生和年轻人抱怨压力大的好像比以前多了。\nW: 学业、就业和人际都可能带来压力，关键是要有疏通情绪的渠道。\nM: 压力积累到什么程度需要寻求专业帮助？\nW: 长期失眠、情绪低落、影响日常功能时，就不应硬扛，应及时咨询。\n心理健康与身体健康同样重要，长期处于压力之下会影响睡眠、注意力和情绪调节。压力来源因人而异，可能来自学业竞争、职业选择、家庭期待或人际关系。面对压力，首先要识别自身的情绪信号，避免把焦虑压抑下去。适度的运动、规律作息和稳定的社交支持有助于缓解紧张；合理拆分目标，也能减轻负担。当压力持续并影响生活时，应主动寻求心理咨询，把求助视为成熟的自我照顾。学校和单位可提供情绪疏导渠道，营造不讳言心理问题的氛围。重视心理状态，才能让人持久地应对学习与工作。",
        "ans": "心理健康与身体健康同等重要，长期压力影响睡眠、注意力和情绪调节。压力来源因人而异，包括学业竞争、职业选择、家庭期待和人际。首先要识别情绪信号、不压抑焦虑；适度运动、规律作息、稳定社交有助于缓解紧张，拆分目标减少负担。压力持续并影响生活时应主动求助心理咨询，求助是成熟的自我照顾。学校单位应提供疏导渠道，营造不讳言心理问题的氛围，重视心理状态才能持久应对学习工作。",
        "q": "用80-100字概括青年心理压力的表现、缓解与求助原则。",
        "explain": "列出5-7个信息点：压力影响、来源、识别信号、日常调节、专业求助、社会支持。",
        "translation": [
            "M: More students and young people seem to complain about stress than before.",
            "W: Study, employment and relationships can all cause it; the key is channels to release emotion.",
            "M: When should one seek professional help?",
            "W: With lasting insomnia, low mood or impaired daily function, one should not tough it out and should consult promptly.",
            "Mental health matters as much as physical health; prolonged stress affects sleep, attention and emotional regulation. Stress sources vary, from academic competition and career choice to family expectations and relationships. Facing stress, first recognize emotional signals instead of suppressing anxiety. Moderate exercise, regular routine and stable social support ease tension; splitting goals reduces the burden. When stress persists and affects life, seek counseling proactively, seeing help as mature self-care. Schools and workplaces can offer channels and a climate where mental issues are not stigmatized. Attending to mental state lets people cope with study and work over the long term.",
        ],
        "vocab": [
            {"term": "心理健康", "pos": "名词", "meaning": "心理状态良好、能适应生活。", "note": "关注心理健康。", "example": "心理健康与身体健康同样重要。"},
            {"term": "情绪调节", "pos": "名词", "meaning": "管理和调整情绪的能力。", "note": "情绪调节。", "example": "影响睡眠、注意力和情绪调节。"},
            {"term": "心理咨询", "pos": "名词", "meaning": "专业人员提供的心理辅导。", "note": "寻求心理咨询。", "example": "应主动寻求心理咨询。"},
        ],
        "analysis": [
            {"sentence": "当压力持续并影响生活时，应主动寻求心理咨询，把求助视为成熟的自我照顾。", "structure": "条件复句：持续影响生活是主动求助的条件。", "translation": "Seek counseling when stress persists; help is mature self-care.", "note": "心理咨询=counseling。"}
        ],
    },
    "hsk7_9-l300": {
        "title": "HSK七—九级听力「概括题」练习：文化遗产",
        "tags": ["遗产保护", "概括"],
        "passage_title": "非物质文化遗产传承",
        "text": "M: 传统手艺这些年进了不少展馆，年轻人感兴趣吗？\nW: 有一定热度，但多是体验式接触，真正拜师学艺的还不多。\nM: 非遗传承最大的难点在哪里？\nW: 传承人年龄偏大，技艺周期长，缺少稳定的年轻传承梯队。\n非物质文化遗产凝结着民族的生活智慧与审美，包括传统技艺、戏曲、民俗和口头文学。其保护不同于可移动文物，关键在于活态传承，依赖掌握技艺的人。当前不少项目面临传承人老龄化、学徒断层的问题，部分技艺因应用场景减少而逐渐淡出。保护应从记录整理入手，建档留存工艺流程与口述资料；同时推动非遗进校园、进社区，为年轻人提供接触和实践的机会。传承人也可结合当代生活改良作品，拓展消费与展示渠道。尊重技艺本真、兼顾时代创新，才能让非遗在现代社会延续生命力。",
        "ans": "非遗凝结民族生活智慧与审美，含技艺、戏曲、民俗、口头文学；保护关键在活态传承，依赖传承人。当前面临传承人老龄化、学徒断层、应用场景减少。保护应先记录建档，留存工艺与口述资料；推动非遗进校园进社区，提供接触实践机会；传承人结合当代改良作品、拓展渠道。尊重本真兼顾创新，才能让非遗在现代社会延续生命力。",
        "q": "用80-100字概括非遗传承的现状、难点与保护路径。",
        "explain": "列出5-7个信息点：内涵与活态传承、现状难点、记录建档、普及实践、创新拓展、本真与创新。",
        "translation": [
            "M: Traditional crafts have entered many exhibitions; are young people interested?",
            "W: Some interest, but mostly experiential; few really take apprenticeship.",
            "M: Where is the hardest part of intangible heritage inheritance?",
            "W: Inheritors are older, the craft cycle is long, and a stable young succession ladder is missing.",
            "Intangible heritage embodies a people's life wisdom and aesthetics, including crafts, opera, folk customs and oral literature. Unlike movable artifacts, its protection lies in living transmission, relying on those who master the craft. Many projects now face aging inheritors, a gap in apprentices and fading use scenarios. Protection begins with recording and archiving processes and oral accounts, while bringing heritage into schools and communities for contact and practice. Inheritors may adapt works to modern life and expand markets and display channels. Respecting the craft's essence while innovating for the times keeps it alive in modern society.",
        ],
        "vocab": [
            {"term": "非物质文化遗产", "pos": "名词", "meaning": "传统技艺民俗等活态文化遗产。", "note": "非遗保护。", "example": "非物质文化遗产凝结着民族的生活智慧与审美。"},
            {"term": "活态传承", "pos": "名词", "meaning": "靠传承人实践延续的传承方式。", "note": "活态传承。", "example": "关键在于活态传承。"},
            {"term": "梯队", "pos": "名词", "meaning": "分层接续的人才队伍。", "note": "传承梯队。", "example": "缺少稳定的年轻传承梯队。"},
        ],
        "analysis": [
            {"sentence": "尊重技艺本真、兼顾时代创新，才能让非遗在现代社会延续生命力。", "structure": "条件复句：本真与创新兼顾是延续生命力的条件。", "translation": "Respect the essence and innovate to keep heritage alive.", "note": "梯队=succession ladder。"}
        ],
    },
    "hsk7_9-l301": {
        "title": "HSK七—九级听力「概括题」练习：职业选择",
        "tags": ["职业规划", "概括"],
        "passage_title": "青年择业与长期发展",
        "text": "M: 毕业找工作，你更看重兴趣还是稳定？\nW: 短期看兴趣和能力匹配，长期还要看行业空间和个人成长。\nM: 是不是一定要挤热门行业？\nW: 热门行业竞争激烈，适合自己性格和积累的方向反而走得远。\n职业选择是青年阶段的重要决策，需要结合兴趣、能力、性格和外部机会综合判断。仅跟随热门或他人期待，容易在不适合的岗位上消耗精力。择业时可先了解自身的优势与短板，调研目标行业的需求、晋升路径和工作强度。第一份工作不必追求一步到位，它既是进入行业的起点，也是认识自身的过程。入职后应持续学习，积累可迁移的能力，在实践中调整方向。职业发展是长期过程，保持开放与自省，比一时的选择更能决定长期的成就。",
        "ans": "职业选择需结合兴趣、能力、性格与外部机会综合判断，仅追热门或他人期待容易在不适配岗位消耗精力。择业时了解自身优劣势，调研目标行业需求、晋升路径与工作强度；首份工作不必一步到位，是入行起点也是认识自身的过程。入职后持续学习、积累可迁移能力、在实践中调整方向。职业发展是长期过程，开放与自省比一时选择更决定长期成就。",
        "q": "用80-100字概括青年择业的考量要素与发展建议。",
        "explain": "列出5-7个信息点：综合判断、避免盲从、自我与行业调研、首份工作定位、持续积累、长期自省。",
        "translation": [
            "M: Job hunting after graduation, do you value interest or stability more?",
            "W: Short-term, interest and ability match; long-term, industry space and personal growth matter.",
            "M: Must one crowd into hot industries?",
            "W: Hot fields are fiercely competitive; directions fitting one's character and background go farther.",
            "Career choice is a key young-adult decision, balancing interest, ability, character and external opportunities. Following only trends or others' expectations easily drains energy in an unsuitable role. In choosing work, know your strengths and gaps, and research the target industry's demand, promotion path and workload. The first job need not be final; it is both an entry point and a way to know yourself. After joining, keep learning, build transferable skills and adjust direction in practice. Career development is long; staying open and self-reflective matters more than any single choice for long-term achievement.",
        ],
        "vocab": [
            {"term": "择业", "pos": "动词", "meaning": "选择职业方向。", "note": "青年择业。", "example": "青年择业与长期发展。"},
            {"term": "可迁移", "pos": "形容词", "meaning": "可跨岗位运用的。", "note": "可迁移能力。", "example": "积累可迁移的能力。"},
            {"term": "自省", "pos": "名词", "meaning": "自我反思检视。", "note": "保持自省。", "example": "保持开放与自省。"},
        ],
        "analysis": [
            {"sentence": "职业发展是长期过程，保持开放与自省，比一时的选择更能决定长期的成就。", "structure": "比较复句：开放自省与一时选择比较，突出长期心态。", "translation": "Openness and self-reflection matter more than a single choice.", "note": "可迁移=transferable。"}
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
            "file": fn, "level": "hsk7_9", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
