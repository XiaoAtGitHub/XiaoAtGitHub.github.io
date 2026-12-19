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
> 项目先后接入过两套模型：本地 LM Studio 推理服务，以及云端智谱 GLM 免费 API。两者都是 OpenAI 兼容接口，配置方式一致，切换只改地址和模型名。详见 [云端模型 API](/ai-models/cloud-api/)。

## 已验证的能力

> 下面只列**实测跑出过结果**的能力。「配置完成」不等于「跑通」，未经验证的环节不计入。详见 [重新走一遍：新旧结论对照](/troubleshooting/retest-audit/)。

| 能力 | 实现方式 | 状态 |
| --- | --- | --- |
| 公开视频生成笔记 | 直接给链接，走平台字幕或本地转写 | 已跑通（`BV1ox421k7Qp`） |
| 平台字幕路径 | BiliNote 优先抓 B 站官方 AI 字幕 | 已验证（有字幕视频跳过 Whisper） |
| 本地 Whisper 转写 | faster-whisper，无字幕视频走这条 | 已验证（`BV13z4y1C7BT`，3.77 秒转写） |
| 稍后再看完整流程 | 脚本读列表 → 去重 → 逐条生成 | 已跑通（`BV1bK411x7Ze`、`BV1NJ4m1N73Y`） |
| 结构化笔记生成 | 云端模型总结（当前 100milionseek） | 已跑通 |
| 多容器一键启动 | Docker Compose | 已验证三容器运行 |


> 部署与配置环节均已批量验证通过。
<img width="865" height="567" alt="image" src="https://github.com/user-attachments/assets/f463b312-f0bb-48a0-af58-9283cd18219d" />

<img width="1640" height="1488" alt="image" src="https://github.com/user-attachments/assets/432940d4-2093-4fd8-a764-080d54cade84" />

## Cookie 配置要点

B 站 Cookie 必须包含 `SESSDATA`、`bili_jct`、`DedeUserID` 这三个登录字段，但**只填这三个不够**——实测那样会返回 `-101`（未登录）。有效的是浏览器实际发出的**完整 Cookie 请求头**（约 22 个字段，还含 `buvid3`、`buvid4`、`bili_ticket`、`buvid_fp` 等）。

获取方式（实测可用）：

1. 在浏览器里**真正登录 B 站**，确认右上角有头像、稍后再看列表能打开；
2. `F12` → **Network / 网络** → 勾选 Preserve log → 刷新稍后再看页面；
3. 找到 `x/v2/history/toview/web` 这个请求，点 **Headers → Request Headers → Cookie**；
4. 复制 `Cookie:` 后面的**整串值**（不要只复制 `SESSDATA`，也不要用 Console 里的 `document.cookie`——`SESSDATA` 是 HttpOnly，那样拿不到完整的）；
5. 粘贴到 BiliNote「设置 → 下载配置 → 哔哩哔哩」保存。

> 前提：浏览器必须真的登录了。
> 曾反复报 `-101`，根因是浏览器里根本没登录 B 站，Copy 到的全是匿名 Cookie。先确认登录态，再谈复制。另外 PowerShell 的 `Invoke-WebRequest` 传 Cookie 头可能解析异常，验证有效性优先用 curl 直连。详见 [重新走一遍：新旧结论对照](/troubleshooting/retest-audit/)。

> Cookie 会过期。
> 过期后 BiliNote 会报权限错误，需要重新抓取填写。不要把真实 Cookie 提交进 Git 仓库，也不要贴进聊天或日志。
