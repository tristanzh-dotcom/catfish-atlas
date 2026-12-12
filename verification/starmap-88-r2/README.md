# 88 鱼星图 R2 验收

[本机 INDEX](http://127.0.0.1:8765/catfish-atlas/#index) · `8769-starmap-88-r2`

| 全景分段 | 画布滚动位置 | 核对重点 |
| --- | ---: | --- |
| [01](desktop-01.png) | 0 px | Tier I 开篇，半钩鲶属右上 |
| [02](desktop-02.png) | 653 px | Tier I 中段与 L255 |
| [03](desktop-03.png) | 1306 px | Tier I 底部，L090、L240，接 Tier II 开篇 |
| [04](desktop-04.png) | 1958 px | Tier II 上段，左中三列与右侧双列咬合 |
| [05](desktop-05.png) | 2611 px | Tier II 下段，溪流贴底群与扁头棘刺群 |
| [06](desktop-06.png) | 3264 px | Tier III 居中收束与底部留白 |
| [手机胶囊栏](mobile-navigation.png) | 0 px | 390×844 地图切换按钮两侧文字最小净距 13.47 px |

桌面截图按滚动位置顺序覆盖整个星图，段间约 55 px 重叠。1440×900 下半钩鲶属水印距编号按钮 80.33 px。大河行者群及激流岩礁群占有效宽度 57.30% 和 33.40%，错峰 68 px，大河行者群水印上方有 3 条鱼。Tier III 占画布 66.46%，双群间隔 87.61 px，错峰 64 px。

运行 `node verification/starmap-88-r2/check.cjs` 检查 1440×900、854×858 和 390×844，并生成截图。三个视口全部加载 88 张缩略图并渲染 16 组水印，最小鱼卡净距 13.53 px，横向溢出及控制台错误均为 0。脚本还覆盖 MAP / INDEX 切换、胶囊导航、鼠标与键盘共振，以及桌面 6 条代表标本的详情、高清图请求、WebGL 和 Escape 退出。[浏览器结果](browser-results.txt)

`node --check site/assets/atlas-runtime.js` 与 `node --check site/assets/app.phase1.js` 通过。本次验证集中于星图、直接交互和 MAP 入口。视觉构图留待 Antigravity 逐段复核。
