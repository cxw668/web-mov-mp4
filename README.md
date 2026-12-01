# web-mov-mp4

纯前端（浏览器内）把 **MOV → MP4** 的静态资源格式转换工具。文件不离开浏览器，转换基于 [ffmpeg.wasm](https://ffmpegwasm.netlify.app/)。

## 转换策略

1. **快速路径（remux）**：若 MOV 内已是 H.264/AAC，直接 `-c copy` 封装成 MP4，秒级完成。
2. **兜底路径（transcode）**：HEVC / ProRes 等浏览器不直接支持的编码，用 `libx264` + `aac` 重编码为通用 MP4。
3. 使用 **单线程** core，无需 COOP/COEP 响应头，任意静态服务器即可运行。

## 运行

需要一个静态服务器（`file://` 下 worker 无法加载）。任选其一：

```bash
node scripts/serve.mjs 3000
```

然后浏览器打开 <http://localhost:3000>，拖入一个 `.mov` 即可。

## 测试样本

```bash
bash scripts/download-samples.sh
```

下载到 `test-resources/h264/`（三个已核实的小样，H.264/AAC）。HEVC 与 ProRes 体积大，脚本给出手动获取方式。详见 [INDEX.md](INDEX.md)。

## 目录结构

```
index.html            页面与 import map
src/main.js           UI 交互
src/converter.js      ffmpeg.wasm 封装 + 转码逻辑
scripts/serve.mjs     零依赖静态服务器
scripts/download-samples.sh  样本下载 + 校验
test-resources/       MOV 测试样本（h264 / hevc / prores）
```