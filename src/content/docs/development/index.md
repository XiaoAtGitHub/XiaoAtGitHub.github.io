---
title: 本栏目说明
description: 转写链路、音视频处理与 AI 编程工作流的工程实践。
---

这个栏目记录三类实践：视频处理链路上的工具、以及贯穿整个项目的 AI 编程工作流。

## 文章导航

| 主题 | 内容 | 文章 |
| --- | --- | --- |
| 语音转写 | faster-whisper 的模型选择与配置 | [faster-whisper](/development/faster-whisper/) |
| 音视频处理 | FFmpeg 在容器中的使用 | [FFmpeg](/development/ffmpeg/) |
| 后端对接 | BiliNote 服务与 OpenAI 兼容接口 | [后端服务与接口](/development/fastapi/) |
| 编程工作流 | Codex CLI + CC Switch + 上下文管理 | [AI 编程工作流](/development/ai-workflow/) |

## 贯穿链路的两个约束

**第一，格式对齐。** 语音识别模型要求 16kHz 单声道输入，FFmpeg 的预处理参数不是随手写的，而是为了满足下游约定。

**第二，耗时操作与轻量操作分工。** 视频下载、转码、转写是重活，交给 BiliNote 的工具链；定时拉取列表、生成 prompt、自动化部署这类轻活，交给本地模型驱动的 AI 助手。

## 一个额外收获

这个项目不只是「部署了一个应用」，还摸索出一套**让 AI 助手真正能干活、且跨会话不丢上下文**的工作方式。这部分对「AI 应用开发工程师」这个岗位尤其相关，单独写在 [AI 编程工作流](/development/ai-workflow/)。
