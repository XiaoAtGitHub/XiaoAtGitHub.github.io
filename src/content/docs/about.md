---
title: 关于我
description: 于骁的技术背景、项目经历、GitHub 与联系方式。
---

我是 **于骁**，东北大学人工智能专业本科，目前求职方向为 **AI FDE / AI 应用开发工程师**。

我的经历覆盖两条线：一条是 **Android 系统软件开发与工程治理**（华为 OD 期间），另一条是 **AI 应用开发**（大模型选型部署、多模型接入、端到端应用集成）。BiliNote 是后者的集中体现。

## 求职方向

- **目标岗位**：AI FDE / AI 应用开发工程师
- **核心能力**：把大模型能力落到真实业务流程里——从模型调研选型、本地与云端部署，到 API 集成、端到端链路打通，再到容器化交付与稳定性治理
- **建议优先阅读**：[BiliNote 系统架构](/bilinote/architecture/)、[混合推理与云端 API](/ai-models/cloud-api/)、[踩坑记录](/troubleshooting/issues/)

## 技术背景

| 方向 | 掌握内容 |
| --- | --- |
| 编程语言 | Python、C++、Java |
| 大模型应用 | Qwen、GLM、LLM API、Prompt 工程、模型量化、本地模型部署、OpenAI 兼容接口 |
| 后端与部署 | FastAPI、Docker、Docker Compose、Nginx、Linux |
| AI 工程工具 | LM Studio、faster-whisper、Codex CLI |
| 软件工程 | Android Framework、GoogleTest、Java LLT、Monkey、Logcat、静态代码检查、自动化测试 |

## 工作经历

**华为 · 软件开发工程师（OD）** · 2024.05 — 2026.07

**Android 系统开发与稳定性保障**
- 参与 Android 系统 C++ 模块开发维护，负责文件读写、数据持久化及状态机相关功能
- 主导部门稳定性测试台架搭建与维护，利用 Monkey 开展自动化测试，结合运行日志进行问题复现、分析与定位
- 持续开展 Android 维测日志分析，结合系统服务调用链、台架压测及反汇编排查复杂运行时问题
- 参与实车性能问题排查，定位并解决应用/服务拉起耗时劣化至原有水平约 20 倍的问题，推动修复闭环

**AI 辅助测试与代码质量治理**
- 推广 AI 辅助测试覆盖率补全工具及 Prompt，推动 AI 辅助测试能力在团队内应用
- 推动近三年历史遗留代码补充单元测试，整体覆盖率较原有水平提升约 100%，分支覆盖率达到 70% 以上
- 主导部门 CleanCode 治理，推动解决万余项静态检查问题；参与 2025—2026 年商发质量保障，支撑 200 多个项目版本测试

**测试框架与自动化建设**
- 主导 Java LLT 测试框架从零搭建，负责框架设计、配置管理及测试环境适配，完善 JSON 配置、AIDL 路径、AAR 依赖及环境变量管理
- 从零搭建 Java 测试质量门禁，推动与自动化流水线集成

**C++ 核心模块开发**
- 参与核心业务模块开发与维护，完成文件操作、数据持久化及状态机相关功能迭代
- 参与异步任务、定时任务取消、重复请求控制及并发状态管理等逻辑开发与问题排查
- 使用 GoogleTest 编写单元测试，覆盖状态变化、重复请求及定时任务等场景

## 项目经历

**BiliNote · 基于大模型的视频智能总结平台** · 开源项目本地化部署与工程实践 · 2026.11 — 至今

- **AI 应用开发**：基于 Python/FastAPI 集成 B 站视频获取、FFmpeg 音频处理及 faster-whisper 语音识别，构建视频获取、语音转写、AI 总结的端到端流程，完成真实视频任务验证
- **模型调研与选型**：围绕模型能力、参数规模、量化方案、显存占用及任务适配性开展调研与选型，使用 LM Studio 部署 Qwen 系列模型（GGUF Q4_K_M），通过 CPU/GPU 混合加载适配 8GB 显存设备
- **多模型接入与切换**：基于 OpenAI 兼容接口接入智谱 GLM 云端模型，结合任务需求和本地硬件条件使用本地或云端模型；通过模型配置实现服务切换验证，并针对 API 429 限流配置备用模型
- **工程部署与任务管理**：使用 Docker Compose 部署 Backend、Frontend、Nginx 三个容器；按 task_id 持久化保存任务状态、转写数据及 Markdown 摘要，使用 Codex CLI 辅助开发与项目上下文管理

完整拆解见 [BiliNote 项目](/bilinote/) 栏目。

> [!CAUTION] 投递前核实
> 项目事实以实践记录（1.docx）为准。其中**本地模型的准确型号、云端 flash 版本与推理速度**存在前后不一致，面试前请按你的实际环境核实后再对外展示。

## 联系方式

- **手机 / 微信**：16620612035
- **邮箱**：2386886774@qq.com
- **GitHub**：[github.com/XiaoAtGitHub](https://github.com/XiaoAtGitHub)

本站由 GitHub Pages 托管，源码公开在 [XiaoAtGitHub.github.io](https://github.com/XiaoAtGitHub/XiaoAtGitHub.github.io)。文章页右上角的「编辑此页」可直接跳到 GitHub 修改。
