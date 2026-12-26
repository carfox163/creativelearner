# -*- coding: utf-8 -*-
"""生成 tem8 summary 概括题补量 5 套（l297-l301），落盘并同步 index.json。本地攒批。"""
import json, os

BASE = "app/AALTS-QB/data"

BOOKS = {
    "tem8-l297": {
        "title": "TEM8 Listening Summary: Language and Society",
        "tags": ["language", "summary"],
        "passage_title": "Speech as a Social Signal",
        "text": "The way people speak does more than carry information; it also signals which group they belong to. A speaker may shift register between family, workplace and public address, choosing words and pronunciation that suit the setting. Certain accents or forms carry social prestige, while others are stigmatized despite being grammatically complete. Such judgments are not about the language itself, but about attitudes society attaches to it. Speakers are often unaware of these patterns until their speech is examined, and some adjust their usage to gain acceptance. Linguistics studies variation without ranking one form as better, observing how language both reflects and reproduces social divisions.",
        "translation": [
            "人们说话的方式不止传递信息，还标示其所属群体。说话者会在家庭、职场和公开场合之间切换语域，选用适合场合的词语和读音。有些口音或形式带有社会声望，另一些尽管语法完整却被污名化。这类判断与语言本身无关，而是社会附加其上的态度。说话者往往意识不到这些模式，直到自己的言语被审视，有人便调整用法以获得接纳。语言学研究语言差异而不评判高下，观察语言如何既反映社会分层、又使之延续。",
        ],
        "ans": "Speech carries information but also signals group belonging. Speakers shift register between family, workplace and public address, choosing suitable words and pronunciation. Some accents carry prestige while others are stigmatized despite being grammatical; these judgments reflect social attitudes, not the language itself. Speakers may adjust usage to gain acceptance. Linguistics studies variation without ranking forms, showing how language reflects and reproduces social divisions.",
        "q": "Summarize how speech functions as a social signal in 50-70 words.",
        "explain": "Cover group signal, register shift, prestige/stigma, social attitudes, adjustment and linguistic viewpoint.",
        "vocab": [
            {"term": "register", "pos": "n.", "meaning": "语域；语体。", "note": "语用学概念。", "example": "Shift register."},
            {"term": "prestige", "pos": "n.", "meaning": "声望；威望。", "note": "形容词 prestigious。", "example": "Social prestige."},
            {"term": "variation", "pos": "n.", "meaning": "变异；差异。", "note": "动词 vary。", "example": "Studies variation."},
        ],
        "analysis": [
            {"sentence": "Linguistics studies variation without ranking one form as better, observing how language both reflects and reproduces social divisions.", "structure": "伴随状语：不排高下，观察语言的社会作用。", "translation": "语言学研究差异，不排高下。", "note": "register=语域。"}
        ],
    },
    "tem8-l298": {
        "title": "TEM8 Listening Summary: Limits of Translation",
        "tags": ["translation", "summary"],
        "passage_title": "What the Translator Cannot Carry Over",
        "text": "A translator strives to preserve the source text's meaning, tone and rhythm, yet perfect fidelity is rarely reachable. Each language orders ideas in its own sequence and rests on images its readers may not share. A nuance that sounds natural in the original may appear flat or awkward once rendered in another language. The translator must therefore choose between literal accuracy and readability, often rebuilding sentences so the target reader reacts as the original audience did. Cultural references, wordplay and metre are the hardest cases, because their effect depends on shared background. The final version respects the source while speaking naturally in the receiving language, rather than copying its syntax word for word.",
        "translation": [
            "译者力求保留源文本的意义、语气和节奏，却几乎无法达到完全忠实。每种语言按自身顺序组织思想，并借助读者未必共有的意象。原文中自然的细微含义，译成另一种语言后可能显得平淡或生硬。因此译者必须在字面准确与可读性之间取舍，常常重构句子，使目标读者获得原读者那样的反应。文化典故、文字游戏和格律是最难处理的，因为其效果依赖共同背景。译文尊重源文，又在接受语中自然表达，而非逐词复制句法。",
        ],
        "ans": "The translator preserves meaning, tone and rhythm, yet perfect fidelity is rarely reachable. Languages order ideas differently and rely on shared images; a natural nuance may become flat or awkward in translation. The translator chooses between literal accuracy and readability, often rebuilding sentences for the target reader. Cultural references, wordplay and metre are hardest. A good version respects the source yet speaks naturally in the receiving language instead of copying syntax word for word.",
        "q": "Summarize the limits and choices of translation in 50-70 words.",
        "explain": "Cover fidelity limit, structural/cultural difference, nuance loss, accuracy vs readability, hard items and natural style.",
        "vocab": [
            {"term": "fidelity", "pos": "n.", "meaning": "忠实；保真。", "note": "形容词 faithful。", "example": "Perfect fidelity."},
            {"term": "nuance", "pos": "n.", "meaning": "细微差别。", "note": "复数 nuances。", "example": "A nuance that sounds natural."},
            {"term": "syntax", "pos": "n.", "meaning": "句法；语句结构。", "note": "形容词 syntactic。", "example": "Copying its syntax."},
        ],
        "analysis": [
            {"sentence": "The final version respects the source while speaking naturally in the receiving language, rather than copying its syntax word for word.", "structure": "对照句：尊重源文与自然表达，排除逐词复制。", "translation": "译文尊重源文又自然，不逐词复制。", "note": "fidelity=忠实。"}
        ],
    },
    "tem8-l299": {
        "title": "TEM8 Listening Summary: Reading Long Texts",
        "tags": ["education", "summary"],
        "passage_title": "Following a Long Argument",
        "text": "Reading a long argumentative text requires more than decoding separate sentences. The reader must track the main claim, notice how each paragraph supports it, and keep the overall structure in view. Headings, transitions and repeated key terms help mark the route through the piece. When a section seems difficult, pausing to restate its point in one's own words prevents the reader from drifting ahead without understanding. Retelling the argument afterwards, either aloud or in notes, reveals gaps in recall. Steady practice trains the reader to hold several stages at once, so that the conclusion can be judged against the evidence that leads to it.",
        "translation": [
            "阅读长篇议论文章，需要的不止是读懂单句。读者要追踪主要论断，留意每段如何支撑它，并把握整体结构。标题、过渡词和重复出现的关键词标示行文脉络。遇到难懂的段落，停下来用自己的话复述要点，能防止一知半解地往下读。事后口头或用笔记复述论证，能暴露出记忆上的缺口。持续练习使读者能同时把握多个环节，从而依据通向结论的证据来评判结论。",
        ],
        "ans": "Reading a long argumentative text means more than decoding sentences. The reader tracks the main claim, sees how each paragraph supports it and keeps the structure in view. Headings, transitions and key terms mark the route; restating a difficult section in one's own words prevents drifting ahead. Retelling the argument afterwards exposes recall gaps. Practice trains the reader to hold several stages at once, judging the conclusion against the evidence that leads to it.",
        "q": "Summarize how to follow a long argumentative text in 50-70 words.",
        "explain": "Cover main claim, structure, signposting, restating difficult parts, recall gaps and practice.",
        "vocab": [
            {"term": "argument", "pos": "n.", "meaning": "论证；论点。", "note": "复数 arguments。", "example": "A long argumentative text."},
            {"term": "transition", "pos": "n.", "meaning": "过渡；衔接。", "note": "动词 transition。", "example": "Headings and transitions."},
            {"term": "recall", "pos": "n.", "meaning": "回忆；记忆。", "note": "也可作动词。", "example": "Gaps in recall."},
        ],
        "analysis": [
            {"sentence": "Steady practice trains the reader to hold several stages at once, so that the conclusion can be judged against the evidence that leads to it.", "structure": "结果复合句：练习带来同时把握环节的能力。", "translation": "练习使读者把握各环节，据证评判结论。", "note": "argument=论证。"}
        ],
    },
    "tem8-l300": {
        "title": "TEM8 Listening Summary: Sustainable Cities",
        "tags": ["environment", "summary"],
        "passage_title": "Reducing Urban Waste",
        "text": "A sustainable city tries to cut waste in energy, water and materials rather than expand endlessly. Efficient buildings and public transport reduce reliance on fossil fuels, while separated recycling keeps useful materials out of landfills. Gardens and green roofs soften heat, filter rainwater and give residents a place to rest. Planners also watch how resources are distributed, so that poorer districts are not left without parks or safe streets. Individual habits matter too: reusing, repairing and avoiding over-packaged goods lower household waste. Lasting change depends less on single campaigns than on stable rules, trained staff and public understanding of why conservation matters.",
        "translation": [
            "可持续城市努力减少能源、水和材料的浪费，而非无限扩张。节能建筑和公共交通降低对化石燃料的依赖，分类回收则让可用材料免于填埋。花园和屋顶绿化缓解暑热、过滤雨水，也为居民提供休息之处。规划者还关注资源分配，避免贫困街区缺少公园或安全街道。个人习惯同样重要：重复使用、修理利用、避免过度包装商品，可减少家庭垃圾。持久改变与其说依赖单次活动，不如说依赖稳定规则、训练有素的人员，以及公众对节约意义的理解。",
        ],
        "ans": "A sustainable city cuts waste in energy, water and materials instead of expanding endlessly. Efficient buildings and public transport reduce fossil-fuel reliance, while separated recycling keeps materials out of landfills. Gardens and green roofs cool the city, filter rainwater and offer rest. Planners must distribute resources fairly, so poorer districts keep parks and safe streets. Reusing, repairing and avoiding over-packaging help at home; lasting change needs stable rules, trained staff and public understanding.",
        "q": "Summarize how a city can reduce waste sustainably in 50-70 words.",
        "explain": "Cover resource reduction, transport/building, recycling, green space, fair distribution, personal habits and durable conditions.",
        "vocab": [
            {"term": "sustainable", "pos": "adj.", "meaning": "可持续的。", "note": "名词 sustainability。", "example": "A sustainable city."},
            {"term": "resource", "pos": "n.", "meaning": "资源。", "note": "复数 resources。", "example": "How resources are distributed."},
            {"term": "conservation", "pos": "n.", "meaning": "节约；保护。", "note": "动词 conserve。", "example": "Why conservation matters."},
        ],
        "analysis": [
            {"sentence": "Lasting change depends less on single campaigns than on stable rules, trained staff and public understanding of why conservation matters.", "structure": "比较结构：less on...than on... 说明持久改变的条件。", "translation": "持久改变靠规则、人员与公众理解。", "note": "resource=资源。"}
        ],
    },
    "tem8-l301": {
        "title": "TEM8 Listening Summary: Verifying Online News",
        "tags": ["media", "summary"],
        "passage_title": "Checking a Story Before Sharing",
        "text": "Online rumors spread faster than verified reporting, and a striking headline may be forwarded before its claim is checked. A careful reader first asks who published the piece and whether the source has a record of accuracy. Figures and quotations should be traced to an original report, not repeated through several reposts. Images or videos may be old, taken from another event, or edited to mislead. When a story lacks named sources or mixes fact with opinion, the reader should hold back before sharing. Verifying a claim across independent outlets, rather than trusting a single feed, is the basic habit behind reliable reading.",
        "translation": [
            "网络谣言比经核实的报道传播得更快，醒目标题可能在论断尚未核查前就被转发。谨慎的读者先问是谁发布的、该来源是否有准确记录。数据和引语应追溯到原始报道，而非经多次转发重复。图片或视频可能陈旧、取自另一事件，或经编辑误导。当报道缺少具名来源、把事实与观点混在一起时，读者在转发前应先按住不发。跨多个独立渠道核实论断，而不是只信单一信息流，是可靠阅读的基本习惯。",
        ],
        "ans": "Online rumors spread faster than verified reporting, and a striking headline may be forwarded unchecked. A careful reader asks who published it and whether the source is accurate; figures and quotations are traced to an original report, not repeated through reposts. Images and videos may be old, misused or edited. With unnamed sources or mixed fact and opinion, the reader holds back. Verifying a claim across independent outlets, not one feed, is the basic reliable reading habit.",
        "q": "Summarize how to verify an online story before sharing in 50-70 words.",
        "explain": "Cover rumor speed, source check, trace figures/quotes, media inspection, caution signs and cross-outlet verification.",
        "vocab": [
            {"term": "rumor", "pos": "n.", "meaning": "谣言；传言。", "note": "复数 rumors。", "example": "Online rumors spread."},
            {"term": "source", "pos": "n.", "meaning": "来源；出处。", "note": "复数 sources。", "example": "Who published the piece."},
            {"term": "verify", "pos": "v.", "meaning": "核实；查证。", "note": "名词 verification。", "example": "Verifying a claim."},
        ],
        "analysis": [
            {"sentence": "Verifying a claim across independent outlets, rather than trusting a single feed, is the basic habit behind reliable reading.", "structure": "动名词主语 + 插入对照：跨渠道核实为基本习惯。", "translation": "跨独立渠道核实，是可靠阅读习惯。", "note": "rumor=谣言。"}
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
                "id": fid, "level": "tem8", "lang": "en",
                "title": b["title"], "source": "自编练习",
                "tags": b["tags"], "year": "",
                "note": "按 AALTS-QB 导入规范自编生成，经校验脚本核对。",
            },
            "passages": [{
                "type": "summary", "title": b["passage_title"], "text": b["text"],
                "words": [], "answers": [],
                "quiz": [{
                    "q": b["q"], "score": 0,
                    "explain": b["explain"],
                    "type": "summary", "ans": b["ans"], "options": [],
                }],
                "translation": b["translation"],
                "vocab": b["vocab"], "analysis": b["analysis"],
            }],
        }
        json.dump(doc, open(os.path.join(BASE, fn), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        new_items.append({
            "file": fn, "level": "tem8", "type": "summary",
            "title": b["title"], "tags": b["tags"], "count": 1, "source": "自编练习",
        })
    idx["items"].extend(new_items)
    json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("生成:", [x["file"] for x in new_items])

if __name__ == "__main__":
    main()
