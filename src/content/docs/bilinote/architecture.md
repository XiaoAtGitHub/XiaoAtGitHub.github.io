---
title: 系统架构
description: 混合推理架构、容器编排与上下文持久化的整体设计。
---

这套系统最核心的设计是**混合推理**：把不同类型的工作交给最合适的执行环境。

## 整体架构

```text
┌──────────────────────────────────────────────┐
│                  使用入口                     │
│  BiliNote Web (localhost:3015)  +  Codex CLI │
└───────────────┬──────────────────┬───────────┘
                │                  │
       视频总结链路            轻量控制链路
                │                  │
┌───────────────▼───────┐  ┌───────▼──────────────┐
│  Docker Compose          │  │  Codex CLI (--oss)   │
│  ├─ bilinote-frontend    │  │  ↑ 通过 CC Switch    │
│  ├─ bilinote-backend     │  │     切换模型来源      │
│  └─ bilinote-nginx       │  └───────┬──────────────┘
│  (Nginx 映射 3015→80) │          │
└───────────────┬───────┘          │
                │                  │
      ┌─────────▼─────────┐        │
      │ faster-whisper    │        │
      │ + FFmpeg(镜像内置) │        │
      └─────────┬─────────┘        │
                │                  │
      ┌─────────▼──────────────────▼──────┐
      │         模型层（两条路径）          │
      │  本地：LM Studio :1234 / llama.cpp │
      │  云端：智谱 GLM 免费 API            │
      └───────────────────────────────────┘
```

## 分层说明

### 应用层

BiliNote 以三个容器运行（名称与官方 `docker-compose.yml` 一致）：`bilinote-frontend`（前端）、`bilinote-backend`（后端）、`bilinote-nginx`（网关）。Nginx 把宿主机的 3015 端口映射到容器 80 端口，是对外唯一入口。

### 处理层

音频处理由 faster-whisper 承担，FFmpeg 已内置在镜像中（因此 `.env` 里的 `FFMPEG_BIN_PATH` 留空即可）。Whisper 模型源码默认用 `base`，显存紧张时可降为 `tiny`。

### 模型层

这是架构的关键。两条推理路径并存且互不干扰：

- **本地路径** —— LM Studio 或 llama.cpp 加载本地模型，监听 `1234`（LM Studio）或 `8080`（llama.cpp）端口
- **云端路径** —— 智谱 GLM 的 OpenAI 兼容接口

**分工原则**：本地模型负责轻量控制任务（如驱动 Codex CLI 做自动化操作），云端 API 负责视频总结这类重 token 任务。

> 容器访问宿主机服务的关键点。
> BiliNote 跑在 Docker 容器里，容器内的 `localhost` 不是宿主机。要访问宿主机上的 LM Studio，必须用 `host.docker.internal:1234`，而不是 `localhost:1234`。这是最容易踩的坑之一。

### 工具链层

Codex CLI 作为 AI 编程助手，通过 CC Switch 管理多个 API 源并实现本地/云端模型热切换。项目上下文用 `AGENTS.md`（长期规则）+ `project-context.md`（持续追加的进度记录）实现跨会话延续。详见 [上下文持久化](/deployment/task-persistence/)。

## 关键取舍

1. **Agent 自主决策 → 固定流程脚本**：早期设想让 Agent 操控浏览器完成所有步骤，实际收敛为固定链路用脚本串、Agent 只做轻量控制，可靠性更高。
2. **纯本地 → 混合推理**：8GB 显存跑不动长文本总结，云端 API 又有 429 限流，两者结合并用本地兜底。
3. **GGUF 一份文件多处复用**：同一个 `.gguf` 文件，LM Studio 和 llama.cpp 都能加载，无需重复下载或转格式。
