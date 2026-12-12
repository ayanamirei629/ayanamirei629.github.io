# Yingge Hu / Craig — Portfolio

双语研究与个人作品主页，使用 React、Vite、Tailwind CSS 和 i18next。

## 本地开发

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 http://127.0.0.1:5173/。已有依赖时无需重复安装。

## 本地部署生产构建

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 5173 --strictPort
```

先停止占用同一端口的开发服务器。生产预览读取 `dist/`，修改源码后需重新构建；开发模式支持热更新。服务器仅绑定本机地址。

## 内容与视觉维护

- 双语内容：`src/i18n/en.json`、`src/i18n/zh.json`。项目使用相同稳定 `id`，保持双语项目集合一致。
- 页面顺序：`src/App.jsx`。各组件在 `src/components/`。
- 色彩、字体与响应式样式：`src/index.css`。公共章节样式由 `SectionWrapper` 提供。
- 黑洞背景由 `BlackHoleBackground.jsx` 先显示响应式 WebP 底图，`accretion.js` 在 Web Worker 中使用 OffscreenCanvas 和 WebGL 绘制动态吸积盘。离开首屏或切到后台会暂停绘制。浏览器无法启用硬件加速时保留静态底图。
- 首屏底部可进入沉浸视图，按 Esc 返回。动效默认遵循系统的减少动态效果设置，手动选择会保存在本机。字体和授权文件位于 `public/fonts/`。
- 主页与报告默认英文，手动切换语言后在当前标签页保持。浏览器中旧版保存的中文偏好不会覆盖默认值。
- 报告入口为 `research/quant-report-portal.html#AA`，页面组件在 `src/report/`，简历与论文 PDF 在 `public/files/`。

## 同步量化报告

在有本地数据的电脑上运行 `python -B scripts/sync_quant_reports.py --source <研究目录> --monitor <个股监测HTML>`，再运行 `npm run build`。也可将 `source` 和 `monitor` 两个路径写入本机的 `scripts/quant-paths.local` JSON 文件，之后省略路径参数。Git 忽略此文件，部署环境直接使用已生成的公开快照。

- 从 `interactive_monitor_stocks.html` 读取嵌入的 JSON，按标的生成最多 756 个交易日的开高低收和成交量。切换股票时只加载对应的 `public/quotes/<ticker>.json`。
- `src/data/monitorPrices.json` 存储检索列表，`quantReport.json` 存储各模块的日期与汇总，`paperSnapshot.json` 记录暂停期固定持仓价格变化占初始总名义敞口的比例。过期报价保留历史标记，单独排除在当日统计之外。
- 仅发布构建出的 `dist/`。Vite 排除 `public/research/` 旧报告和旧预览图，旧 HTML 地址只生成跳转页。源文件、历史 Git 记录与已部署内容独立于本地构建。

## 验证

```sh
npm run lint
npm run build
```

浏览器核对中英文、390px / 820px / 1440px 布局，菜单打开与 Escape 关闭、锚点导航、折叠动态与经历、报告返回、PDF 和作品存档入口。所有研究结果及历史报告数据保持独立维护。

<details>
<summary>黑洞底图与生成提示词</summary>

底图由内置 ImageGen 生成，原始尺寸为 1536 × 1024。使用 FFmpeg 转为 [桌面版 WebP](public/space/horizon-1536.webp) 和 [手机版 WebP](public/space/horizon-864.webp)。吸积盘流动、光环亮度与指针交互由着色器实时计算。

> Create an original physically plausible cinematic astrophotography visualization of a distant supermassive black hole suspended in extremely dark space. Asset only, horizontal 3:2 landscape 1920x1280 or larger, no typography or UI. Composition is crucial: the perfectly circular pitch black shadow is centered exactly at the center of the image (50% x, 50% y). Its diameter is 39 percent of the image height. The entire lensed crown measures 58% of the image height. The accretion disk runs diagonally, tilting UP to the right at ~13 degrees, like a fine sweeping streak of light, from the lower left edge to the upper right. A spectacular elegant, razor thin hot white-gold photon ring delineates the edge of the black core. The central black shadow is immaculate and clear, like velvet black. Behind the hole the golden plasma is gravitationally lensed up into a tall glowing arched crown, fine nearly concentric streaks bending over it; a smaller arc curls underneath. The near side of the thin, almost edge-on disk crosses in front of the lower portion of the shadow. The disk has an abundance of fine long luminous wispy filaments, some sharp and brilliant, some smoky, grading from warm white through pale champagne and golden amber to restrained copper in the fainter trails. One side is slightly brighter from Doppler beaming. Crisp, luminous high contrast details, soft light scattering only at the brightest edge. This must look like an expensive optical science visualization with real scale, depth and awe. A very subtle cold smoky graphite blue dust nebula behind it, scattered many extremely fine faint varying stars in the far background, a few brighter tiny pinpricks, dark sky, cinematic color grading. Global lighting low key, mostly ink black, black edges and corners, no bright patches except the black hole. No lens flare, no vertical jet, no fireworks, no fireball or flames, no planets, no spaceships, no people, no graphic design, no giant starbursts, no annotations, no letters, no watermark.

</details>

<details>
<summary>行星远景与生成提示词</summary>

[行星远景](public/space/limb.webp) 由内置 ImageGen 生成，使用 FFmpeg 压缩为 WebP。页面用 SVG 叠加星尘、光轨与刻度，滚动时沿同一片星空移动。

> Generate a cinematic ultra-wide landscape environmental plate for a continuous deep-space experience. Aspect ratio 3:2. One seamless photorealistic deep space scene, no text no design UI or graphics. Look of 70mm high-budget hard science fiction space cinematography, precise, elegant, moody, mostly velvet black. On the far RIGHT side of the frame at (x=81%, y=51%) a sublime dark exoplanet, seen as an almost complete circular disk of pitch-black volcanic terrain with subtle fine mountainous detail lit ONLY on the upper LEFT by a razor-sharp luminous pale champagne to ivory crescent and a breathtakingly delicate ice-blue atmosphere, backlit by an unseen sun. Diameter of the planet 44% of IMAGE HEIGHT. Planet is fully inside frame on far right, NO rings, no second planet. A very faint atmospheric coronal scattering like fine mist around its bright limb. Behind it, a dimensional gossamer astrophotographic nebula of incredibly detailed thin twisting long smoke-like tendrils of restrained desaturated slate blue, deep midnight marine, charcoal and flecks of muted copper light. The stellar dust is concentrated in a long narrow sweep curving from lower center near x=43%, diagonally UP behind the right limb to top right. Speckled extremely fine scattered distant stars, some pointlike glints, faint dark occluding dust clouds. The entire left 50% is near black with barely visible stars, negative space. Very little color saturation. The center of the image is dark. The uppermost and lowermost 12 percent should fade naturally into pitch black outer space. The crescent is the only real highlight. No star flares, no sun in frame, no bright background, no spacecraft, no planet surface in foreground, no galaxy spirals, no fantasy light beams, no black hole, no decorative borders, no watermark. Stunning deep blacks, scientifically credible atmosphere, nuanced shadows.

</details>
