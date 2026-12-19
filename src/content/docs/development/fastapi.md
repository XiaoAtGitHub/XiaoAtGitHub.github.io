---
title: 后端服务与接口
description: BiliNote 后端服务的接入方式与 OpenAI 兼容接口配置。
---

这一页记录项目里与「后端服务 / API」相关的实际工作。需要坦白说明的是：**BiliNote 的后端是开源项目自带的，本项目的重点不是编写后端代码，而是理解它的接口形态并完成对接配置**。

## 后端服务的角色

BiliNote 以后端容器（`bilinote-backend`）提供服务，前端通过它完成视频解析、任务调度和笔记生成。整个后端跑在 Docker Compose 编排的三容器架构里，对外由 Nginx 容器统一暴露端口。

## OpenAI 兼容接口的对接

项目里真正大量接触的，是 **OpenAI 兼容接口**这种对接模式。无论是本地 LM Studio、llama.cpp，还是云端智谱 GLM，都提供 OpenAI 兼容的 API，因此上层配置方式统一：

```text
Base URL  →  模型服务地址
API Key   →  凭证（本地服务随便填非空值即可）
Model     →  模型名
```

这种「一套接口、多种实现」的设计，让本地与云端模型可以热切换，而不用改应用代码。

### 本地服务的特殊性

本地 LM Studio 的 Model Server 默认不校验 API Key，所以 Key 填任意非空值（如 `whatever`）即可通过。这几项是在 BiliNote 界面的「设置 → AI 模型配置」里填写的：

```text
Base URL  →  http://host.docker.internal:1234/v1
API Key   →  whatever
Model     →  <实际模型名>
```

> `host.docker.internal` 是关键。
> 容器内的 `localhost` 指向容器自己，访问不到宿主机的 LM Studio。必须用 `host.docker.internal`。这是容器对接宿主机服务最常踩的坑。

## 配置入口：界面与 .env 各管一块

这里要分清两类配置，它们不在同一个地方：

- **模型配置**（地址 / Key / 模型名）→ 在 BiliNote 界面的「设置 → AI 模型配置」里填写，应用保存后生效。源码的 `.env.example` 并没有 `OPENAI_API_KEY` / `OPENAI_API_BASE` / `LLM_MODEL` 这些行。
- **容器级配置**（端口 / 路径 / 转写器）→ 通过 `.env` 文件管理。`docker-compose.yml` 用 `${变量名}` 读取同目录的 `.env` 并注入容器：

```yaml
environment:
  - BACKEND_PORT=${BACKEND_PORT}
  - BACKEND_HOST=${BACKEND_HOST}
```

理解「什么配置归界面、什么配置归 `.env`」，是读懂这个项目配置结构的关键。

## 工程要点

- 分清「开发应用」与「部署/对接应用」，如实描述各自做了什么
- OpenAI 兼容接口大幅降低了模型切换成本
- 容器与宿主机通信要用 `host.docker.internal`
- 容器级配置集中在 `.env`，模型配置走应用界面，两者不要混为一谈
