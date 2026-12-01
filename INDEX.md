# MOV 测试样本索引

用于验证 Web MOV→MP4 转换链路（native 快速路径 vs ffmpeg.wasm 兜底路径）。
下列 H.264 样本已下载并实测校验（2026-12-02）。

| 路径 | 编码 | 容器 | 分辨率 | 时长 | 大小 | 预期路径 | 来源 |
|---|---|---|---|---|---|---|---|
| `h264/sample-3s.mov` | H.264 + AAC | QuickTime | 640×360 | 3.012s | 122,829 B | native（可 `-c copy` remux） | assets.testfiles.dev |
| `h264/silent-3s.mov` | H.264（无音轨） | QuickTime | 640×360 | 2.967s | 81,817 B | native（无音频分支） | assets.testfiles.dev |
| `h264/tiny-320p.mov` | H.264 + AAC | QuickTime | 320×240 | 2.029s | 57,490 B | native（最小样本） | assets.testfiles.dev |

> 所有测试样本均小于 10 MB，适合快速验证。HEVC / ProRes 兜底路径的样本体积通常远超 10 MB，故不纳入常规测试集；如需验证兜底路径，另行从下方来源挑选小于 10 MB 的单个 `.mov` 放进 `hevc/` 或 `prores/`。

## 校验基准（防样本被替换）

实测 SHA-256：

```
999764c4e9b874ad058ed0575aaaac1402881fe14a7bcb8abb51e0b6b8a80879  sample-3s.mov
b81b306ed0d2fa414f909832c5a67556e185a061a18589caa6474638fcc52c5c  silent-3s.mov
e59bde060b1fa52d566d1092803381cf1742f8afc1784625084e088f427bb2bb  tiny-320p.mov
```

- 三者 Content-Type 均为 `video/quicktime`，文件头 magic 为 `....ftypqt  `（QuickTime）。
- `sample-3s.mov` 的 SHA-256 与上游公布值一致。

## 获取方式

- H.264 三个（<10 MB）：`bash scripts/download-samples.sh`（自动下载 + 校验）。
- HEVC：浏览器打开 <https://github.com/L0stInFades/layered-motion/releases/tag/v0.1.0>，解包 `source-recordings-*.tar.gz`，挑单个小于 10 MB 的 `.mov` 放进 `hevc/`。
- ProRes：打开 <https://media.xiph.org/AV2-Candidate-Test-Media/>，挑一个小于 10 MB 的 `*_ProResHQ.mov` 放进 `prores/`。

> HEVC / ProRes 体积大，`.gitignore` 已排除，不纳入版本库；需要时按上面手动获取。

## 无 ffprobe 时的校验说明

本机未安装 ffprobe，故以「文件大小 + magic + SHA-256」作为完整性校验。如需编码级断言，安装 ffmpeg 后：

```bash
ffprobe -v error -show_entries stream=codec_name,width,height -of default=noprint_wrappers=1 h264/sample-3s.mov
```