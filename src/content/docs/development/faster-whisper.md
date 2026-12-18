---
title: faster-whisper
description: 语音转写环节的实现、模型选择与相关配置。
---

语音转写是 BiliNote 链路里的关键一步：把下载到的音频变成文字，再交给大模型总结。这一环节用的是 faster-whisper。

## 为什么是 faster-whisper

faster-whisper 是 Whisper 的高效实现（基于 CTranslate2 推理引擎），相比原版 Whisper 速度更快、显存占用更低。在 8GB 显存的约束下，这个效率差异直接决定了能不能跑。

> [!NOTE] 客观说明
> 常见的说法是「比原版快 4 倍」，但具体提升幅度取决于硬件、模型大小和参数。请以你自己的实测为准。

## 在本项目中的位置

faster-whisper 已经集成在 BiliNote 里，不需要单独写代码调用。项目侧要做的是**配置**：

- 模型大小通过环境变量 `WHISPER_MODEL_SIZE` 设置
- 镜像默认用 `tiny` —— 精度低但速度快，8GB 显存没问题
- 觉得识别效果不够时改成 `base`

FFmpeg 负责把视频转成 Whisper 需要的音频格式，且已内置在 BiliNote 镜像中，`.env` 里的 `FFMPEG_BIN_PATH` 留空即可。详见 [FFmpeg](/development/ffmpeg/)。

## 模型大小怎么选

| 模型 | 特点 |
| --- | --- |
| tiny | 最快、资源占用最低，精度有限（本项目默认） |
| base | 精度更好，速度仍可接受（推荐的效果升级选项） |
| small / medium | 精度更高，但对 8GB 显存和速度压力明显 |

中文场景下模型太小会明显增加识别错误，尤其是专有名词和长句。如果笔记质量不理想，优先把 `tiny` 换成 `base` 试试，而不是急着动其他参数。

## 相关配置片段

BiliNote 的 `.env` 里与转写相关的部分：

```env
WHISPER_MODEL_SIZE=tiny    # 识别效果不足时改为 base
FFMPEG_BIN_PATH=           # 留空，镜像内置 FFmpeg
HF_ENDPOINT=               # 若 whisper 模型下载慢，可取消注释启用国内镜像
```

> [!TIP] 下载加速
> 如果 whisper 模型下载慢，可以取消 `.env` 里 `HF_ENDPOINT` 那行的注释，启用国内镜像。这与本地大模型下载慢的处理思路一致，见 [踩坑记录](/troubleshooting/issues/)。

## 工程要点

- 转写是链路中较耗时的一环，但它在 BiliNote 容器内同步完成，由应用管理任务状态
- 模型选择是「速度 vs 精度」的权衡，默认 tiny 保证能跑，按需升级
- 转写质量会直接影响最终总结质量，是排查总结效果差时的第一个检查点
