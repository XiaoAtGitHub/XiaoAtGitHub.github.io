---
title: 功能演示
description: BiliNote 实际跑通后的使用流程与能力说明。
---

这一页记录 BiliNote 对本项目的实际能力与使用方式，不描述没有验证过的功能。

## 访问方式

BiliNote 通过 Docker Compose 部署在本机，浏览器访问 `http://localhost:3015` 进入界面（容器内部 80 端口映射到宿主机 3015）。

## 核心使用流程

1. **配置模型** —— 进入「设置 → AI 模型配置」，填入模型供应商、API Key、Base URL 和模型名，点「测试连通性」确认可用，保存后刷新模型列表并选择启用的模型。
2. **配置 B 站 Cookie** —— 在设置中填入 B 站登录凭证，用于拉取需要登录才能访问的视频信息。
3. **生成笔记** —— 在首页输入视频链接，系统完成音频下载、转写与总结，产出结构化笔记。

> [!NOTE] 关于模型配置
> 项目先后接入过两套模型：本地 LM Studio 推理服务，以及云端智谱 GLM 免费 API。两者都是 OpenAI 兼容接口，配置方式一致，切换只改地址和模型名。详见 [云端模型 API](/ai-models/cloud-api/)。

## 已落地的能力

| 能力 | 实现方式 | 状态 |
| --- | --- | --- |
| B 站视频链接解析 | BiliNote 内置 + B 站 Cookie 鉴权 | 已配置 |
| 音频下载与抽取 | BiliNote 工具链 + FFmpeg（镜像内置） | 已就绪 |
| 语音转文字 | faster-whisper，镜像默认 `tiny` 模型 | 已配置，可按效果调整 |
| 结构化笔记生成 | 大语言模型（本地或云端） | 已跑通 |
| 多容器一键启动 | Docker Compose | 已验证三容器运行 |

> [!CAUTION] 关于「已跑通」的口径
> 部署与配置环节均已验证通过。截至记录末尾，完整视频转写流程的实测结果尚未在本项目中最终确认——面试时如被问到，建议按你的实际验证情况如实回答，不要夸大为「已批量稳定运行」。

## Cookie 配置要点

B 站 Cookie 需要包含三个关键字段：

```text
SESSDATA、bili_jct、DedeUserID
```

获取方式：登录 B 站 → 打开任意视频页 → F12 → 应用程序（Application）→ Cookie → 选中 `www.bilibili.com` → 找到上述三个字段，拼成 `SESSDATA=xxx; bili_jct=xxx; DedeUserID=xxx` 填入。

> [!WARNING] Cookie 会过期
> `SESSDATA` 大约 30 天过期，过期后 BiliNote 会报权限错误，需要重新抓取填写。不要把真实 Cookie 提交进 Git 仓库。
