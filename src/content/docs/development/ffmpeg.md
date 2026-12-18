---
title: FFmpeg
description: 音视频抽取环节的实现与在容器中的配置方式。
---

FFmpeg 在链路里负责音视频预处理——从视频中取出符合语音识别要求的音频。在 BiliNote 的方案中，它不需要单独部署。

## 在容器中的使用

FFmpeg 已经**内置在 BiliNote 的 Docker 镜像里**，所以：

- `.env` 中的 `FFMPEG_BIN_PATH` 留空即可，应用会自动找到镜像内的 FFmpeg
- 不需要在宿主机单独安装 FFmpeg
- 部署成功后，容器日志里可以看到 FFmpeg 相关的初始化信息

> [!NOTE] 一个部署成功的标志
> 实践记录在确认 BiliNote 部署成功时，特意提到了「三个容器都在跑，ffmpeg 也装好了」——说明音视频处理能力就绪是部署验收的一项。

## 典型命令

```bash
# 抽取音频并转成 16kHz 单声道（匹配 Whisper 输入约定）
ffmpeg -i input.mp4 -vn -ac 1 -ar 16000 -f wav output.wav

# 查看视频时长
ffprobe -v error -show_entries format=duration \
  -of default=noprint_wrappers=1:nokey=1 input.mp4
```

参数说明：

- `-vn`：丢弃视频流
- `-ac 1`：单声道
- `-ar 16000`：采样率 16 kHz

> [!TIP] 格式约定要对
> Whisper 系列模型的输入约定是 16kHz 单声道。上游预处理按这个来，可以避免识别质量无故下降——这类「格式不匹配导致的效果问题」往往比模型本身更难排查。

## 与其他模块的边界

```text
视频链接 → 下载 → FFmpeg 抽音频 → faster-whisper 转写 → 大模型总结
```

FFmpeg 只做格式转换，不做内容理解。它的输出直接交给 faster-whisper，因此两者的格式约定要一致。这部分由 BiliNote 内部管理，项目侧只需保证配置正确、镜像内有 FFmpeg。

## 工程要点

- 镜像内置免去了宿主机环境依赖，是容器化部署的一个实际收益
- 大文件处理要注意磁盘空间和临时文件清理
- 格式参数是链路约定，不要随意改
