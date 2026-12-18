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
bili-frontend  前端
bili-backend   后端（含 faster-whisper、FFmpeg）
bili-nginx     网关（宿主机 3015 → 容器 80）
```

三个容器由 Compose 统一编排，对外只暴露 Nginx 的端口。

## 配置管理：.env 是入口

`.env` 由 `.env.example` 复制而来，集中管理所有可变配置：

```env
# 模型接口（本地或云端）
OPENAI_API_KEY=whatever
OPENAI_API_BASE=http://host.docker.internal:1234/v1
LLM_MODEL=<实际模型名>

# 语音转写
WHISPER_MODEL_SIZE=tiny
FFMPEG_BIN_PATH=          # 留空，镜像内置
HF_ENDPOINT=              # 下载慢时取消注释
```

`docker-compose.yml` 通过 `${变量名}` 读取 `.env` 注入容器，因此**改配置只动 `.env`，编排文件保持原样**。

> [!WARNING] 密钥与 Cookie 不要进 Git
> `.env` 里含 API Key 和 B 站 Cookie，必须加入 `.gitignore`。仓库里只保留 `.env.example`。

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

> [!NOTE] LM Studio 例外
> LM Studio 的 Model Server 没有自启功能，仍需每次手动点 Start Server。

## 重启后的恢复流程

1. 等 Docker Desktop 完全启动（托盘图标不再转圈）
2. 启动 LM Studio → Start Server，确认端口 1234
3. `docker ps` 确认三个容器是 Up；若 Exited 则 `docker compose up -d`
4. 浏览器访问 `http://localhost:3015`
