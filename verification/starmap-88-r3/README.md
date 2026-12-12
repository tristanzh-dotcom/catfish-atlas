# 88 鱼星图 R3 验收

验收版本为 `8769-starmap-88-r3`。[打开当前星图](http://127.0.0.1:8765/catfish-atlas/#index)

| 1440 × 900 全景 | 滚动位置 | 画面 |
| --- | ---: | --- |
| [01](desktop-01.png) | 0 px | Tier I 首屏和双角避让 |
| [02](desktop-02.png) | 683 px | Tier I 中下段 |
| [03](desktop-03.png) | 1366 px | Tier I 收尾和 Tier II 开篇 |
| [04](desktop-04.png) | 2048 px | Tier II 上段 |
| [05](desktop-05.png) | 2731 px | Tier II 下段和潜深过渡 |
| [06](desktop-06.png) | 3414 px | Tier III 居中收官 |

[桌面刻度悬停](desktop-star-tooltip.png) · [手机索引收起](mobile-collapsed.png) · [手机索引展开](mobile-expanded.png)

## 浏览器实测

| 视口 | 缩略图 / 水印 | 最小鱼卡净距 | 横向溢出 | 导航尺寸 |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | 88 / 16 | 13.63 px | 0 px | 720 × 48 px |
| 854 × 858 | 88 / 16 | 13.53 px | 0 px | 691.45 × 48 px |
| 390 × 844 | 88 / 16 | 14.29 px | 0 px | 366 × 48 px |

- 1440 × 900 的画布从 0 px 起，首屏中央和右上内容分别进入 24.53 px 和 88.97 px，距角标最小净距 26.72 px。左上采用局部渐隐底色，保护滚动时的标题可读性。
- Tier II、III 各展组均通过水平中心反对齐检查。Tier III 两组整体占可视宽度 67.36%，整体中点距画布中轴 0.46 px。
- 桌面全量刻度按 10 / 4 / 2 分段。三层切换时宽度稳定。滚动读数、悬停气泡、键盘锁定、重复点击解锁及 × 解锁通过。
- 手机索引分别列出三层的 10 / 4 / 2 个展组。选组后定位并收起，点外部或按 Escape 可关闭。MAP 文字两侧最小净距 15 px。
- 三个视口的控制台错误和 HTTP 404 均为 0。MAP / INDEX 往返通过，1440 × 900 抽检跨三层的 6 条标本详情、高清图请求、WebGL 与 Escape。

复跑命令为 `node verification/starmap-88-r3/check.cjs`。另以 `node --check` 检查了 `site/assets/atlas-runtime.js`、`site/assets/app.phase1.js` 和验收脚本。验证覆盖星图和直接交互。手机证据来自浏览器的 390 × 844 视口，构图由 Antigravity 逐段复核。[完整浏览器结果](browser-results.txt)
