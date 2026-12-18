# BiliNote 开发手记

AI 应用开发工程师求职作品集，基于 **Astro + Starlight** 构建，用于记录 BiliNote（开源视频智能总结项目）的本地化部署、模型选型、混合推理与工程化实践。

> 本站内容根据一份真实的部署问答记录整理。项目定位如实写为「基于开源项目的部署与工程实践」，未虚构为核心功能开发。

## 本地启动

需要 Node.js 20+（本项目在 Node 22 上验证通过）。

```bash
npm install
npm run dev
```

打开终端输出的地址（默认是 `http://localhost:4321`）。

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器，修改自动刷新 |
| `npm run build` | 构建静态站点，产物在 `dist/` |
| `npm run preview` | 本地预览构建产物 |
| `npm run check` | 类型与内容检查 |

> [!NOTE] 搜索功能
> 全文搜索基于 Pagefind，**只在生产构建中生成**。开发模式下搜索不可用，请用 `npm run build && npm run preview` 测试。

## 发布前必做的替换与核实

站点内容已用真实问答记录填充。**投递给面试官前请完成两类处理：**

**一、核实不确定的技术信息（重要）**

原始记录中的部分型号名与性能数字前后矛盾或无法确认，全站已用 `待核实` 标注。请按你的实际环境核对：

1. 本地模型准确型号（记录写作「Qwen3.6-35B-A3B」，需确认）
2. 云端免费模型准确型号（多个 flash 版本，需确认）
3. 推理速度（「28-32 tokens/s」与「120-136 tokens/s」两种说法矛盾，用实测值）
4. BiliNote 仓库地址（记录中出现过两个仓库，需用你实际使用的那个）

核实后同步更新全站相关表述：`about.md`、`bilinote/tech-stack.md`、`ai-models/qwen-local.md`、`ai-models/cloud-api.md`。

**二、填写个人占位信息（已完成）**

已从简历填入：姓名（于骁）、电话/微信、邮箱、教育背景、华为工作经历、技能列表、项目经历。GitHub 信息也已配好（`XiaoAtGitHub`）：

1. `astro.config.mjs`：`site` = `https://xiaoatgithub.github.io`、`social` GitHub 主页、`editLink` 编辑地址
2. `src/content/docs/about.md`：GitHub 与仓库链接
3. 全站已无 `待补充` 残留

> 说明：简历本身是待修改版本，其中「个人独立项目 / 独立搭建」等表述以及具体型号与 1.docx 实践记录不一致，网站已统一按 1.docx 口径（开源项目的本地化部署与工程实践）撰写。

> 全站搜索 `待核实` 和 `待补充` 可以列出所有需要处理的位置。

这几处最能体现工程判断力，建议重点检查：[BiliNote 系统架构](/bilinote/architecture/)、[混合推理决策](/ai-models/cloud-api/)、[踩坑记录](/troubleshooting/issues/)、[AI 编程工作流](/development/ai-workflow/)。

## 目录结构

```text
.
├── astro.config.mjs              # 站点配置：标题、多语言、侧边栏、搜索
├── tsconfig.json
├── package.json
├── public/
│   └── favicon.svg
├── src/
│   ├── content.config.ts         # 内容集合（docs + i18n）
│   └── content/
│       ├── i18n/
│       │   └── zh-CN.json        # 界面文案中文翻译
│       └── docs/
│           ├── index.mdx         # 首页（splash 模板）
│           ├── about.md          # 关于我
│           ├── bilinote/         # BiliNote 项目
│           ├── ai-models/        # AI 模型实践
│           ├── development/      # 开发实战
│           ├── troubleshooting/  # 踩坑记录
│           └── deployment/       # 工程化部署
└── dist/                         # 构建产物（不进 Git）
```

## 新增文章

在 `src/content/docs/` 对应栏目目录下创建 `.md` 文件，路径即 URL：

```markdown
---
title: 文章标题
description: 一句话描述，会用于搜索与页面摘要
---

正文内容
```

然后在 `astro.config.mjs` 的 `sidebar` 中添加对应链接。支持 `.md` 和 `.mdx`，后者可以使用 Starlight 内置组件。

## 中英文扩展

中文是默认语言，位于站点根路径（如 `/bilinote/`）；英文预留 `/en/` 前缀。目前英文内容尚未撰写，Starlight 会自动回退显示中文并提示「本文暂未提供你的语言版本」。

要翻译某一页，只需创建同名文件：

```text
中文：src/content/docs/bilinote/index.md
英文：src/content/docs/en/bilinote/index.md
```

界面文案翻译在 `src/content/i18n/zh-CN.json`，按需补充即可。

## 部署到 GitHub Pages

网站托管在 GitHub Pages，仓库名是 `<用户名>.github.io`（用户主页仓库），网址为 `https://<用户名>.github.io/`。

仓库中已包含 `.github/workflows/deploy.yml`：每次向 `main` 分支推送，GitHub Actions 会自动执行 `npm run build` 并发布，通常 1–2 分钟生效。

需要一次性设置：GitHub 仓库 **Settings → Pages → Source** 中选择 **GitHub Actions**。

用户主页仓库走根路径，因此 `astro.config.mjs` 中**不需要**设置 `base`；`site` 设为 `https://<用户名>.github.io/`。

## 以后怎么自己维护（不用找人）

这是本站的核心工作方式：**所有内容都在 GitHub 仓库里，用浏览器就能改，改完自动上线。**

### 修改现有文章

1. 打开 `https://github.com/<用户名>/<用户名>.github.io`
2. 进入 `src/content/docs/`，找到对应栏目的文件，例如 `bilinote/tech-stack.md`
3. 点右上角的铅笔图标（Edit this file），直接编辑
4. 页面拉到最底部，填写提交说明，点 **Commit changes**
5. 等 1–2 分钟，刷新 `https://<用户名>.github.io/` 即可看到更新

### 新增一篇文章

1. 在对应栏目目录点 **Add file → Create new file**
2. 文件名用小写英文和连字符，如 `model-quantization.md`（避免中文和空格）
3. 内容格式：

```markdown
---
title: 文章标题
description: 一句话描述，用于搜索与摘要
---

正文内容
```

4. 还要在 `astro.config.mjs` 的 `sidebar` 数组里加一行：
   `{ label: '文章标题', link: '/栏目名/model-quantization/' }`
5. 提交后自动发布

### 改坏了怎么办

GitHub 每次提交都有历史记录。打开文件的 **History**，找到出错前的版本，点进去选择 **Restore this version** 即可恢复。

### 关于搜索和图片

- 全文搜索由 Pagefind 在每次构建时自动生成，新增文章后无需手动维护索引
- 图片放进 `public/` 目录，文章中用 `/图片名.png` 引用

## 本地开发（可选）

装好 Node.js 22 后：

```bash
npm install
npm run dev        # 本地预览 http://localhost:4321，改动实时刷新
npm run build      # 构建，产出 dist/
npm run preview    # 预览构建产物（搜索只在此模式可用）
npm run check      # 类型与内容检查
```

不装 Node 也完全可以——直接在 GitHub 网页上改文章，一样能自动上线。

### 其他静态平台（备选）

构建产物是纯静态文件，也可托管在任意静态平台：

- **Cloudflare Pages**：构建命令 `npm run build`，输出目录 `dist`，Node 版本 22
- **Vercel**：导入仓库，框架选择 Astro，其余保持默认
- **自定义域名**：不需要设置 `base`，把 `site` 改为你的域名即可

## 已实现的功能

- 文章分类：按 5 个技术栏目组织，侧边栏导航
- 全文搜索：Pagefind，构建时自动生成中英文索引
- 代码高亮：Expressive Code（Shiki），随明暗主题切换
- 文章目录：Starlight 内置 TOC
- 响应式布局：Starlight 内置，适配 PC 与手机
- SEO：自动生成 sitemap 与 canonical URL
- 多语言：中文为默认，英文可扩展
