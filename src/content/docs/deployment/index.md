---
title: 本栏目说明
description: 容器编排、网关配置与上下文持久化的工程实践。
---

让代码在本机跑通，和让它稳定、可重复地跑起来，是两回事。这个栏目记录项目在工程化侧的实践。

想从头到尾看一遍完整过程，从装 Docker 到跑出第一条笔记，请读 [完整部署实录](/deployment/full-walkthrough/)。下面几篇是按主题拆开的细讲。

## 三个主题

| 主题 | 内容 | 文章 |
| --- | --- | --- |
| 容器编排 | Docker Compose 三容器部署、配置管理 | [Docker Compose](/deployment/docker-compose/) |
| 网关 | Nginx 端口映射、容器网络 | [Nginx](/deployment/nginx/) |
| 状态管理 | AGENTS.md + project-context.md 上下文持久化 | [上下文持久化](/deployment/task-persistence/) |

## 工程化的实际收益

回顾这次实践，容器化解决了几个真实问题：

- **环境一致性**：FFmpeg 内置在镜像里，不用在宿主机单独装
- **一键启停**：`docker compose up -d` 拉起全部服务，不用逐个启动
- **配置集中**：所有可变项通过 `.env` 管理，不写死在编排文件里
- **自恢复**：配合 `restart: unless-stopped`，服务随 Docker 启动自动拉起

## 一条贯穿的约束

视频总结链路里每一步都可能较慢，而 AI 编程工作流又依赖跨会话的状态延续。前者靠容器化保证服务稳定，后者靠把上下文写进文件来保证「换一次会话还能接着干」。两者本质都是**把状态从不可靠的内存/会话里拿出来，放到可靠的地方**。
