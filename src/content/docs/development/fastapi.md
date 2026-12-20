---
title: 后端服务与接口
description: BiliNote 后端服务的接入方式与 OpenAI 兼容接口配置。
---

这一页记录项目里与「后端服务 / API」相关的实际工作。需要坦白说明的是：**BiliNote 的后端是开源项目自带的，本项目的重点不是编写后端代码，而是理解它的接口形态并完成对接配置**。

## 后端服务的角色

BiliNote 以后端容器（`bilinote-backend`）提供服务，前端通过它完成视频解析、任务调度和笔记生成。整个后端跑在 Docker Compose 编排的三容器架构里，对外由 Nginx 容器统一暴露端口。

## OpenAI 兼容接口的对接

项目里真正大量接触的，是 **OpenAI 兼容接口**这种对接模式。无论是本地 LM Studio、llama.cpp，还是云端大模型 API，都提供 OpenAI 兼容的接口，因此上层配置方式统一：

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

这个项目里要填的配置分两处，分界线是**这项配置什么时候被用到**。

### 界面配置：应用运行时才读，填在网页里

模型的地址、Key、模型名属于应用跑起来之后才会用到的东西。它们在 BiliNote 界面的「设置 → AI 模型配置」里填写，改完立即生效。源码的 `.env.example` 里并没有 `OPENAI_API_KEY` / `OPENAI_API_BASE` / `LLM_MODEL` 这些行——模型配置不走 `.env` 这条路，往 `.env` 里塞也不会被读取。

界面配置并不是都堆在一个文件里，按源码实际落盘位置分两类：

- **数据库**（`backend/bili_note.db`，SQLite）：模型供应商的「地址 / Key / 名称 / 类型」存在 `providers` 表；模型名单独存在 `models` 表，通过 `provider_id` 挂在对应供应商下。
- **JSON 文件**（`backend/config/`）：B 站 Cookie 存在 `downloader.json` 的 `bilibili.cookie`；转写器配置在 `transcriber.json`，全局代理在 `proxy.json`。

这些位置都落在 `backend/` 目录里，而 `docker-compose.yml` 把整个 `backend/` 挂载进容器（`./backend:/app`），所以配置随宿主机文件持久化，删容器、重启都不会丢。

### 容器级配置：容器启动时就要读，写在 .env 里

端口、挂载路径、转写器这几项，决定的是**容器怎么被创建出来**——后端监听哪个端口、对外暴露哪个端口、用哪个转写器、转写模型多大。这些信息在 `docker compose up` 那一刻就必须确定，那时网页界面还没起来，没法在网页里填，只能提前写在一个文件里，这就是项目根目录的 `.env`：

```env
BACKEND_PORT=8000
APP_PORT=3015
TRANSCRIBER_TYPE=fast-whisper
WHISPER_MODEL_SIZE=base
```

`docker-compose.yml` 是固定的编排配方，里面用 `${变量名}` 做占位符，启动时到同目录的 `.env` 里找对应的值填进来，再注入容器：

```yaml
environment:
  - BACKEND_PORT=${BACKEND_PORT}
  - BACKEND_HOST=${BACKEND_HOST}
```

`${BACKEND_PORT}` 的意思是「去 `.env` 里取 `BACKEND_PORT` 这一行的值」。这样同一份配方，不同机器填不同的 `.env` 就能用不同端口，配方本身不用改。

这类配置只在容器创建时读一次，改完 `.env` 必须重启容器（`docker compose down` 再 `up`）才生效。这就是「容器级」的含义：它归容器管，不归应用界面管。

### 一行判断标准

改完之后要不要重启容器？要重启的就是容器级配置，进 `.env`；保存即生效的就是应用配置，进界面。记住这条，就不会把两类配置放错地方。
