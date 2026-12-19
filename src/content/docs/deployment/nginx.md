---
title: Nginx
description: BiliNote 网关容器的端口映射与反向代理角色。
---

在这个项目里，Nginx 以容器形式（`bilinote-nginx`）承担网关角色，是整套服务对外的唯一入口。

## 作用

- **端口映射**：把宿主机的 `3015` 端口映射到容器内的 `80` 端口，用户访问 `http://localhost:3015`
- **反向代理**：把请求转发到前端和后端容器
- **统一入口**：外部只需记住一个地址，不用关心内部有几个服务

```text
浏览器 → localhost:3015 → bilinote-nginx(:80) → 前端 / 后端容器
```

## 端口映射的理解

端口映射是容器化部署的基础概念。Compose 里通常写成类似 `3015:80` 的形式——冒号左边是宿主机端口，右边是容器端口。

> 默认访问端口是 3015。如果需要改（比如端口冲突），在 `.env` 里修改对应端口变量即可，不用动 `docker-compose.yml`。

## 与容器网络的关系

Nginx 容器和前端、后端容器在同一个 Docker 网络里，可以通过**服务名**互相访问，不需要知道对方的具体 IP。这是 Compose 默认网络带来的便利。

而容器要访问**宿主机**上的服务（如 LM Studio）时，情况相反——不能用 `localhost`，要用 `host.docker.internal`。这两个方向的区别是容器网络里最容易混淆的地方，详见 [后端服务与接口](/development/fastapi/)。

## 排障线索

| 现象 | 排查方向 |
| --- | --- |
| 访问 3015 无响应 | 容器是否 Up、端口是否被占用 |
| 502 Bad Gateway | 后端服务未就绪或代理目标不对 |
| 页面能开但接口失败 | 后端容器日志、`host.docker.internal` 配置 |

查看日志：

```bash
docker compose logs -f bilinote-nginx
```
