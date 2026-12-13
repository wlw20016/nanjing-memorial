# 南京大屠杀死难者线上纪念馆

[进入纪念馆](https://wlw20016.github.io/nanjing-memorial/) · [直达史料展厅](https://wlw20016.github.io/nanjing-memorial/#gallery) · [直达纪念墙](https://wlw20016.github.io/nanjing-memorial/#memorial) · [参观邀请海报](public/invitation.jpg) · [二维码](public/qr.png)

这是独立制作的三维线上纪念空间。访客手持白菊，从《家破人亡》前的纪念广场走入史料展厅。场馆按参观路线重新设计，雕塑以实拍照片的轮廓、纹理和人工深度造型重建。模型尺寸及侧面、背面形态均为近似表现。点击雕塑可查看原照片及署名。

![单人参观视角下的纪念广场](preview.jpg)

[史料展厅预览](gallery.jpg) · [纪念墙预览](memorial.jpg)

## 史料展厅

展厅长约 83 米，共 12 块展板，按时间顺序分为「战火逼近南京」「沦陷与救援」「见证与审判」三个单元。访客可以沿中轴行走，也可以使用左右箭头在六组展板与纪念墙之间切换。每块展板可打开详细展签、放大图像及收听普通话讲解。

终章纪念墙采用「30万人以上」的表述。1947 年 3 月 10 日谷寿夫案判决书写明「被害總數達三十萬人以上」。这是对遇难总数的司法认定，现有材料无法确定精确到个位的总人数。纪念馆名单墙仅涵盖已经查明身份并获镌刻的部分遇难者。

- [中国国家图书馆藏判决书影印本第 3 页](https://commons.wikimedia.org/wiki/File:NLC416-07jh009166-3792_戰犯谷壽夫判決書正本.pdf?page=3)竖排右起第 5 栏载有该句。展厅内点击「定位判决原文」可在[本地扫描页](public/images/archive/judgment.png)上放大定位。
- [纪念馆《南京大屠杀死难者国家公祭日》](https://www.19371213.com.cn/about/regulations/202505/W020250521391543549492.pdf)第一页也采用「死难者达 30 万人以上」的表述。

## 终章短片

在[纪念墙](https://wlw20016.github.io/nanjing-memorial/#memorial)点击银幕、「播放短片」或按 V，可在墙上播放或暂停新华社的[《第十三个南京大屠杀死难者国家公祭日，请留一分钟》](https://www.bilibili.com/video/BV1pTyAz3EHY/)。片长约 1 分 39 秒。放大观看可拖动进度、调节音量和进入全屏。关闭放大画面后，墙上继续播放。查阅人数依据、离开纪念墙时会停止播放。展签里也可以直接观看。

使用项目提供者上传的 MP4 原件和文件内嵌封面，保存在 `public/video/`。视频由黄培锋、容晨芮（实习）、刘子嘉（实习）制作，庄云凯、黄康懿编导。另见[新华网发布页](https://www.news.cn/politics/20261213/fc0e0455bfcf456c943770a44afd2134/c.html)。影片按项目提供者确认的授权在本站展示。原发布页标注「未经作者授权，禁止转载」。

## 单人参观与 GitHub Pages 部署

公开版为单人参观。访客可以同时打开网址，各自漫游、献花、听讲解、观看短片。献花只在本次参观中可见，刷新后重置。展馆、图片和音视频均从本站加载，浏览器需要支持 WebGL 2。点击史料出处会在新标签页打开外部网站。

`src/` 中的 Three.js 代码负责场景、人物与参观交互，`public/` 存放图片、字体、声音和视频。`checks/` 是浏览器验证脚本。`tools/` 包含讲解和环境音的制作工具。

安装 Node.js 22.12 或更高版本后，在项目目录执行以下命令。

```bash
npm ci
npm test
npm run build:pages
npx vite preview --mode pages --outDir dist-pages --host 127.0.0.1 --port 4173
```

打开 [本机预览](http://127.0.0.1:4173/)。在另一终端执行 `npx playwright install chromium` 后运行 `SITE_URL=http://127.0.0.1:4173/ npm run test:pages`。也可以用 `CHROME_BIN` 指定现有 Chromium 可执行文件。

[部署工作流](.github/workflows/pages.yml)在 `main` 收到推送时运行测试并构建，只将 `dist-pages/` 发布到 GitHub Pages。仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。该版本无需 Node 后端、WebSocket 服务或公网隧道。若使用其他域名或仓库名称，分享前请更新海报、二维码和 README 中的访问地址。

## 参观操作

| 操作 | 方法 |
| --- | --- |
| 行走 | W A S D、方向键或触屏摇杆 |
| 环顾、缩放、重置 | 拖动画面、滚动鼠标滚轮、空格键 |
| 入馆 | 走到入口、点击「进入展馆」或按 E |
| 史料 | 点击展板或按 E，左右方向键翻页，Esc 关闭 |
| 献花 | 在广场按 F 或点击「献花」 |
| 短片 | 在终章点击银幕或按 V 播放、暂停 |
| 导览 | G 切换展区或打开任一展签 |
| 返回广场 | 点击「返回广场」，也可从展厅入口走出 |

模拟防空警报声默认关闭。点击右上角的声音按钮，可开启或关闭低音量循环播放。收听讲解时，警报声会暂停，讲解暂停或结束后自动恢复。切换到其他标签页也会暂停警报声，返回时会保留你的开关选择。

## 史料与素材

- [史料目录](src/archive.js) 和[新增展品](src/additions.js)收录十幅历史照片、两页文献及纪念墙引据。各展签附时间、图注、背景、署名、原件来源和延伸史料。图像随站点本地提供。公有领域标记依各原始文件页所示，使用范围请参阅各图来源。部分外部史料含战争暴行的文字记录。
- 13 段[讲解词](src/narrations.js)通过 sherpa-onnx 和 [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的[转换模型](https://huggingface.co/csukuangfj/kokoro-multi-lang-v1_1)在本地合成为普通话男声，模型许可为 Apache 2.0。MP3 存放在 `public/audio`，只在用户按下收听按钮时播放。[讲解音频制作说明](tools/speech/README.md)包含录音更新步骤。
- [纪念馆入口实拍](https://commons.wikimedia.org/wiki/File:Memorial_Hall_of_the_Victims_in_Nanjing_Massacre_by_Japanese_Invaders.jpg) 由 Lauren yeechau 拍摄。原图 `public/images/entrance.jpg` 和抠图、调色与深度造型生成的 `public/art/family.webp`、`public/art/form.png` 及对应雕塑形象按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可提供。雕塑《家破人亡》由吴为山创作。
- 天空、建筑与地面纹理从 Poly Haven 的 [Kloofendal Overcast Pure Sky](https://polyhaven.com/a/kloofendal_overcast_puresky)、[Concrete Wall 006](https://polyhaven.com/a/concrete_wall_006)、[Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) 和 [Brushed Concrete](https://polyhaven.com/a/brushed_concrete) 加工而来，原素材为 CC0。
- 馆名使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字体子集，附 [SIL Open Font License](public/art/OFL.txt)。人物、树木、花束和建筑程序化制作。
- [模拟防空警报声](public/audio/air-raid-siren.mp3)为本项目合成的纪念音效，无历史录音或现场广播。网站直接播放随附的 MP3。如需重新制作，可安装 NumPy、SciPy 和带 libmp3lame 的 FFmpeg 后执行 `python3 tools/ambience.py`。

## 本地开发

本仓库保留了使用 Node.js 和 WebSocket 的开发版本，便于维护和本地测试。开发时运行 `npm run dev`。运行原有服务可使用 `npm run build` 和 `npm start`，默认端口为 4173。只有这个版本支持在线访客和表情同步。对应的集成测试为 `npm run test:browser`、`npm run test:touch` 和 `npm run test:deployment`。短片测试 `npm run test:film` 适用于两个版本。

本项目未授予通用开源许可。素材各自的署名与使用条件见上方说明和展签原始链接。
