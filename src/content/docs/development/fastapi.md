---
title: 后端服务与接口
description: BiliNote 后端服务的接入方式与 OpenAI 兼容接口配置。
---

这一页记录项目里与「后端服务 / API」相关的实际工作。需要坦白说明的是：**BiliNote 的后端是开源项目自带的，本项目的重点不是编写后端代码，而是理解它的接口形态并完成对接配置**。

## 后端服务的角色

BiliNote 以后端容器（`bili-backend`）提供服务，前端通过它完成视频解析、任务调度和笔记生成。整个后端跑在 Docker Compose 编排的三容器架构里，对外由 Nginx 容器统一暴露端口。

> [!NOTE] 为什么这样写
> 求职作品集里最忌讳把「部署和对接现成服务」写成「从零开发后端」。这里如实写清楚边界：我做的是配置与集成，不是核心业务代码开发。

## OpenAI 兼容接口的对接

项目里真正大量接触的，是 **OpenAI 兼容接口**这种对接模式。无论是本地 LM Studio、llama.cpp，还是云端智谱 GLM，都提供 OpenAI 兼容的 API，因此上层配置方式统一：

```text
Base URL  →  模型服务地址
API Key   →  凭证（本地服务随便填非空值即可）
Model     →  模型名
```

这种「一套接口、多种实现」的设计，让本地与云端模型可以热切换，而不用改应用代码。

### 本地服务的特殊性

本地 LM Studio 的 Model Server 默认不校验 API Key，所以 Key 填任意非空值（如 `whatever`）即可通过。在容器里访问宿主机的服务要用特殊域名：

```env
OPENAI_API_KEY=whatever
OPENAI_API_BASE=http://host.docker.internal:1234/v1
LLM_MODEL=<实际模型名>
```

> [!CAUTION] `host.docker.internal` 是关键
> 容器内的 `localhost` 指向容器自己，访问不到宿主机的 LM Studio。必须用 `host.docker.internal`。这是容器对接宿主机服务最常踩的坑。

## 配置入口：.env 而非 compose

BiliNote 的配置通过 `.env` 文件管理。`docker-compose.yml` 里用 `${变量名}` 读取同目录的 `.env` 并注入容器：

```yaml
environment:
  OPENAI_API_KEY: ${OPENAI_API_KEY}
  OPENAI_API_BASE: ${OPENAI_API_BASE}
```

所以**只需要改 `.env`，`docker-compose.yml` 保持原样**。理解「配置入口」和「自动读取器」的分工，是容器化配置管理的基本功。

## 工程要点

- 分清「开发应用」与「部署/对接应用」，如实描述各自做了什么
- OpenAI 兼容接口大幅降低了模型切换成本
- 容器与宿主机通信要用 `host.docker.internal`
- 环境变量集中在 `.env`，不写死在编排文件里
