# 星球作品集

## 浏览路径

导航、介绍、个人资料、项目星和作品列表保留在同一个 HTML 文档中。访客可以滚动、使用键盘，也可以用链接直达任意内容。前两颗星球只供观赏。第三颗的着陆链接覆盖星体，旁边有等效的文字入口。旧的 `#products` 仍能指向作品列表。其他路径使用 404 页面。

首页的职业和联系方式沿用原资料，个人背景参考 [Kuki 的 GitHub 主页](https://github.com/kuk1song)。当前作品来自 [Tab Mission](https://github.com/kuk1song/Tab-Mission)、[VibeOne](https://github.com/kuk1song/vibeone) 和 [treesight](https://github.com/kuk1song/treesight)。封面是功能示意图，卡片提供演示、版本或使用说明链接。

## 场景与性能

- Blender 离线渲染地形、植被、建筑、云层和光影。渲染脚本和重建命令见 [README](../README.md)。桌面与手机使用不同分辨率的透明 WebP。星球视角固定，浏览器按滚动位置计算走位和远近。
- 首屏素材在 HTML 中按媒体条件预加载。React 用相同的断点选图，避免 WebKit 重复下载。其余图片交给浏览器懒加载，浏览器可能提前获取临近屏幕的素材。参见 [web.dev 的 LCP 加载建议](https://web.dev/articles/optimize-lcp)。
- `useFlight` 在布局变化时用 ResizeObserver 测量行星位置和 SVG 曲线。滚动时每帧最多调度一次更新。画布只在尺寸变化时重绘星空。项目星的点击范围独立于漂浮动画。
- 竖屏航线沿正文两侧飞行。系统偏好和手动开关都能关闭缩放、飞行和循环动画。测试同时检查键盘跳转和触控布局。参考 [MDN 的减少动态效果说明](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) 和 [WCAG 2.2 点击区域标准](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)。
- 声音默认关闭，打开后通过 Web Audio 合成。页面不可见时暂停。数字宠物按需载入，可拖动、使用方向键、播放动作、发射光束或返回充电。隐藏时卸载组件并清理计时器。移动端可点 Dock 直接充电。
- 原有 Google Analytics 配置保留在生产入口，开发和本地预览跳过加载。第三方脚本、真实网络和设备温度均会影响在线结果。

## 验证边界

`npm test` 使用 Chromium 桌面环境和 WebKit 手机模拟环境，覆盖正常与减少动态效果两种模式、横竖屏尺寸、原链接、项目入口、资源请求、键盘、宠物和 404。axe 自动检查严重与关键问题，仍需人工读屏和真机触控验证。

性能验收参考 [Core Web Vitals](https://web.dev/articles/vitals)，上线后应按设备分别观察第 75 百分位的 LCP、INP 和 CLS。本地构建的压缩体积及实验室测量无法代表实际用户数据。

早期实时 WebGL 和 GSAP 方案的决策记录保留在 [ADR](adr/) 中。
