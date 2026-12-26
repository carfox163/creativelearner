#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 label_residue_fix.json 批次包（研判结果落盘）。"""
import json

B = {
  "cet6-l168.json": {"0": [
    {"qidx": 0, "ans": 1, "options": ["Poaching and habitat destruction", "Habitat loss, poaching, and climate change", "Overhunting by local communities", "Damage caused by natural disasters"]},
    {"qidx": 1, "ans": 1, "options": ["Establishing national parks and reserves", "Launching anti-poaching campaigns and habitat restoration projects", "Providing direct cash to local villagers", "Banning all international trade"]},
    {"qidx": 2, "ans": 0, "options": ["By using drones and satellite tracking to monitor wildlife", "By providing financial support to conservation organizations", "By raising ticket fees for nature reserves", "By breeding wildlife in captivity"]},
    {"qidx": 3, "ans": 2, "options": ["The insufficient funding for conservation projects", "The lack of public awareness about the issue", "Urgency that many species may disappear without immediate action", "Wildlife tourism is driving species away"]},
  ]},
  "hsk3-l208.json": {"0": [
    {"qidx": 0, "ans": 2, "options": ["游泳", "瑜伽", "健身操", "太极"]},
    {"qidx": 1, "ans": 2, "options": ["一次", "两次", "三次", "四次"]},
    {"qidx": 2, "ans": 2, "options": ["100元", "200元", "300元", "400元"]},
    {"qidx": 3, "ans": 2, "options": ["不需要做任何事", "只需要付钱", "填写健康问卷", "先参加免费体验课"]},
  ]},
  "hsk4-l05.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["书太难懂", "工作太忙了", "不喜欢读书", "最近身体不好"]},
    {"qidx": 2, "ans": 1, "options": ["周末集中读", "每天睡前读几页", "每天读很多书", "通勤路上听书"]},
    {"qidx": 3, "ans": 2, "options": ["只有科普", "只有小说", "各种类型都可以", "只喜欢历史类"]},
  ]},
  "hsk6-l176.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["擅长绘画和音乐", "擅长摄影和写作", "擅长组织协调", "擅长制作海报"]},
    {"qidx": 2, "ans": 1, "options": ["至少5个小时", "至少10个小时", "至少20个小时", "每周两三个小时"]},
    {"qidx": 3, "ans": 1, "options": ["进行体能测试", "填写申请表", "缴纳报名费用", "参加笔试"]},
  ]},
  "hsk7_9-l01.json": {"0": [
    {"qidx": 0, "ans": 1, "options": ["直达", "准点", "速度最快", "票价最低"]},
    {"qidx": 1, "ans": 0, "options": ["可以看看窗外", "可以锻炼身体", "车上人更少", "可以躺着休息"]},
    {"qidx": 2, "ans": 1, "options": ["长途旅行", "短距离出行", "天气不好时", "夜间长途"]},
    {"qidx": 3, "ans": 1, "options": ["地铁", "公交", "共享单车", "出租车"]},
  ]},
  "hsk7_9-l02.json": {"0": [
    {"qidx": 0, "ans": 1, "options": ["《文学理论》", "《古代汉语》", "《现代汉语》", "《高等数学》"]},
    {"qidx": 1, "ans": 2, "options": ["推荐了另一门课", "拒绝了男士的选课请求", "帮男士查了课程名额", "直接帮男士更换了课程"]},
    {"qidx": 2, "ans": 0, "options": ["2023001", "2023002", "2023003", "2023004"]},
    {"qidx": 3, "ans": 2, "options": ["学海无涯", "山高水长", "书山有路", "天道酬勤"]},
  ]},
  "hsk7_9-l03.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["两次", "三次", "每周一次", "四次"]},
    {"qidx": 2, "ans": 0, "options": ["她一直想做一些有意义的事情", "她喜欢图书馆的氛围", "她擅长讲故事", "她需要一份兼职收入"]},
    {"qidx": 3, "ans": 0, "options": ["负责图书整理和借阅服务", "组织读书会", "管理财务账目", "设计宣传海报"]},
  ]},
  "hsk7_9-l07.json": {"0": [
    {"qidx": 0, "ans": 2, "options": ["四次", "两次", "三次", "每周一次"]},
    {"qidx": 1, "ans": 2, "options": ["跑步机", "椭圆机", "划船机", "动感单车"]},
    {"qidx": 2, "ans": 1, "options": ["腿部和手臂", "胸和背", "肩和腹", "腰部和腹部"]},
    {"qidx": 3, "ans": 1, "options": ["办健身卡", "坚持", "有健身技巧", "控制饮食"]},
  ]},
  "hsk7_9-l182.json": {"0": [
    {"qidx": 0, "ans": 0, "options": ["极端天气事件增多", "城市人口密度增大", "夏季气温降低", "地下水位上升"]},
    {"qidx": 1, "ans": 1, "options": ["冬季更寒冷", "夏季气温更高", "空气质量变好", "降雨量减少"]},
    {"qidx": 2, "ans": 0, "options": ["减少用电用水", "多开私家车", "多使用公共交通", "购买大排量汽车"]},
    {"qidx": 3, "ans": 1, "options": ["限制人口增长", "推广绿色建筑和智能能源管理", "鼓励私家车出行", "扩大城市人口规模"]},
  ]},
  "hsk7_9-l240.json": {"0": [
    {"qidx": 0, "ans": 2, "options": ["发展智能交通系统", "推广新能源汽车", "增加道路数量", "优化公共交通网络"]},
    {"qidx": 1, "ans": 1, "options": ["增加公共交通线路", "减少交通拥堵", "提高车辆行驶速度", "减少公交线路"]},
    {"qidx": 2, "ans": 0, "options": ["更加注重科技和环保", "继续依赖燃油汽车", "优先发展燃油汽车", "减少公共交通投入"]},
    {"qidx": 3, "ans": 1, "options": ["乘坐出租车", "骑自行车和步行", "驾驶私家车上下班", "乘坐长途大巴"]},
  ]},
  "ielts-l01.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["2", "3", "4", "5"]},
    {"qidx": 2, "ans": 1, "options": ["Organizing campus events", "Designing and implementing renewable projects", "Promoting fossil fuel investment", "Running campus sports events"]},
    {"qidx": 3, "ans": 2, "options": ["At the botanical garden", "In the new research lab", "At the auditorium", "At the main entrance"]},
  ]},
  "ielts-l51.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["30%", "40%", "20%", "50%"]},
    {"qidx": 2, "ans": 1, "options": ["Increase the speed of the audio guides.", "Simplify the language and add interactive elements.", "Add more historical background", "Replace audio guides with printed maps"]},
    {"qidx": 3, "ans": 1, "options": ["The museum will close for renovations.", "The museum will try out Mark's suggestions for the audio guides.", "The museum will open a new café on the ground floor.", "The museum will sell the collection to a private buyer."]},
  ]},
  "ielts-l55.json": {"0": [
    {"qidx": 0, "ans": 2, "options": ["Economic development", "Species migration", "Restoring and maintaining natural habitats to protect species", "Expanding protected zoos worldwide"]},
    {"qidx": 1, "ans": 1, "options": ["Climate change", "Deforestation", "Wildfire caused by lightning", "Overfishing in nearby rivers"]},
    {"qidx": 2, "ans": 0, "options": ["Funding and enforcement", "Lack of public support", "Shortage of trained volunteers", "Excessive rainfall"]},
    {"qidx": 3, "ans": 1, "options": ["Education", "Economic development", "Species conservation", "Scientific research"]},
  ]},
  "kaoyan_en-l226.json": {"0": [
    {"qidx": 0, "ans": 1, "options": ["Avoid eating in the café", "Try the new vegetarian menu", "Order a coffee to go", "Skip the vegetarian dishes"]},
  ], "1": [
    {"qidx": 0, "ans": 2, "options": ["To lose more weight", "To train for another marathon", "To maintain a good weight and stay energetic", "To prepare for a fitness exam"]},
  ], "2": [
    {"qidx": 0, "ans": 2, "options": ["They taste better", "They are more expensive", "They have fewer pesticides and are better for long-term health", "They are grown without any soil"]},
  ]},
  "mhk3-l203.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["100多人", "50多人", "30多人", "200多人"]},
    {"qidx": 2, "ans": 2, "options": ["只陪老人聊天", "只帮助老人打扫卫生", "帮助老人购物、陪老人下棋", "组织老人外出旅游"]},
    {"qidx": 3, "ans": 2, "options": ["没有评价", "认为活动效果一般", "认为活动很有意义、值得推广", "认为活动扰民应停止"]},
  ]},
  "mhk3-l41.json": {"0": [
    {"qidx": 0, "ans": 0, "options": ["居民参与度不高", "政府资金不足", "居民学历普遍偏低", "垃圾运输车辆不足"]},
    {"qidx": 1, "ans": 0, "options": ["加强宣传和设置便捷设施", "提高分类标准", "强制罚款所有居民", "减少分类设施数量"]},
    {"qidx": 2, "ans": 1, "options": ["强制所有居民参与", "进一步简化分类标准并加大处罚力度", "提高分类标准增加类别", "取消分类垃圾桶"]},
    {"qidx": 3, "ans": 1, "options": ["取消所有垃圾桶", "引入智能垃圾桶和在线指导平台", "增加人工分拣站点", "全部改用塑料垃圾袋"]},
  ]},
  "mhk3-l42.json": {"0": [
    {"qidx": 0, "ans": 1, "options": ["增加城市人口", "减少垃圾总量", "提高资源回收利用率", "扩大垃圾填埋场面积"]},
    {"qidx": 1, "ans": 0, "options": ["纸张、塑料和玻璃", "厨余垃圾", "废电池和灯管", "剩饭菜和果皮"]},
    {"qidx": 2, "ans": 1, "options": ["提高垃圾处理费用", "宣传教育", "发放现金奖励", "限制居民扔垃圾时间"]},
    {"qidx": 3, "ans": 1, "options": ["居民不愿意分类", "分类设施不足", "垃圾清运车不够", "居民家中空间狭小"]},
  ]},
  "mhk4-l185.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["上课和做作业", "看电影、运动或聊天", "复习备考", "参加社团例会"]},
    {"qidx": 2, "ans": 0, "options": ["更高效，减少压力", "增加压力，提高效率", "浪费时间拖慢进度", "让人更加焦虑"]},
    {"qidx": 3, "ans": 1, "options": ["不要制定计划，随性而为", "制定计划，合理安排时间", "把任务全部留到最后", "减少睡眠增加学习时间"]},
  ]},
  "toefl-l05.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["$100", "$200", "$50", "$300"]},
    {"qidx": 2, "ans": 2, "options": ["First-aid kit", "Extra gloves and sanitizers", "Both a first-aid kit and extra gloves and sanitizers", "A portable camp stove"]},
    {"qidx": 3, "ans": 2, "options": ["Next Saturday", "Next week", "Tomorrow", "Next month"]},
  ]},
  "toefl-l176.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["$55,000", "$58,000", "$52,000", "$62,000"]},
    {"qidx": 2, "ans": 1, "options": ["Higher salary", "Health insurance", "Free meals on duty", "Longer annual leave"]},
    {"qidx": 3, "ans": 1, "options": ["The work-life balance is better", "The salary is higher", "Nearer to her home", "More paid holidays"]},
  ]},
  "toefl-l180.json": {"0": [
    {"qidx": 1, "ans": 1, "options": ["25", "257893612", "257893621", "257891236"]},
    {"qidx": 2, "ans": 2, "options": ["The office", "The café", "The basement", "The parking lot"]},
    {"qidx": 3, "ans": 0, "options": ["A chocolate croissant", "A map to the basement", "A birthday card", "A delivery receipt"]},
  ]},
  "zhongkao_en-l57.json": {"0": [
    {"qidx": 3, "ans": 1, "options": ["100%", "60%", "40%", "80%"]},
  ]},
}

json.dump(B, open("tools/question_batches/label_residue_fix.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
n = sum(len(v) for p in B.values() for v in p.values())
print("批次包题数=", n, "文件=", len(B))
