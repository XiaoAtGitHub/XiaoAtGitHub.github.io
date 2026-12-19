---
title: faster-whisper
description: 语音转写环节的实现、模型选择与相关配置。
---

语音转写是 BiliNote 链路里的关键一步：把下载到的音频变成文字，再交给大模型总结。这一环节用的是 faster-whisper。

## 为什么是 faster-whisper

faster-whisper 是 Whisper 的高效实现（基于 CTranslate2 推理引擎），相比原版 Whisper 速度更快、显存占用更低。在 8GB 显存的约束下，这个效率差异直接决定了能不能跑。

> 客观说明
> 常见的说法是「比原版快 4 倍」，但具体提升幅度取决于硬件、模型大小和参数，有待更多测试。

## 在本项目中的位置

faster-whisper 已经集成在 BiliNote 里，不需要单独写代码调用。项目侧要做的是**配置**：

- 模型大小通过环境变量 `WHISPER_MODEL_SIZE` 设置
- 源码 `.env.example` 的默认值是 `base`（精度与速度的平衡点）
- 显存紧张或追求速度时可调低到 `tiny`，代价是识别精度下降

FFmpeg 负责把视频转成 Whisper 需要的音频格式，且已内置在 BiliNote 镜像中，`.env` 里的 `FFMPEG_BIN_PATH` 留空即可。详见 [FFmpeg](/development/ffmpeg/)。

## 模型大小怎么选

| 模型 | 特点 |
| --- | --- |
| tiny | 最快、资源占用最低，精度有限（显存紧张时可选） |
| base | 精度与速度的平衡（源码默认值） |
| small / medium | 精度更高，但对 8GB 显存和速度压力明显 |

中文场景下模型太小会明显增加识别错误，尤其是专有名词和长句。默认 `base` 已能兼顾效果与速度，只有在显存确实吃紧时才降到 `tiny`；反过来，如果笔记质量不理想，可考虑升到 `small` 试一试。

## 相关配置片段

BiliNote 的 `.env` 里与转写相关的部分：

```env
WHISPER_MODEL_SIZE=base    # 默认值；显存紧张可降为 tiny
FFMPEG_BIN_PATH=           # 留空，镜像内置 FFmpeg
```

> 下载加速。
> 源码的 `backend/Dockerfile` 已设置 `HF_ENDPOINT=https://hf-mirror.com` 国内镜像源，whisper 模型下载通常不需要额外配置。这与本地大模型下载慢的处理思路类似，见 [踩坑记录](/troubleshooting/issues/)。

## 工程要点

- 转写是链路中较耗时的一环，但它在 BiliNote 容器内同步完成，由应用管理任务状态
- 模型选择是「速度 vs 精度」的权衡，源码默认 base，显存紧张时才降 tiny
- 转写质量会直接影响最终总结质量，是排查总结效果差时的第一个检查点
