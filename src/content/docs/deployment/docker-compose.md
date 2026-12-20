---
title: Docker Compose
description: BiliNote 三容器部署、配置管理与开机自启。
---

BiliNote 通过 Docker Compose 部署，一条命令拉起整套服务。

## 部署步骤

```bash
# 1. 克隆项目
cd D:\AI\BiliNote
git clone <项目仓库地址> .

# 2. 准备配置：复制示例文件并修改
#    .env.example → .env，填入模型与 Cookie 配置

# 3. 启动（首次会拉取约 1-2GB 镜像）
docker compose up -d

# 4. 验证
docker ps                    # 看三个容器是否 Up
docker compose logs -f       # 出问题时看日志
```

浏览器访问 `http://localhost:3015` 看到界面即部署成功。

## 三容器结构

```text
bilinote-frontend  前端
bilinote-backend   后端（含 faster-whisper、FFmpeg）
bilinote-nginx     网关（宿主机 3015 → 容器 80）
```

三个容器由 Compose 统一编排，对外只暴露 Nginx 的端口。

## 配置管理：.env 是入口

`.env` 由 `.env.example` 复制而来，管理的是**容器与运行时配置**——端口、路径、转写器类型等：

```env
# 端口（源码 .env.example）
BACKEND_PORT=8000
FRONTEND_PORT=3015
APP_PORT=3015

# 语音转写（源码 .env.example）
TRANSCRIBER_TYPE=fast-whisper
WHISPER_MODEL_SIZE=base   # 默认值；显存紧张可降为 tiny
FFMPEG_BIN_PATH=          # 留空，镜像内置
```

`docker-compose.yml` 通过 `${变量名}` 读取 `.env` 注入容器，因此**改这类配置只动 `.env`，编排文件保持原样**。

> 模型配置不在 .env 里。
> 源码的 `.env.example` 并不包含 `OPENAI_API_KEY` / `OPENAI_API_BASE` / `LLM_MODEL`。本地或云端大模型的地址、Key、模型名，是在 BiliNote 界面的「设置 → AI 模型配置」里填写并保存的（见 [功能演示](/bilinote/features/)）。`.env` 只负责端口、路径、转写器这类容器级配置。

> 密钥与 Cookie 不要进 Git。
> 界面里填的 API Key 存在 `backend/bili_note.db` 的 `providers` 表里，B 站 Cookie 存在 `backend/config/downloader.json` 里，都不写进 `.env`。仓库里只提交 `.env.example` 模板，真实凭据不要写进任何会被跟踪的文件。

## 两个必须先解决的环境问题

### WSL 2

Windows 上 Docker 依赖 WSL 2。若安装时提示缺失：

```powershell
wsl --install
```

重启电脑后生效。安装时设置的 Ubuntu 用户名密码与 Windows 密码无关。

### 镜像加速

国内拉取 Docker Hub 镜像容易超时。在 Docker Desktop 的 Docker Engine 配置里加入国内 `registry-mirrors`，Apply & Restart 后再拉取。

## 开机自启

容器默认不随系统启动。在 `docker-compose.yml` 里给三个服务都加：

```yaml
restart: unless-stopped
```

再执行一次 `docker compose up -d`，之后 Docker Desktop 启动时 BiliNote 会自动跟起。

> LM Studio 例外。
> LM Studio 的 Model Server 没有自启功能，仍需每次手动点 Start Server。

## 重启后的恢复流程

1. 等 Docker Desktop 完全启动（托盘图标不再转圈）
2. 启动 LM Studio → Start Server，确认端口 1234
3. `docker ps` 确认三个容器是 Up；若 Exited 则 `docker compose up -d`
4. 浏览器访问 `http://localhost:3015`
