---
title: 系统架构
description: 混合推理架构、容器编排与上下文持久化的整体设计。
---

这套系统最核心的设计是**混合推理**：把不同类型的工作交给最合适的执行环境。

## 整体架构

图中每一步都从终端的 Codex CLI 这一个入口出发，顺着箭头往下走。颜色用来区分不同环节；「有平台字幕 / 无平台字幕」处会分出两条路径，最后回到日志闭环。

![系统架构流程图：从 Codex CLI 入口，经准备、批处理脚本、容器网关、字幕/转写分支、云端总结，到笔记产物，再回写日志闭环的完整链路](/architecture-flow.svg)

## 分层说明

### 应用层

BiliNote 以三个容器运行（名称与官方 `docker-compose.yml` 一致）：`bilinote-frontend`（前端）、`bilinote-backend`（后端）、`bilinote-nginx`（网关）。Nginx 把宿主机的 3015 端口映射到容器 80 端口，是对外唯一入口。

### 处理层

音频处理由 faster-whisper 承担，FFmpeg 已内置在镜像中（因此 `.env` 里的 `FFMPEG_BIN_PATH` 留空即可）。Whisper 模型源码默认用 `base`，显存紧张时可降为 `tiny`。

### 模型层

这是架构的关键。两条推理路径并存且互不干扰：

- **本地路径** —— LM Studio 或 llama.cpp 加载本地模型，监听 `1234`（LM Studio）或 `8080`（llama.cpp）端口
- **云端路径** —— 云端大模型 API 的 OpenAI 兼容接口

**分工原则**：本地模型负责轻量控制任务（如驱动 Codex CLI 做自动化操作），云端 API 负责视频总结这类重 token 任务。

> 容器访问宿主机服务的关键点。
> BiliNote 跑在容器里，访问宿主机的 LM Studio 要用 `host.docker.internal` 而非 `localhost`，详见 [后端服务与接口](/development/fastapi/)。

### 工具链层

Codex CLI 作为 AI 编程助手，通过 CC Switch 管理多个 API 源并实现本地/云端模型热切换。项目上下文用 `AGENTS.md`（长期规则）+ `project-context.md`（持续追加的进度记录）实现跨会话延续。详见 [上下文持久化](/deployment/task-persistence/)。

## 关键取舍

1. **Agent 自主决策 → 固定流程脚本**：早期设想让 Agent 操控浏览器完成所有步骤，实际收敛为固定链路用脚本串、Agent 只做轻量控制，可靠性更高。
2. **纯本地 → 混合推理**：8GB 显存跑不动长文本总结，云端服务也可能临时不可用，两者结合并用本地兜底。
3. **GGUF 一份文件多处复用**：同一个 `.gguf` 文件，LM Studio 和 llama.cpp 都能加载，无需重复下载或转格式。
