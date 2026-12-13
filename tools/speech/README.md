# 普通话旁白

旁白文本取自项目的 `src/narrations.js`。13 段声音由本机离线合成，只分发 MP3 文件。

- [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 采用 Apache 2.0 许可。模型卡列有普通话数据来源及授权说明。
- [ONNX 模型与音色](https://huggingface.co/csukuangfj/kokoro-multi-lang-v1_1/tree/423bfb9ccd6a66115a76602a9630ffea265ae176) 采用 [Apache 2.0 许可](https://huggingface.co/csukuangfj/kokoro-multi-lang-v1_1/blob/423bfb9ccd6a66115a76602a9630ffea265ae176/LICENSE)。选用普通话男声 `zm_010`，对应本版本的编号 59。
- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 2.0.4 在 CPU 上完成语音合成。FFmpeg 进行响度调整和 MP3 编码。采样率 24 kHz，单声道，码率 96 kbps。

如需更新，在本目录使用 Python 3.10、NumPy、sherpa-onnx 2.0.4、Node.js 和 FFmpeg。将上方 ONNX 版本的 `lexicon-zh.txt`、`tokens.txt`、`voices.bin` 和 `model.onnx` 放入本目录下的 `kokoro/`，将 `model.onnx` 改名为 `verified.onnx`。运行 `python3 narrate.py` 重新生成全部 13 段旁白，或用 `python3 narrate.py 4 11` 只生成第 4 和 11 段。脚本包含断句及读音调整。

## 模型文件 SHA-256

```text
931ab2df2400cd65d580a22402024c2347ced8ae9ea300e545144b1aacc48e14  tokens.txt
fea060803db3e59193987f1a3436f56917bda09f3b3595b6588e46ae60cebf93  lexicon-zh.txt
e64a5a581d8c2a350d848f51c3121657cd83aa07ed6109172177345874a7244c  voices.bin
99db0bc8fd0c5033d249fe922db16768b71b4a6b26cfd93d206fbf66c76efb5f  model.onnx
```
