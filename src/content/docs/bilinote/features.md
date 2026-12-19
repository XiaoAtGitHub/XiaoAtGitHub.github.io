---
title: 功能演示
description: BiliNote 实际跑通后的使用流程与能力说明。
---

这一页记录 BiliNote 对本项目已验证的实际能力与使用方式，更多功能待验证后添加。

## 访问方式

BiliNote 通过 Docker Compose 部署在本机，浏览器访问 `http://localhost:3015` 进入界面（容器内部 80 端口映射到宿主机 3015）。

## 核心使用流程

1. **配置模型** —— 进入「设置 → AI 模型配置」，填入模型供应商、API Key、Base URL 和模型名，点「测试连通性」确认可用，保存后刷新模型列表并选择启用的模型。
2. **配置 B 站 Cookie** —— 在设置中填入 B 站登录凭证，用于拉取需要登录才能访问的视频信息。
3. **生成笔记** —— 在首页输入视频链接，系统完成音频下载、转写与总结，产出结构化笔记。

> 关于模型配置
> 项目接入了两类模型：本地 LM Studio 推理服务，以及云端大模型 API。两者都是 OpenAI 兼容接口，配置方式一致，切换只改地址和模型名。详见 [云端模型 API](/ai-models/cloud-api/)。

## 已实现的能力

| 能力 | 实现方式 |
| --- | --- |
| 公开视频生成笔记 | 直接给链接，走平台字幕或本地转写 |
| 平台字幕路径 | BiliNote 优先抓 B 站官方 AI 字幕，有字幕时跳过 Whisper |
| 本地 Whisper 转写 | 无字幕视频走 faster-whisper 转写 |
| 稍后再看批量处理 | 脚本读列表 → 去重 → 逐条生成 |
| 结构化笔记生成 | 云端大模型 API 总结 |
| 多容器一键启动 | Docker Compose 编排三容器 |

## 稍后再看批处理脚本

BiliNote 原生界面是一次处理一个视频。项目里另写了一个本地脚本 `scripts/bili_watchlater.py`，把「稍后再看」列表串成批处理流程——这是本项目在开源代码之上新增的自动化工具，不在上游仓库里。

它做的事：读 B 站「稍后再看」列表 → 查任务库去重 → 逐条调用 `generate_note` → 轮询状态直到出结果。几个设计要点：

- **去重**：处理前查 `bili_note.db` 里每个视频最新的任务状态，已成功的跳过、失败默认也跳过（要重试加 `--retry-failed`），避免重复烧 token。
- **单个/批量靠 `--limit`**：`--limit 1` 处理列表第一条，`--limit 0`（默认）处理整个列表，`--limit N` 处理前 N 条。注意取的是列表**前 N 条**，不是"未处理的前 N 条"——已成功的会跳过，但不会自动往后补位。
- **没有指定 bvid 的入口**：脚本遍历列表再切片，想处理某个具体视频，要么把它挪到列表第一位，要么直接调 `POST /api/generate_note`。
- **零第三方依赖**：只用 Python 标准库，Windows 下 `.bat` 是参数透传的包装。

一个典型调用：

```bash
python scripts/bili_watchlater.py \
  --provider-id <你的渠道ID> --model-name <你的模型名> \
  --quality fast --format toc --format link --format summary \
  --limit 1 --timeout 1800
```

> 部署与配置环节均已批量验证通过。
<img width="865" height="567" alt="image" src="https://github.com/user-attachments/assets/f463b312-f0bb-48a0-af58-9283cd18219d" />

<img width="1640" height="1488" alt="image" src="https://github.com/user-attachments/assets/432940d4-2093-4fd8-a764-080d54cade84" />

## Cookie 配置要点

B 站 Cookie 必须包含 `SESSDATA`、`bili_jct`、`DedeUserID` 这三个登录字段，但**只填这三个不够**——那样会返回 `-101`（未登录）。有效的是浏览器实际发出的**完整 Cookie 请求头**（约 22 个字段，还含 `buvid3`、`buvid4`、`bili_ticket`、`buvid_fp` 等）。

获取方式：

1. 在浏览器里**真正登录 B 站**，确认右上角有头像、稍后再看列表能打开；
2. `F12` → **Network / 网络** → 勾选 Preserve log → 刷新稍后再看页面；
3. 找到 `x/v2/history/toview/web` 这个请求，点 **Headers → Request Headers → Cookie**；
4. 复制 `Cookie:` 后面的**整串值**（不要只复制 `SESSDATA`，也不要用 Console 里的 `document.cookie`——`SESSDATA` 是 HttpOnly，那样拿不到完整的）；
5. 粘贴到 BiliNote「设置 → 下载配置 → 哔哩哔哩」保存。

> 前提：浏览器必须真的登录了。
> 如果报 `-101`（未登录），先确认浏览器里的 B 站登录态，再复制 Cookie——没登录时抓到的全是匿名 Cookie。另外 PowerShell 的 `Invoke-WebRequest` 传 Cookie 头可能解析异常，验证有效性优先用 curl 直连。

> Cookie 会过期。
> 过期后 BiliNote 会报权限错误，需要重新抓取填写。不要把真实 Cookie 提交进 Git 仓库，也不要贴进聊天或日志。
