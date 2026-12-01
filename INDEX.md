# MOV 测试样本索引

用于验证 Web MOV→MP4 转换链路（native 快速路径 vs ffmpeg.wasm 兜底路径）。
下列 H.264 样本已下载并实测校验（2026-12-02）。

| 路径 | 编码 | 容器 | 分辨率 | 时长 | 大小 | 预期路径 | 来源 |
|---|---|---|---|---|---|---|---|
| `h264/sample-3s.mov` | H.264 + AAC | QuickTime | 640×360 | 3.012s | 122,829 B | native（可 `-c copy` remux） | assets.testfiles.dev |
| `h264/silent-3s.mov` | H.264（无音轨） | QuickTime | 640×360 | 2.967s | 81,817 B | native（无音频分支） | assets.testfiles.dev |
| `h264/tiny-320p.mov` | H.264 + AAC | QuickTime | 320×240 | 2.029s | 57,490 B | native（最小样本） | assets.testfiles.dev |
| `prores/prores_hq.mov` | Apple ProRes 422 HQ | QuickTime | 1280×720 | 5.0s | 11,569,873 B | **fallback → ffmpeg.wasm** | 本地 ffmpeg lavfi 生成 |
| `prores/prores_proxy.mov` | Apple ProRes 422 Proxy | QuickTime | 640×360 | 3.0s | 1,219,804 B | **fallback → ffmpeg.wasm** | 本地 ffmpeg lavfi 生成 |
| `prores/prores_4444.mov` | Apple ProRes 4444 | QuickTime | 1280×720 | 5.0s | 3,746,368 B | **fallback → ffmpeg.wasm** | 本地 ffmpeg lavfi 生成 |

> 所有测试样本均适合快速验证。其中 `prores_hq.mov` 约 12 MB，略超 10 MB 建议上限，其余均小于 10 MB。HEVC 兜底路径样本未纳入（体积通常远超 10 MB）；如需验证 HEVC，另行挑选小于 10 MB 的单个 `.mov` 放进 `hevc/`。

## 校验基准（防样本被替换）

实测 SHA-256：

```
999764c4e9b874ad058ed0575aaaac1402881fe14a7bcb8abb51e0b6b8a80879  h264/sample-3s.mov
b81b306ed0d2fa414f909832c5a67556e185a061a18589caa6474638fcc52c5c  h264/silent-3s.mov
e59bde060b1fa52d566d1092803381cf1742f8afc1784625084e088f427bb2bb  h264/tiny-320p.mov
5af09efd8b26aba299582ce1bc966c791174c1a61944c1a9aa2337eb7a0c3cd9  prores/prores_4444.mov
a5fd9f8c9e5f9039b3471c6f1d4dc01186ad7e499b3e9c06874bb963a92a6b99  prores/prores_hq.mov
3f15cdf9cc2fe9b646f2af99ec04a8d38065254d19b21c3343e93ca3a646474f  prores/prores_proxy.mov
```

- 三者 Content-Type 均为 `video/quicktime`，文件头 magic 为 `....ftypqt  `（QuickTime）。
- `sample-3s.mov` 的 SHA-256 与上游公布值一致。
- ProRes 三文件为本地 ffmpeg 生成，SHA-256 为本地实测值。

## 生成方式（本地 ProRes 样本）

在本机 ffmpeg 中执行（以 `E:/ffmpeg/bin/ffmpeg.exe` 为例）：

```bash
# ProRes 422 HQ 1280x720 5s，含 440Hz 正弦音频
ffmpeg -y -f lavfi -i "testsrc=duration=5:size=1280x720:rate=25" -f lavfi -i "sine=frequency=440:duration=5" \
  -c:v prores_ks -profile:v 3 -vendor apl0 -pix_fmt yuv422p10le -c:a pcm_s16le -ar 48000 -shortest prores_hq.mov

# ProRes 422 Proxy 640x360 3s，无音频
ffmpeg -y -f lavfi -i "testsrc=duration=3:size=640x360:rate=25" \
  -c:v prores_ks -profile:v 0 -pix_fmt yuv422p10le prores_proxy.mov

# ProRes 4444 1280x720 5s，无音频
ffmpeg -y -f lavfi -i "testsrc=duration=5:size=1280x720:rate=25" \
  -c:v prores_ks -profile:v 4 -pix_fmt yuva444p10le prores_4444.mov
```

- H.264 三个（<10 MB）：`bash scripts/download-samples.sh`（自动下载 + 校验）。
- HEVC：浏览器打开 <https://github.com/L0stInFades/layered-motion/releases/tag/v0.1.0>，解包 `source-recordings-*.tar.gz`，挑单个小于 10 MB 的 `.mov` 放进 `hevc/`。
- ProRes：以上述 ffmpeg 命令本地生成，或从 <https://media.xiph.org/AV2-Candidate-Test-Media/> 挑一个小于 10 MB 的 `*_ProResHQ.mov` 放进 `prores/`。

> HEVC 体积大，`.gitignore` 已排除，不纳入版本库；ProRes 三文件已纳入版本库；需要时按上面手动获取或生成。

## 无 ffprobe 时的校验说明

本机未安装 ffprobe，故以「文件大小 + magic + SHA-256」作为完整性校验。如需编码级断言，安装 ffmpeg 后：

```bash
ffprobe -v error -show_entries stream=codec_name,width,height -of default=noprint_wrappers=1 h264/sample-3s.mov
```