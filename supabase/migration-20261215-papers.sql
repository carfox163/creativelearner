-- =============================================================
-- CreativeLearner · 教研成果论文板块（papers / paper_comments）
-- 用法：Supabase 控制台 → SQL Editor → 粘贴执行一次
--
-- 设计约定（与留言板一致）：
--   · 浏览器只经 Netlify 函数 /api/papers-public、/api/papers-admin 读写，
--     函数持 service_role key；浏览器不直连这些表，RLS 全开、不暴露 anon 权限；
--   · 论文条目本身有 status（approved 公开 / pending 待上架 / rejected 下架），
--     评论沿用留言板“先审后公开”：pending → approved / rejected。
--   · 初始 29 条条目来自网盘「AI赋能创造性学习 (2026)」目录，已剔除纯工具/导航站。
-- =============================================================

-- 1. 论文条目表
create table if not exists public.papers (
  id          bigint generated always as identity primary key,
  title       text not null,                          -- 文章标题
  url         text not null,                          -- 外链地址
  summary     text not null default '',                -- 摘要（可选）
  category    text not null default '论文' check (category in ('论文','讲座','讲义','概念')),
  sort        integer not null default 0,             -- 排序，越小越靠前
  status      text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_papers_status_sort on public.papers(status, sort, id);

-- 2. 论文评论表（逐条论文下单独评论，先审后公开）
create table if not exists public.paper_comments (
  id           bigint generated always as identity primary key,
  paper_id     bigint not null references public.papers(id) on delete cascade,
  guest_name   text not null,                         -- 昵称
  content      text not null,                         -- 评论内容
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_at  timestamptz,
  moderated_by text,
  created_at   timestamptz not null default now()
);
create index if not exists idx_paper_comments_paper_status on public.paper_comments(paper_id, status, created_at desc);

-- ---------- RLS：全部经服务端函数访问，浏览器不直连 ----------
alter table public.papers enable row level security;
alter table public.paper_comments enable row level security;

grant usage on schema public to service_role;
grant all on public.papers to service_role;
grant all on public.paper_comments to service_role;

-- ---------- 初始条目（29 条；sort 即展示顺序） ----------
insert into public.papers (title, url, category, sort, status) values
('【论】高校发放“Token”：算力普惠如何重构大学教与学（英汉对照）', 'https://ocng7yjui0em.feishu.cn/docx/JZGmdo0FioDj18xk2RXccO0mnoe', '论文', 1, 'approved'),
('【论】中英语言差异的思考与探究（英汉对照）', 'https://ocng7yjui0em.feishu.cn/docx/IglBdcAEzosCyJxN1LOcF8twnBb', '论文', 2, 'approved'),
('人机协同，育人为本：人工智能时代大学生的学习创新与价值塑造', 'https://ocng7yjui0em.feishu.cn/wiki/KBmBwEVnSij2HBkvrOXcbT3pnOd', '论文', 3, 'approved'),
('语言文学教育的本质 The Essence of Language Education', 'https://ocng7yjui0em.feishu.cn/wiki/Ciz7wlfNGifkwYkhyFlcGbrmn3x', '论文', 4, 'approved'),
('The Essence of Education and Self-Learning 周国平谈教育本质', 'https://ocng7yjui0em.feishu.cn/wiki/H7Nsw6ZtjibqsOkOw4Scp9G6nuh', '论文', 5, 'approved'),
('从筛选到超越——论大学生的自律', 'https://ocng7yjui0em.feishu.cn/wiki/Y19pwlV6zi8adRkAziXcXoj3nsh', '论文', 6, 'approved'),
('马云演讲：不要相信技术会夺走人类工作，技术将取代许多愚蠢的工作！', 'https://ocng7yjui0em.feishu.cn/wiki/KXVWwzKGLicU6VkOMqpcjgwInmb', '讲座', 7, 'approved'),
('《大学英语》开学第1课', 'https://ocng7yjui0em.feishu.cn/wiki/Gt0AwD2Uji4reskcXZUcdH4VnAe', '讲义', 8, 'approved'),
('语言·文化·思想破局：AI时代，大学生学什么？（双语讲座）', 'https://ocng7yjui0em.feishu.cn/wiki/Vyf2w37Y1ia27ykKB5VcO5f7nbd', '讲座', 9, 'approved'),
('英语+专业=王炸？（双语讲座 Integration and Innovation）', 'https://ocng7yjui0em.feishu.cn/wiki/Z7gew3IE3inwyNkVr6HcgvUeneh', '讲座', 10, 'approved'),
('中国在2026世界人工智能大会暨人工智能全球治理高级别会议开幕式上的主旨讲话【Bilingual】', 'https://ocng7yjui0em.feishu.cn/wiki/LHhLwTp4aiFU5Yk3N8qcbhXNnkf', '讲座', 11, 'approved'),
('大学英语“听说读写译”学习提示词工程实证研究', 'https://ys-d.ysepan.com/v0/2006b/AomGAZuwbwcPq5AkO5JfV/99_9BghETDI2MDYxMAkxNzIxNDAuMzAJ0m0hJ/%E5%A4%A7%E5%AD%A6%E8%8B%B1%E8%AF%AD%E2%80%9C%E5%90%AC%E8%AF%B4%E8%AF%BB%E5%86%99%E8%AF%91%E2%80%9D%E5%AD%A6%E4%B9%A0%E6%8F%90%E7%A4%BA%E8%AF%8D%E5%B7%A5%E7%A8%8B%E5%AE%9E%E8%AF%81%E7%A0%94%E7%A9%B6.html', '论文', 12, 'approved'),
('【论】AIGC工具辅助大学英语写作的应用现状与效果实证研究', 'https://ocng7yjui0em.feishu.cn/wiki/Q70MwXlIuiWfugkyBj4cnP0mnkd', '论文', 13, 'approved'),
('【论】大学英语“听说读写译”学习提示词工程实证研究', 'https://ocng7yjui0em.feishu.cn/docx/OpZPdmo1voz7bCxpFK4cw7tZngc', '论文', 14, 'approved'),
('课堂已死（续篇：课堂已死，教育永生）CreativeLearner', 'https://ocng7yjui0em.feishu.cn/wiki/AbNUwuu2CiNT18kwyWfcgc1PnAb', '论文', 15, 'approved'),
('【论】语言为本，智能为翼——自主学习视域下人工智能时代文科人才核心素养培育研究', 'https://ocng7yjui0em.feishu.cn/wiki/HFoVw3EBzizr6HkEsLzc78lKnz8', '论文', 16, 'approved'),
('智能技术驱动下英语群文阅读融入大学外语教育的作用及发展路径 CreativeLearner', 'https://ocng7yjui0em.feishu.cn/wiki/SoS7wYF4diOYItkb0VOcDQOvnic', '论文', 17, 'approved'),
('AI驱动的语言学习工具生态：从辅助到自主学习', 'https://ocng7yjui0em.feishu.cn/wiki/MeHvw77wPifdhlk62OAcA8I9nid', '论文', 18, 'approved'),
('从“教师讲授”到“人机协同”：语言学习中的新流程、新角色、新评价', 'https://ocng7yjui0em.feishu.cn/wiki/TXjiwEd3Ti2dEFkWe9DceObDnvd', '论文', 19, 'approved'),
('计算语言学与外语教育的交叉：语言课堂如何实现“可解释 AI”教学', 'https://ocng7yjui0em.feishu.cn/wiki/S1w8wYkNNiffMRk6u7mcpZO7nhh', '论文', 20, 'approved'),
('AI大模型对“语言能力”定义的颠覆：外语教学目标体系的重建', 'https://ocng7yjui0em.feishu.cn/wiki/W9vIwnVzkilZurksK0vc9sHKnIf', '论文', 21, 'approved'),
('第一性原理视角下：AI 时代语言教育的本质回归与课堂重构', 'https://ocng7yjui0em.feishu.cn/wiki/OQgww9iopi8pFpkUxOScfqtgnUf', '论文', 22, 'approved'),
('人机协同视域下语言教育的伦理、评估与教学创新', 'https://ocng7yjui0em.feishu.cn/wiki/TfY9weAr3iaMHpkJJq0cO1UVn5g', '论文', 23, 'approved'),
('大模型时代语言能力的再定义：外语课堂的转型路径', 'https://ocng7yjui0em.feishu.cn/wiki/JRemwrSZmisuPVkO9Atc4twcn6d', '论文', 24, 'approved'),
('语言学习中的第一性原理：四六级考试特点及备考策略（By CreativeLearner 讲义）', 'https://ocng7yjui0em.feishu.cn/wiki/J9NfwCeu5iC7zUkm4iWcWZSxnMe', '讲义', 25, 'approved'),
('什么是Markdown？AI时代的语言学习为什么需要使用Markdown？', 'https://ocng7yjui0em.feishu.cn/wiki/PYsvwAuVOiuYtQkH6aDcAcMMnGc', '概念', 26, 'approved'),
('Six Attributes of Creative Learners 创造性学习者的6个特征', 'https://ocng7yjui0em.feishu.cn/wiki/IonwwCuEUiiZ9fkqZ0ecDFZanGf', '概念', 27, 'approved'),
('What Is Creative Learning? 什么是创造性学习？', 'https://ocng7yjui0em.feishu.cn/wiki/TLZkwQNc2ir8Mbk1RKucy2pZnWh', '概念', 28, 'approved'),
('Nurturing Creative Learners - A Practice Guide', 'https://blogs.tees.ac.uk/lteonline/files/2020/06/NurturingCreativeLearnersFINAL.pdf', '概念', 29, 'approved');
