---
title: 从零到跑通：BiliNote 完整部署实录
description: 一台 Windows 机器、8GB 显存，从装 Docker 到跑出第一条笔记的完整过程。每一步不只写「怎么做」，也讲清背后的原因。
---

这一页把 BiliNote 从零部署到跑通第一条笔记的过程串成一条线。站内已有按主题拆分的文章（[Docker Compose](/deployment/docker-compose/)、[Nginx](/deployment/nginx/)、[上下文持久化](/deployment/task-persistence/)），这一页不重复细节，而是按**实际发生的顺序**走一遍，回答一个问题：拿到一台 Windows 机器，到底要做什么才能跑出第一条笔记，**以及每一步的用意**。

## 起点：机器与仓库

BiliNote 是 GitHub 上的开源项目，能把视频链接转成结构化 Markdown 笔记。我的工作不是写它的核心业务代码，而是把它在自己的硬件上部署、集成、调优到可用状态。

| 项目 | 实际情况 |
| --- | --- |
| GPU | NVIDIA RTX 4060 Laptop，8GB 显存 |
| 内存 | 32GB |
| 系统 | Windows（x86_64 / AMD64） |
| 源码仓库 | <https://github.com/JefferyHcool/BiliNote> |
| 本地基线 | commit `90940fd`（2026-09-01） |
| 访问地址 | <http://localhost:3015> |

先明确这台机器。部署不是照抄教程，而是把软件的需求和硬件的能力对上。这里真正决定后续所有技术选择的，是那 8GB 显存——它是一条硬约束，直接决定了：

- 本地能跑多大的语音转写模型（Whisper 只能选 tiny/base，medium 以上会爆显存）；
- 长文本总结必须交给云端（8GB 跑不动能做好总结的大模型）；
- 后面要做「本地 + 云端」混合分工，而不是全本地或全云端。

记录仓库和 commit。开源项目会更新，教程里的一句「照这个配」在另一个版本上可能就不成立。把基线钉死在 `90940fd`，是为了让这篇实录可被复现——将来对不上时，能查是版本变了还是步骤错了。

## 第一步：装好系统前提

两件事：WSL 2 和镜像加速。

```powershell
wsl --install
```

Windows 上要先装 WSL 2。Docker Desktop 在 Windows 上并不是原生跑容器，而是借 WSL 2 里的一个 Linux 内核来运行。没有这层 Linux 内核，Docker 引擎起不来。装完要重启，是因为内核要在系统启动时加载。安装时让设的 Ubuntu 用户名密码，跟 Windows 密码没有任何关系——它只是 WSL 子系统里的账户。

还要配镜像加速。Docker Hub 的镜像服务器在国外，国内直连拉取经常超时。而 BiliNote 首次启动要拉后端、前端、Nginx 三个镜像，累计 1–2GB——不配加速，很可能卡在拉镜像这一步。所以在 Docker Desktop 的 Docker Engine 配置里加入国内 `registry-mirrors`，Apply & Restart 之后再拉。这一步是**网络适配**，不是项目本身的要求，但在这台机器上是能否往下走的前提。

## 第二步：拉源码、配 .env

克隆项目后，把 `.env.example` 复制为 `.env`，填入容器与运行时配置：

```env
BACKEND_PORT=8000
APP_PORT=3015
TRANSCRIBER_TYPE=fast-whisper
WHISPER_MODEL_SIZE=base
```

这里用「复制」而不是直接改 `.env.example`。`.env.example` 是模板，跟着源码走、会被 Git 跟踪；`.env` 才是本机实际用的配置，应该被 Git 忽略。这样既保留了官方模板不被污染，又让每台机器有自己的配置。更重要的是——**密钥和 Cookie 一旦写进被跟踪的文件就会泄露到 Git 历史**。

`.env` 只放容器与运行时配置——端口、路径、转写器类型。这些值的共同特点是「启动时读一次」，改完重启容器即可生效。

> 模型配置不在 .env 里
> 源码的 `.env.example` 并不包含 `OPENAI_API_KEY` / `OPENAI_API_BASE` / `LLM_MODEL`。这背后是 BiliNote 的设计选择——大模型的地址、Key、模型名属于运行时可变的业务配置，它选择放在界面「设置 → AI 模型配置」里填写并落库，而不是写进启动期 `.env`。所以别在这里找模型配置，也别硬塞进去（塞了也不会被读）。`.env` 只负责端口、路径、转写器这类容器级配置。

> 密钥与 Cookie 不要进 Git
> 界面里填的 API Key 存在 `backend/bili_note.db` 的 `providers` 表里，B 站 Cookie 存在 `backend/config/downloader.json` 里，都不写进 `.env`。仓库里只提交 `.env.example` 这份模板。真实凭据一旦提交进 Git，历史很难彻底清除，等于长期暴露——别把它们写进任何会被跟踪的文件。

## 第三步：三容器编排

`docker-compose.yml` 定义三个容器，对外只暴露 Nginx 的端口：

| 容器 | 角色 | 关键配置 |
| --- | --- | --- |
| `bilinote-backend` | 后端，含 faster-whisper、FFmpeg | 挂载 `./backend:/app`，`mem_limit: 4g`，健康检查 `/api/sys_health` |
| `bilinote-frontend` | 前端 | 仅 `expose: 80`，供 Nginx 内部访问 |
| `bilinote-nginx` | 网关 | 宿主机 `${APP_PORT}:80`，依赖 backend healthy |

```text
浏览器 → localhost:3015 → bilinote-nginx(:80) → 前端 / 后端容器
```

拆成三个容器而不是一个，是关注点分离。前端是静态资源、后端是 Python 服务、Nginx 是网关，三者的运行时、依赖、伸缩方式都不同。拆开后各自独立——前端改了不用动后端，后端崩了不影响 Nginx 继续返回页面。Compose 负责把它们编排在一起，对外看起来仍是一个服务。

只暴露 Nginx 的 3015。nginx 是唯一入口，前端和后端都不直接对宿主机开放。这样做有两个好处：一是外部只需记一个地址，不用关心内部有几个服务；二是**收窄攻击面**——后端容器不裸露在宿主机端口上，只能经网关访问。所以 `bilinote-frontend` 写的是 `expose: 80`（只在 Docker 内部网络可见），不是 `ports`（映射到宿主机）。

backend 挂 `mem_limit: 4g`，是被 8GB 显存和内存约束逼出来的保护。Whisper 首次加载模型时会吃掉一大块内存，如果不设上限，一次加载过大模型可能被系统的 OOM-killer 直接干掉——容器莫名退出还查不到原因。设了 4g 上限后，行为可预期：要么正常加载，要么明确报错，而不是被系统偷偷杀掉。**注意**：`WHISPER_MODEL_SIZE` 选 medium 及以上时要调大这个值，否则还是不够。

三个服务都设 `restart: unless-stopped`，是为了让服务能在机器重启后自己恢复。`unless-stopped` 的语义是「除非我手动停过，否则总是重启」——Docker Desktop 一启动，容器就自动跟起。选它而不是 `always`，是为了尊重「我主动停掉的容器就别再起来」这个意图。

后端设健康检查、并让 Nginx 依赖它。`depends_on: condition: service_healthy` 保证 Nginx 只在后端真正就绪后才启动。否则可能出现「页面能开、但所有接口都失败」的假成功——Nginx 起来了，后端还在初始化。

### 为适配本机环境做的改动

本地工作区里有一批改动，目的都是适配国内网络和接入本地模型，没有改动核心业务逻辑。要动源码，是因为官方项目面向的是能顺畅访问国外服务的环境，而这台机器在国内网络、且要接本地模型，有些地方不改就跑不通。逐项说明：

| 文件 | 改动 | 改动原因 |
| --- | --- | --- |
| `backend/Dockerfile` | 换阿里云 apt 源 | 构建镜像时容器要装 FFmpeg，用国外源会卡住甚至超时，换国内源才能稳定装完 |
| `docker-compose.yml` | 加 `HF_ENDPOINT=https://hf-mirror.com`、`HF_HUB_DISABLE_XET=1` | Whisper 模型从 Hugging Face 下载，国内直连慢；走镜像站。禁用 Xet 是因为 Xet 端点仍可能解析到不可达的 huggingface.co |
| `backend/app/routers/config.py` | 关闭 hf Xet 传输 | 同上，双保险——环境变量和代码层都关掉，避免某一层没生效 |
| `backend/app/db/builtin_providers.json` | 加 LM Studio 条目 | 让界面里能直接选到本地模型供应商，否则每次都要手填 |
| `README.md` | 加本地部署说明 | 把上述适配记下来，避免以后升级源码时忘记哪些是本地改的、被覆盖掉 |

另外新增了 `scripts/bili_watchlater.py`（稍后再看批处理脚本），以及一套让 AI 助手跨会话延续工作的上下文文件。

这些是「新增」而不是「改动」：它们是官方没有、本地为了自动化和协作而写的东西。批处理脚本是实际在用的工具，把稍后再看列表串成批量流程（用法见 [功能演示](/bilinote/features/)）；上下文文件是为了让 AI 助手接上进度（见 [上下文持久化](/deployment/task-persistence/)）。

## 第四步：启动与验证

一条命令拉起整套服务（首次会拉取约 1–2GB 镜像）：

```bash
docker compose up -d
docker compose ps
```

用 `-d`。`-d` 是 detached，让容器在后台运行。不加的话终端会被日志占住，关掉终端容器就跟着停。

第一次特别慢，是因为要把三个镜像从仓库完整拉到本地，1–2GB 的量按网速可能要几分钟。这不是卡死，耐心等即可——这也是第一步配镜像加速的意义所在。

看到三个容器都是 Up、backend 是 `healthy` 即可。浏览器访问 <http://localhost:3015> 出现界面，说明部署成功。

验证入口只能用那两个，这里是整篇最反直觉的地方。FastAPI 容器内部其实有 `/docs`、`/openapi.json`，但经 Nginx 对外访问时它们返回的是前端 HTML，不是接口文档。原因是 **Nginx 只把 `/api/` 和 `/static/` 这两类路径转发给后端，其余路径一律交给前端**——这是单页应用的常见做法（前端路由接管未知路径）。所以 `/docs` 被当成前端路由，返回了 `index.html`。对外部来说，真正可用的后端健康检查只有 `/api/sys_check` 和 `/api/sys_health`，两者都返回 200。这点必须搞清楚：如果拿 `/docs` 当健康检查，你会看到 200 却以为后端正常，实际上那只是前端页面——一个假阳性。

| 验证项 | 结果 |
| --- | --- | --- |
| 三容器状态 | `bilinote-backend/frontend/nginx` 全部 healthy |
| 页面访问 | `localhost:3015` 返回 HTTP 200 |
| 后端健康 | `/api/sys_health` 显示 backend、ffmpeg、db 均 ok |
| 转写模型 | `fast-whisper` 的 tiny 模型已就绪 |

## 第五步：接入模型

视频总结是重 token 任务。8GB 显存跑不动大模型做长文本总结，所以采用「本地 + 云端」混合分工：本地模型做轻量控制任务并兜底，云端大模型 API 做总结主力。

采用混合、而不是二选一。全本地——显存不够，总结质量差；全云端——依赖外部服务和额度，且 Key 泄露风险高。混合方案让两者各干擅长的事：本地能离线兜底、处理轻量任务；云端负责吃 token 的总结环节。两套配置**相互独立**：

```text
BiliNote  → 云端渠道（在 Web 设置里改）
Codex CLI → AI 助手自己的渠道（在自己的 config.toml 里改）
```

两套配置相互独立——BiliNote 和 Codex 是两个独立进程，各有各的模型配置，改一个不会影响另一个——但反过来，**在一个里改了出问题，别去另一个里找原因**。还有一个细节：切渠道时模型名要和供应商匹配，否则上游会拒绝请求。OpenAI 兼容接口里，`base_url` 决定打到哪家，`model` 决定用哪个模型，两者必须是一套；错配就像拨对了号码却报了别人的名字，上游直接拒绝。

配置入口在「设置 → AI 模型配置」，接口兼容 OpenAI 格式，填供应商、API Key、Base URL、模型名，测试连通性后保存。先「测试连通性」，是因为它能在正式跑任务前就暴露地址错、Key 失效、格式不兼容等问题，避免任务跑到一半才失败。

> 一个排查原则
> 云端接口返回错误时，不要只看状态码，要看返回体里的 `code` 和 `message`。同一个状态码可能对应额度不足、限流或模型名不匹配等不同情况，处理完全不同。详见 [问题清单](/troubleshooting/issues/)。

## 第六步：配置 B 站 Cookie

「稍后再看」需要登录态。有效的做法是从浏览器实际发出的请求里复制**完整 Cookie 请求头**，而不是手拼三个字段：

1. 在浏览器里**真正登录 B 站**，确认右上角有头像、稍后再看列表能打开；
2. `F12` → Network → 勾选 Preserve log → 刷新稍后再看页面；
3. 找到 `x/v2/history/toview/web` 请求，点 Headers → Request Headers → Cookie；
4. 复制 `Cookie:` 后面的整串值（约 22 个字段）；
5. 粘贴到 BiliNote「设置 → 下载配置 → 哔哩哔哩」保存。

不能只用三个字段（`SESSDATA`/`bili_jct`/`DedeUserID`）。这三个是**必要但不充分**条件——B 站的风控还需要 `buvid3`、`buvid4`、`bili_ticket`、`buvid_fp` 这些设备指纹和票据字段，缺了就被判为未登录。所以必须从真实请求里复制完整请求头，而不是手工拼装。

从 Network 复制、而不是用 Console 的 `document.cookie`，是因为 `SESSDATA` 是 HttpOnly Cookie，JavaScript 读不到，`document.cookie` 拿到的必然是不完整的。只有 Network 面板里浏览器**实际发出的请求头**才是完整的。

第一步是「确认真的登录了」。如果浏览器里根本没登录 B 站，复制到的全是匿名 Cookie（只有 `buvid3`、`bili_ticket` 这类，没有 `SESSDATA`/`bili_jct`/`DedeUserID`）。把未登录的 Cookie 填进去，怎么验证都会失败——所以先确认登录态，再谈复制，顺序不能反。

验证要用 curl、不用 PowerShell。PowerShell 的 `Invoke-WebRequest` 传 Cookie 头时会解析异常，明明有效却仍报未登录；而用 curl 直连同一接口能正常返回登录态和稍后再看列表。**验证工具的误报会误导判断**——所以定下一条：有效性以 curl 直连为准。

Cookie 会过期，过期后需重新抓取。凭据不进 Git、不进聊天、不进日志——Cookie 等同于账号登录态，泄露出去别人就能以你的身份操作 B 站。

> 一条安全教训
> 让 AI 助手处理 Cookie 时要划清边界：禁止它操作浏览器配置文件、禁止读取浏览器 Cookie，遇到 Cookie 问题只报告不动手。曾发生过 AI 为读 Cookie 而操作浏览器配置、导致登录态丢失的事故，所以这条禁令要写进规则里。

## 第七步：跑通第一条笔记

链路里其实有两条转写路径，BiliNote 会**优先抓平台官方 AI 字幕**，有字幕就跳过音频下载和 faster-whisper；只有无字幕视频才走本地转写。

优先用平台字幕：省算力、省时间、准确率还更高。既然 B 站自己带了字幕，就没必要在这台只有 8GB 显存的机器上再跑一遍 Whisper。

还要专门验证本地转写。优先用平台字幕意味着默认链路里 Whisper 可能根本没被触发。要确认本地转写真的可用，得找一条无字幕视频，逼着链路走「无字幕 → 下载音频 → faster-whisper」这条路。判断走了哪条靠日志和转写产物里的 `raw` 结构（faster-whisper 的 `TranscriptionInfo`），不靠不存在的 `source` 字段——产物顶层只有 `language`、`full_text`、`segments`、`raw`，要加字段得改代码。

稍后再看用脚本批处理，单个/批量只靠 `--limit` 切换：

```bash
python scripts/bili_watchlater.py \
  --provider-id <你的渠道ID> \
  --model-name <你的模型名> \
  --quality fast --format toc --format link --format summary \
  --limit 1 --timeout 1800
```

先跑 `--limit 1`，是验证策略。整条链路涉及 Cookie、接口、转写、模型总结多个环节，任一个失败都会中断。先用一条把全链路跑通，能最快定位问题；通了再谈批量，避免一次跑几百条中途失败难排查。

- `--limit 1` 处理列表第一条；`--limit 0`（默认）处理整个列表；`--limit N` 处理前 N 条。
- 已成功的会自动跳过：脚本会查数据库里每个视频最新的任务状态，成功的直接跳过——这样重复跑不会重复生成、重复烧 token。失败任务默认也跳过，重试要显式加 `--retry-failed`，避免把已知失败的反复提交。
- 没有指定单个视频的参数：脚本的实现就是遍历稍后再看列表再切片，没有"指定某个视频"的入口。所以指定单个要么把它挪到列表第一位，要么直接调 `POST /api/generate_note`。
- **一个容易误解的点**：`--limit N` 取的是列表**前 N 条**，不是"未处理的前 N 条"。如果前 5 条都成功了，再跑 `--limit 5` 还是那 5 条、然后全部跳过，**不会自动往后处理**。要真正往后，得把已处理的从稍后再看里移除（列表缩短，第 6 条变成第 1 条），或干脆 `--limit 0` 一次跑完。

笔记产物分两处：过程文件（任务状态、转写与音频缓存）落在 `backend/note_results/`，每个任务一组 `*_markdown.md`、`*_transcript.json`、`*_audio.json`；整理后的正式 Markdown 统一输出到 `notes/`，按「发布日期 + 视频标题」命名，方便按时间浏览。产物里判断不出用了哪个模型：笔记 JSON 只记录内容，不写模型名。所以判断总结走没走新渠道，靠的是「同一任务之前失败、换渠道后成功」这个事实，而不是产物字段——这也是产物不记模型名带来的局限。

> 提交参数的小坑
> `generate_note` 显式传 `style: null` 会被 Pydantic 拒绝（422，任务根本不会创建）。接口把 `style` 定义为可选字符串，`null` 不满足类型校验；省略该字段、或传 `"minimal"` 这样的合法值即可。

## 重启后如何继续

整理成固定五步，重启后照着走即可：

1. **等 Docker Desktop 完全启动**（托盘图标不再转圈）；容器依赖 Docker 引擎，引擎没就绪时 `docker compose ps` 看不到正确状态。
2. **确认容器**：`docker compose ps` 看三个容器是 Up、backend 是 healthy；若 Exited 则 `docker compose up -d`。不用每次手动 up：`unless-stopped` 让容器自动跟起，只有异常退出才需要手动拉。
3. **打开网页**：<http://localhost:3015>，或访问 `/api/sys_health` 确认后端就绪。用 `/api/sys_health` 而不是 `/docs`：见第四步，后者经 Nginx 返回的是前端页面。
4. **Cookie 一般不用管**：它随 `backend/` 目录持久化，重启不丢；只有报未登录时才去网页重存。Cookie 存在 `backend/config/downloader.json`，而整个 `backend/` 是挂载进容器的，宿主机文件还在，重启不会重置。
5. **开始总结**：先用 `--limit 1` 跑一条验证，通了再谈批量。重启后环境和登录态可能有变化，先用一条探活比直接批量稳。

> 本地模型例外
> LM Studio 的 Model Server 没有自启功能。当前总结走云端渠道，不需要开它；只有明确要用本地模型时才手动打开并 Start Server。它不像容器那样自启，是因为它是普通的 Windows 桌面程序，不在 Docker Compose 的编排范围内。

## 踩过的坑，一句话版

- **错误码要看返回体**：同一个状态码可能是限流、额度不足或模型不支持，处理完全不同——看 `code` / `message`，别只看状态码。
- **Cookie 未登录两层原因**：浏览器没登录 + 验证工具解析问题，先确认登录态再谈复制，验证以 curl 为准。
- **代理连环故障**：清掉失效代理解决连接错误，随后暴露账号层面的问题，是两件独立的事，别当成同一个问题查。
- **模型名要匹配渠道**：切了渠道却没改模型名，上游会拒绝；改了模型名要重启 AI 助手才生效。
- **提交参数**：`generate_note` 显式传 `style: null` 会被 422 拒绝，省略该字段即可。
- **两条转写路径别混淆**：优先平台字幕、无字幕才走 Whisper；判断走了哪条靠日志和 `raw` 结构，不靠不存在的 `source` 字段。
- **产物不记模型名**：判断总结走没走新渠道，靠「同一任务之前失败、换渠道后成功」这个事实。
- **AI 助手的操作要留痕**：它说「已恢复」不等于真恢复，关键操作要自己回读验证；凭据类信息交给 AI 时要有明确禁令。

## 结语

回看整个过程，真正花时间的不是装软件，而是处理那些「设计上应该这样、实际却不是这样」的落差——Cookie 到底怎么算有效、错误码到底什么意思、字幕走的是哪条路径、配置声明和运行事实哪里对不上。这些落差如果只记「怎么做」，下次换台机器、换个会话还得重踩一遍；只有把每一步**背后的原因**也写下来，部署过程才从「碰巧跑通一次」变成「换一次会话还能接着干」。

这需要的不是某个工具的使用技巧，而是**把状态从不可靠的地方拿出来，放到可靠的地方**的工程习惯——把口头的「应该可以」换成可复现的「确认如此」，把配置文件的声明换成健康检查结果，把 AI 的「已完成」换成自己回读过的事实。
