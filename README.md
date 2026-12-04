# 极光星尘 · 圣诞快乐 2026

一棵在极光下生长的粒子圣诞树。25 秒动画包含树根向外扩散的星尘、向下滚动的生成代码、从第 6 秒开始的烟花，以及随动画变换的色彩。页面打开后自动静音播放，点画面中的「声音关」可听到原创配乐和音效。

## 观看和复制

打开[圣诞树动画](https://primaryyh.github.io/aurora-stardust-christmas/)即可观看。网页下方的「复制完整 HTML 源码」会复制一份可以离线运行的单文件动画。在电脑上将它保存为 `christmas.html`，用支持 WebGL 2 的浏览器打开即可播放。

## 修改动画

在仓库根目录运行 `python3 -m http.server 8000`，打开 `http://localhost:8000/source/` 预览可编辑版本。修改 `source/config.json` 可调整颜色、树形、烟花时间等参数，`source/src/` 下的 JavaScript 模块实现各项特效。字体、Three.js 和混音音轨均随仓库提供。

更新网页或配置后，在安装了 Python 3 和 esbuild 的环境中运行 `python3 source/tools/build_film.py`，可重新生成分享页使用的 `film.html`。原创音乐和音效的合成代码在 `source/tools/audio_score.py`，混音文件在 `source/audio/preview.m4a`。

## 授权

本项目的原创代码和原创音频使用 [MIT 许可证](LICENSE)。Three.js r180 使用其[随附的 MIT 许可证](source/vendor/LICENSE)。字体使用 SIL Open Font License 1.1，详见[字体来源和许可](source/assets/fonts/SOURCES.md)。
