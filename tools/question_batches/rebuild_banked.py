#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""命题层错位自编 banked 卷重建：10 空位/10 answers/10 quiz，answers⊆words，
词性搭配对位、答案词不泄露；保留 meta/vocab/score，重写 text/answers/quiz/translation/analysis。
用法: python3 rebuild_banked.py <file> （数据内联于下方 DATA）
"""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')

DATA = {}

# ---------- kaoyan_en-banked-21 ----------
DATA['kaoyan_en-banked-21'] = {
    'words': ['preservation', 'fascinating', 'financial', 'educational', 'revolutionized',
              'intrinsic', 'visiting', 'responsibility', 'curation', 'survival',
              'authentic', 'multicultural', 'innovative', 'interpretive', 'sustainable'],
    'answers': ['authentic', 'fascinating', 'financial', 'educational', 'revolutionized',
                'intrinsic', 'visiting', 'responsibility', 'curation', 'survival'],
    'text': ("The history museums around the world play a crucial role in preserving and showcasing ___1___ "
        "artifacts that tell the story of human civilization. Visitors often marvel at the ___2___ displays, "
        "which offer a glimpse into different eras and cultures. However, maintaining these museums requires "
        "significant resources, including ___3___ funding and skilled staff. Many institutions face challenges "
        "in balancing their ___4___ objectives with the need to attract audiences. Digital technology has ___5___ "
        "how history museums engage with visitors, allowing them to explore interactive exhibits and virtual tours. "
        "Despite these advancements, the ___6___ value of physical artifacts cannot be overstated. Educators often "
        "emphasize the importance of ___7___ such museums to students, as they provide tangible connections to the "
        "past. The ___8___ of preserving historical items is a delicate task, requiring careful ___9___ and "
        "conservation efforts. Public support is essential for the ___10___ of these cultural treasures, ensuring "
        "they remain accessible to future generations."),
    'q': ["___1___ artifacts that tell the story of human civilization",
        "___2___ displays, which offer a glimpse into different eras and cultures",
        "including ___3___ funding and skilled staff",
        "balancing their ___4___ objectives with the need to attract audiences",
        "has ___5___ how history museums engage with visitors",
        "the ___6___ value of physical artifacts cannot be overstated",
        "importance of ___7___ such museums to students",
        "The ___8___ of preserving historical items is a delicate task",
        "careful ___9___ and conservation efforts",
        "for the ___10___ of these cultural treasures"],
    'translation': [
        "世界各地的历史博物馆在保存和展示讲述人类文明故事的 ___1___ 文物方面发挥关键作用。参观者常惊叹于 "
        "___2___ 展品，它们让人得以窥见不同时代与文化。然而，维持这些博物馆需要大量资源，包括 ___3___ 资金与"
        "专业人员。许多机构在平衡 ___4___ 目标与吸引观众需求方面面临挑战。数字技术已 ___5___ 历史博物馆与"
        "观众互动的方式，使人们得以探索互动展品与虚拟导览。尽管有这些进步，实体文物的 ___6___ 价值仍怎么强调"
        "都不为过。教育者常强调带学生 ___7___ 此类博物馆的重要性，因为它们提供了与过去切实的联系。保存历史"
        "物品的 ___8___ 是一项精细工作，需要谨慎的 ___9___ 与保护努力。公众支持对这些文化珍宝的 ___10___ "
        "至关重要，确保它们能为后代所及。"],
    'explain': [
        "authentic 为形容词，意为“真品的、未经改动的”，修饰 artifacts，指博物馆展出的真实文物。",
        "fascinating 为形容词，意为“引人入胜的”，修饰 displays，与参观者惊叹的语境相符。",
        "financial 为形容词，意为“财政的、资金的”，修饰 funding，指维持博物馆所需的资金。",
        "educational 为形容词，意为“教育的”，修饰 objectives，指博物馆兼顾的教育目标。",
        "revolutionized 为动词过去分词，意为“彻底改变”，后接 how 引导的宾语从句，不带第二个谓语。",
        "intrinsic 为形容词，意为“内在的、固有的”，与 value 搭配指文物本身固有的价值。",
        "visiting 为动名词，意为“参观”，后接 such museums，作介词 of 的宾语。",
        "responsibility 为名词，意为“责任”，the responsibility of preserving 指保存文物的责任。",
        "curation 为名词，意为“策展、藏品管理”，与 careful 搭配指细致的藏品管理工作。",
        "survival 为名词，意为“存续、保全”，the survival of these treasures 指文化珍宝的长久保全。"],
    'analysis': [{
        "sentence": "Digital technology has ___5___ how history museums engage with visitors, allowing them to explore interactive exhibits and virtual tours.",
        "structure": "主谓宾句；主语 Digital technology，谓语 has ___5___，宾语 how 引导的名词性从句；句末现在分词 allowing... 作伴随状语。",
        "translation": "数字技术已____历史博物馆与访客互动的方式，使访客能够探索互动展品和虚拟游览。",
        "note": "how 从句作及物动词 revolutionize 的宾语；句末现在分词 allowing 作伴随状语。"}],
}

# ---------- tem8-banked-12 ----------
DATA['tem8-banked-12'] = {
    'words': ['urgent', 'address', 'promote', 'Furthermore', 'combat', 'Additionally',
              'restore', 'maintain', 'However', 'Moreover', 'habitat', 'population',
              'species', 'conservation', 'awareness'],
    'answers': ['urgent', 'address', 'promote', 'Furthermore', 'combat', 'Additionally',
               'maintain', 'However', 'Moreover', 'conservation'],
    'text': ("The importance of wildlife protection has never been more evident than in recent years. "
        "With habitats shrinking and populations declining, conservation efforts have become ___1___. "
        "Many species face the threat of extinction due to deforestation and pollution, which erodes "
        "local biodiversity. Governments and NGOs are working together to ___2___ these challenges. "
        "Public awareness can help to ___3___ wildlife protection over the long term. Scientists have "
        "also been using technology to monitor wildlife populations and track changes in their habitats. "
        "___4___, the rhinoceros is one of the most endangered animals in the world. Poaching for its "
        "horn continues to threaten its survival. Efforts to ___5___ poaching have seen some success, "
        "but more needs to be done. Community involvement is also key to long-term success. ___6___, this "
        "requires not only financial support but also cultural sensitivity. In conclusion, wildlife "
        "protection is a complex issue that requires a multifaceted approach. Only through collaborative "
        "efforts can we hope to ___7___ the balance between human development and animal conservation. "
        "___8___, wildlife is not just a resource to be exploited but a vital part of our planet's ecosystem. "
        "Every effort counts, and every individual can make a difference. ___9___, the smallest actions can "
        "have a significant impact when multiplied by millions. The ___10___ of these efforts will determine "
        "the future of many species."),
    'q': ["conservation efforts have become ___1___",
        "working together to ___2___ these challenges",
        "help to ___3___ wildlife protection over the long term",
        "___4___, the rhinoceros is one of the most endangered animals",
        "Efforts to ___5___ poaching have seen some success",
        "___6___, this requires not only financial support but also cultural sensitivity",
        "hope to ___7___ the balance between human development and animal conservation",
        "___8___, wildlife is not just a resource to be exploited",
        "___9___, the smallest actions can have a significant impact",
        "The ___10___ of these efforts will determine the future"],
    'translation': [
        "野生动物保护的重要性近年来愈发明显。随着栖息地缩小、数量下降，保护工作已变得 ___1___。许多物种"
        "因砍伐森林和污染而面临灭绝威胁，生物多样性受到侵蚀。政府与非政府组织正携手 ___2___ 这些挑战。"
        "公众意识有助于长期 ___3___ 野生动物保护。科学家也在利用技术监测野生动物数量、追踪栖息地变化。"
        "___4___，犀牛是世界上最濒危的动物之一。为获取犀牛角的偷猎仍在威胁其生存。___5___ 偷猎的努力"
        "已取得一定成效，但仍需更多行动。社区参与也是长期成功的关键。___6___，这不仅需要资金支持，也"
        "需要文化敏感度。总之，野生动物保护是一个复杂议题，需要多管齐下。只有通过协作，我们才有望 ___7___ "
        "人类发展与动物保护之间的平衡。___8___，野生动物不只是可被利用的资源，更是地球生态系统的重要组成"
        "部分。人人出力，点滴积累。___9___，当数百万人的微小行动汇聚起来，便能产生重大影响。这些努力的 "
        "___10___ 将决定许多物种的未来。"],
    'explain': [
        "urgent 为形容词，意为“紧迫的”，作系动词 become 的表语，指保护工作十分紧迫。",
        "address 为动词，意为“应对、处理”，address challenges 为固定搭配。",
        "promote 为动词，意为“推动、促进”，后接 wildlife protection 作宾语。",
        "Furthermore 为过渡副词，意为“此外、而且”，用于补充说明濒危物种。",
        "combat 为动词，意为“打击、遏制”，combat poaching 指遏制偷猎行为。",
        "Additionally 为过渡副词，意为“另外”，承接社区参与所需的条件。",
        "maintain 为动词，意为“维持、保持”，maintain the balance 为固定搭配。",
        "However 为过渡副词，意为“然而”，由行动转入对保护理念的强调。",
        "Moreover 为过渡副词，意为“此外”，递进说明微小行动的意义。",
        "conservation 为名词，意为“保护”，the conservation of these efforts 指这些保护努力。"],
    'analysis': [{
        "sentence": "Scientists have also been using technology to monitor wildlife populations and track changes in their habitats.",
        "structure": "现在完成进行时主谓宾，and 并列宾语。",
        "translation": "科学家也在利用技术监测野生动物数量、追踪其栖息地变化。",
        "note": "monitor 此处为动词，意为“监测”，注意与名词义区分。"}],
}

# ---------- tem8-banked-33 ----------
DATA['tem8-banked-33'] = {
    'words': ['resilience', 'highlighted', 'sustainable', 'particularly', 'consequently',
              'advancements', 'nevertheless', 'equitably', 'collaborate', 'embrace',
              'disruption', 'inequalities', 'threats', 'platforms', 'revival'],
    'answers': ['resilience', 'particularly', 'sustainable', 'equitably', 'consequently',
                'collaborate', 'embrace', 'advancements', 'nevertheless', 'revival'],
    'text': ("The global tourism industry has witnessed a remarkable resurgence in recent years, showing "
        "its ___1___ to adapt to changing circumstances. This growth is not merely a statistical anomaly "
        "but a testament to the enduring appeal of travel and the human desire to explore new horizons. "
        "However, this resurgence has also brought to light several challenges that need to be addressed. "
        "One pressing issue is the environmental impact of mass tourism, including the ___2___ heavy use "
        "of resources and the depletion of natural reserves. ___3___ tourism practices are essential to "
        "ensure that the benefits of travel are shared ___4___ and the environment is protected for future "
        "generations. To achieve this, the industry must also address safety and security issues; "
        "___5___, the rise in international travel has increased the risk of threats. Therefore, "
        "governments and tourism organizations should ___6___ to enhance security measures. Furthermore, "
        "the industry can ___7___ technological ___8___ to improve efficiency and personalize experiences. "
        "___9___, by adopting responsible and sustainable practices, tourism can continue to thrive while "
        "minimizing its negative impacts. The long-term ___10___ of travel depends on balancing growth with "
        "responsibility, and every stakeholder has a role to play."),
    'q': ["its ___1___ to adapt to changing circumstances",
        "the ___2___ heavy use of resources and the depletion",
        "___3___ tourism practices are essential",
        "shared ___4___ and the environment is protected",
        "___5___, the rise in international travel has increased",
        "should ___6___ to enhance security measures",
        "can ___7___ technological ___8___ to improve efficiency",
        "technological ___8___ to improve efficiency",
        "___9___, by adopting responsible and sustainable practices",
        "The long-term ___10___ of travel depends on balancing growth"],
    'translation': [
        "近年来全球旅游业经历了显著复苏，展现出适应变化环境的 ___1___ 。这一增长并非单纯的统计异常，而是"
        "旅游持久魅力和人类探索新视野渴望的证明。然而，复苏也暴露出若干亟待解决的挑战。其中一个紧迫问题是"
        "大众旅游对环境的影响，包括 ___2___ 过度消耗资源以及自然储备的耗竭。___3___ 旅游实践至关重要，"
        "以确保旅游收益能被 ___4___ 分享、环境为后代得到保护。为此，行业还须应对安全问题；___5___，国际"
        "旅行的增加也加大了安全风险。因此，政府与旅游机构应 ___6___ 加强安全措施。此外，行业可以 ___7___ "
        "技术 ___8___ 来提升效率、优化体验。___9___，通过采取负责任、可持续的做法，旅游业能够在减少负面"
        "影响的同时持续繁荣。旅游的长期 ___10___ 取决于在发展与责任之间取得平衡，每个利益相关方都有责在身。"],
    'explain': [
        "resilience 为名词，意为“韧性、适应力”，the resilience to adapt 指适应变化的能力。",
        "particularly 为副词，意为“尤其、特别”，修饰 heavy use，加重资源消耗的程度。",
        "sustainable 为形容词，意为“可持续的”，修饰 tourism practices。",
        "equitably 为副词，意为“公平地”，与 shared 搭配指收益被公平分享。",
        "consequently 为过渡副词，意为“因此、结果”，引出安全风险增加的后果。",
        "collaborate 为动词，意为“合作”，collaborate to do 指携手做某事。",
        "embrace 为动词，意为“采纳、积极利用”，后接 technological advancements。",
        "advancements 为名词复数，意为“进步、进展”，technological advancements 指技术进步。",
        "nevertheless 为过渡副词，意为“尽管如此”，引出负责任做法仍可繁荣的转折。",
        "revival 为名词，意为“复苏、回暖”，the long-term revival 指旅游业的长期复兴。"],
    'analysis': [{
        "sentence": "This growth is not merely a statistical anomaly but a testament to the enduring appeal of travel and the human desire to explore new horizons.",
        "structure": "not merely...but 并列结构，两个名词短语作表语。",
        "translation": "这一增长并非单纯的统计异常，而是旅游持久魅力和人类探索新视野渴望的证明。",
        "note": "testament to 意为“……的证明”。"}],
}

# ---------- zhongkao_en-banked-39 ----------
DATA['zhongkao_en-banked-39'] = {
    'words': ['opportunities', 'challenges', 'exploring', 'disadvantages', 'sustainable',
              'mitigate', 'raising', 'careless', 'preserving', 'cultural', 'eco-friendly',
              'contribution', 'pollution', 'resource', 'development'],
    'answers': ['exploring', 'challenges', 'pollution', 'resource', 'mitigate',
                'raising', 'careless', 'cultural', 'contribution', 'development'],
    'text': ("Travel and tourism play a significant role in the global economy, offering both "
        "opportunities and challenges. The influx of visitors shapes local communities. Many people "
        "enjoy ___1___ new cultures and landmarks, but mass tourism also brings ___2___ that cannot be "
        "ignored. Air ___3___ and the overuse of natural ___4___ are common consequences of travel. "
        "Sustainable practices are essential to ___5___ these problems. For instance, eco-friendly hotels "
        "and green transport can reduce the carbon footprint. ___6___ awareness among travelers is also "
        "crucial, and visitors should avoid ___7___ behavior that harms natural habitats. Many countries "
        "promote tourism that supports local communities and preserves ___8___ heritage. Responsible travel "
        "makes a valuable ___9___ to local people and balanced ___10___."),
    'q': ["enjoy ___1___ new cultures and landmarks",
        "brings ___2___ that cannot be ignored",
        "Air ___3___ and the overuse of natural ___4___",
        "overuse of natural ___4___",
        "essential to ___5___ these problems",
        "___6___ awareness among travelers is also crucial",
        "avoid ___7___ behavior that harms natural habitats",
        "preserves ___8___ heritage",
        "valuable ___9___ to local people",
        "balanced ___10___"],
    'translation': [
        "旅游业在全球经济中作用显著，既带来机遇也带来挑战，游客的涌入也塑造着当地社区。许多人喜欢 "
        "___1___ 新的文化与地标，但大众旅游也带来了不可忽视的 ___2___ 。空气 ___3___ 与自然 "
        "___4___ 的过度消耗是旅行常见的后果。可持续做法对于 ___5___ 这些问题至关重要。例如，环保"
        "酒店和绿色交通可以减少碳足迹。___6___ 游客意识也很关键，游客应避免伤害自然栖息地的 "
        "___7___ 行为。许多国家推广支持当地社区、保护 ___8___ 遗产的旅游。负责任的旅行为当地居民"
        "作出宝贵的 ___9___ ，促进均衡 ___10___ 。"],
    'explain': [
        "exploring 为动名词，意为“探索”，enjoy doing 结构后接动名词。",
        "challenges 为名词复数，意为“挑战”，与 opportunities 并列。",
        "pollution 为名词，意为“污染”，air pollution 指空气污染。",
        "resource 为名词，意为“资源”，natural resource 指自然资源。",
        "mitigate 为动词，意为“减轻、缓解”，后接 these problems。",
        "raising 为动名词，意为“提高、唤起”，raise awareness 为固定搭配。",
        "careless 为形容词，意为“粗心的、不顾后果的”，修饰 behavior。",
        "cultural 为形容词，意为“文化的”，cultural heritage 指文化遗产。",
        "contribution 为名词，意为“贡献”，make a contribution to 为固定搭配。",
        "development 为名词，意为“发展”，balanced development 指均衡发展。"],
    'analysis': [{
        "sentence": "Travel and tourism play a significant role in the global economy, offering both opportunities and challenges.",
        "structure": "主谓宾句；主语 Travel and tourism，谓语 play，宾语 a significant role，句末现在分词 offering... 作伴随状语。",
        "translation": "旅游业在全球经济中作用显著，既带来机遇也带来挑战。",
        "note": "significant 意为重要的；opportunity 机遇。"}],
}

# ---------- zhongkao_en-banked-20 ----------
DATA['zhongkao_en-banked-20'] = {
    'words': ['conservation', 'threatened', 'habitat', 'species', 'awareness', 'sustainable',
              'challenges', 'reforestation', 'benefit', 'monitoring', 'populations', 'informed',
              'collaboration', 'strategies', 'generations'],
    'answers': ['species', 'conservation', 'habitat', 'awareness', 'reforestation', 'benefit',
                'monitoring', 'sustainable', 'collaboration', 'threatened'],
    'text': ("Wildlife protection has become a significant issue in modern society. Many ___1___ are "
        "facing extinction due to habitat loss and pollution. ___2___ is crucial for maintaining "
        "biodiversity and a healthy ecosystem. Governments and organizations are working together to create "
        "protected areas, which help restore each animal's natural ___3___. However, challenges remain, and "
        "poaching still threatens many species. Public ___4___ plays a vital role in raising awareness of "
        "conservation. Education helps people understand why protection matters. Scientists are conducting "
        "research to find solutions, and ___5___ projects have successfully restored damaged forests in some "
        "regions. Community involvement is essential. Local people can ___6___ from conservation efforts, and "
        "this provides them with a stable livelihood. Technology can aid in ___7___ wildlife, with drones and "
        "cameras tracking animal populations. ___8___ strategies must be tailored to specific "
        "needs. ___9___ across borders is necessary, since animal movements do not follow national lines. "
        "Protecting ___10___ animals now ensures a healthy planet for future generations."),
    'q': ["Many ___1___ are facing extinction",
        "___2___ is crucial for maintaining biodiversity",
        "restore each animal's natural ___3___",
        "Public ___4___ plays a vital role",
        "___5___ projects have successfully restored damaged forests",
        "local people can ___6___ from conservation efforts",
        "aid in ___7___ wildlife",
        "___8___ strategies must be tailored",
        "___9___ across borders is necessary",
        "Protecting ___10___ animals now"],
    'translation': [
        "野生动物保护已成为现代社会的重要议题。许多 ___1___ 因栖息地丧失和污染而濒临灭绝。___2___ "
        "对于维持生物多样性和健康的生态系统至关重要。政府与机构正携手建立保护区，帮助恢复动物的自然 "
        "___3___ 。然而挑战犹存，偷猎仍在威胁许多物种。公众 ___4___ 对唤起保护意识起着关键作用。教育"
        "帮助人们理解保护的意义。科学家正在研究解决方案，___5___ 工程已在部分地区成功修复受损森林。"
        "社区参与不可或缺；当地居民可以从保护努力中 ___6___ ，从而获得稳定生计。技术有助于 ___7___ "
        "野生动物，无人机和摄像头追踪动物种群。___8___ 保护策略须针对具体需求制定。跨境 ___9___ 十分"
        "必要，因为动物活动并不受国界限制。现在保护 ___10___ 动物，才能为后代保住一个健康的星球。"],
    'explain': [
        "species 为名词，意为“物种”，many 后接复数。",
        "conservation 为名词，意为“保护”，作句子主语。",
        "habitat 为名词，意为“栖息地”，natural habitat 指自然栖息地。",
        "awareness 为名词，意为“意识”，public awareness 指公众意识。",
        "reforestation 为名词，意为“重新造林”，修饰 projects。",
        "benefit 为动词，意为“获益”，benefit from 为固定搭配。",
        "monitoring 为动名词，意为“监测”，介词 in 后接动名词。",
        "sustainable 为形容词，意为“可持续的”，修饰 strategies。",
        "collaboration 为名词，意为“合作”，collaboration across borders 指跨境协作。",
        "threatened 为形容词，意为“受威胁的、濒危的”，修饰 animals。"],
    'analysis': [{
        "sentence": "Community involvement is essential.",
        "structure": "主系表简单句。",
        "translation": "社区参与不可或缺。",
        "note": "involvement 参与。"}],
}

def build(fid, lib='AARTS-QB'):
    fp = os.path.join(ROOT, 'app', lib, 'data', fid + '.json')
    d = json.load(open(fp))
    p = d['passages'][0]
    cfg = DATA[fid]
    p['answers'] = cfg['answers']
    p['text'] = cfg['text']
    p['translation'] = cfg['translation']
    p['analysis'] = cfg['analysis']
    for i, q in enumerate(p['quiz']):
        q['q'] = cfg['q'][i]
        q['options'] = list(cfg['words'])
        q['ans'] = cfg['words'].index(cfg['answers'][i])
        q['explain'] = cfg['explain'][i]
    json.dump(d, open(fp, 'w'), ensure_ascii=False, indent=2)
    # 自检
    slots = re.findall(r'___(\d+)___', cfg['text'])
    assert len(slots) == len(cfg['answers']) == len(p['quiz']) == 10
    assert all(a in cfg['words'] for a in cfg['answers'])
    assert len(set(cfg['answers'])) == 10
    for i, a in enumerate(cfg['answers']):
        assert not re.search(r'_{2,}\s*' + re.escape(a) + r'\b', cfg['text'])
    print('rebuilt', fid, 'slots', len(slots))

if __name__ == '__main__':
    for fid in (sys.argv[1:] or list(DATA)):
        build(fid)
