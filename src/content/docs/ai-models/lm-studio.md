---
title: LM Studio
description: 本地推理服务搭建、模型目录管理与跨工具文件复用。
---

LM Studio 在这个项目里承担本地推理服务的角色：加载 GGUF 模型，对外提供一个 OpenAI 兼容的接口（默认监听 `localhost:1234`）。

## 它能解决什么

- 图形界面选模型、调参数，不用记命令行
- 自带模型下载器与目录管理
- 一键开启 Model Server，让 BiliNote 和 Codex CLI 都能调用本地模型

## 模型下载与目录管理

实践中模型文件下载后遇到过一个典型问题：**下载路径没生效，文件跑到了 C 盘而不是设定的 D 盘**。原因是设置环境变量的那行命令与下载命令不在同一个终端会话里。

正确的做法是两步放在同一个 PowerShell 会话：

```powershell
$env:MODELSCOPE_CACHE = "D:\AI"
modelscope download --model <发布者>/<模型>-GGUF --include "*Q4_K_M*"
```

- 只拉取 Q4_K_M 那一个文件，不会把其他量化版本一起拖下来
- 想永久生效用 `setx MODELSCOPE_CACHE "D:\AI"`，但要重开终端才生效

下载完成后，把 `.gguf` 文件所在目录加入 LM Studio 的 Model Directories，模型就会出现在 My Models 里。

> 一份 `.gguf` 文件两处用。LM Studio 加载的同一个 `.gguf` 文件，llama.cpp 也能直接用 `llama-server -m "路径"` 指向它。所以模型只下一份，两个工具复用。

## 推理服务的关键参数

加载模型时的几个参数影响能否跑起来和速度：

```text
GPU 卸载层数               → 放进显存的层数
MoE 权重强制放到 CPU 的层数 → 最关键，缓解显存不足
上下文长度                 → 按需设置，越大越吃资源
```

其中 MoE 权重卸载参数对速度影响最大——这是 MoE 模型在有限显存下部署的核心技巧。详见 [Qwen 本地部署](/ai-models/qwen-local/)。

## 启动服务的两种方式

- **LM Studio**：图形界面点 Start Server，确认监听 `localhost:1234`
- **llama.cpp**：命令行启动 `llama-server.exe`，默认监听 `8080`，Codex 直连会报 404，需要 CC Switch 做协议转换

> 服务不会开机自启。
> LM Studio 的 Model Server 需要每次手动点启动；它没有自动启动功能。BiliNote 容器则可以通过 Compose 的 `restart: unless-stopped` 实现自启。详见 [上下文持久化](/deployment/task-persistence/) 中的重启流程。

## 与上层应用的配合

- **BiliNote** 在容器里，通过 `host.docker.internal:1234/v1` 访问 LM Studio（容器内的 `localhost` 指向自己，访问不到宿主机，详见 [后端服务与接口](/development/fastapi/)）
- **Codex CLI** 在宿主机，直接连 `localhost:1234`，配置 `model_provider = "lmstudio"`

> 配置坑。
> Codex 的 `config.toml` 里 `lmstudio` 是内置保留 ID，不要手动加 `[model_providers.lmstudio]` 区块，详见 [踩坑记录](/troubleshooting/issues/)。
