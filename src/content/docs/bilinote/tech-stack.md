---
title: 技术栈
description: BiliNote 各环节使用的工具、版本与选型角色。
---

BiliNote 是一条端到端的视频智能总结链路：**B 站视频获取 → FFmpeg 音频处理 → faster-whisper 语音转写 → 大模型总结 → 结果持久化**。下表按环节列出用到的工具及其角色。

## 分层技术栈

| 层次 | 工具 | 在项目中的角色 |
| --- | --- | --- |
| 应用与后端 | Python / FastAPI | 串起视频获取、转写、总结的端到端流程，提供服务接口 |
| 视频获取 | B 站视频获取 | 取得待处理的视频源 |
| 音频处理 | FFmpeg | 从视频中抽取音频，供语音转写使用 |
| 语音转写 | faster-whisper | 音频转文字 |
| 本地推理 | LM Studio + Qwen 系列模型 | 加载 GGUF（Q4_K_M 量化）模型，通过 CPU/GPU 混合加载适配 8GB 显存设备 |
| 云端模型 | 智谱 GLM | 承担视频总结等任务，通过 OpenAI 兼容接口接入 |
| 服务切换 | 模型配置 + 备用模型 | 按任务需求与硬件条件切换本地/云端服务，针对 API 429 限流配置备用模型 |
| 容器编排 | Docker + Docker Compose | 部署 Backend、Frontend、Nginx 三个容器 |
| 网关 | Nginx | 容器服务转发 |
| 任务持久化 | 按 `task_id` 存储 | 保存任务状态、转写数据及 Markdown 摘要 |
| AI 编程 | Codex CLI | 辅助开发与项目上下文管理 |

## 选型思路

这条链路的选型围绕两个现实约束展开：**本地硬件（8GB 显存）** 与 **任务性质差异**。

- **模型量化选 Q4_K_M**：在显存占用与模型能力之间取得平衡，使大模型能在 8GB 显存设备上以 CPU/GPU 混合方式加载运行 → [GGUF 量化](/ai-models/gguf/)
- **本地 + 云端混合**：本地模型负责轻量任务，云端 GLM 承担重 token 的视频总结；两者都走 OpenAI 兼容接口，切换成本低 → [云端模型 API](/ai-models/cloud-api/)
- **限流兜底**：云端 API 出现 429 限流时配置备用模型，保证链路可用 → [踩坑记录](/troubleshooting/issues/)
- **容器化交付**：三容器编排让部署可复现，`task_id` 持久化让任务可追踪 → [Docker Compose](/deployment/docker-compose/)、[任务持久化](/deployment/task-persistence/)

## 模型与版本

以下按实践记录（1.docx）填写：

```text
本地模型：Qwen3.6-35B-A3B（型号待核实）
量化等级：GGUF Q4_K_M
加载方式：CPU/GPU 混合，适配 8GB 显存设备
云端模型：智谱 GLM（OpenAI 兼容接口，具体 flash 版本待核实）
语音转写：faster-whisper
后端：Python / FastAPI
```

> [!CAUTION] 型号与数字待核实
> 上述型号与推理速度来自实践记录，部分表述前后不一致（如速度出现过「约 28-32 tokens/s」与「120-136 tokens/s」两种说法），部分型号名在公开资料中无法确认。面试前请按你的实际环境核实后再对外展示。
