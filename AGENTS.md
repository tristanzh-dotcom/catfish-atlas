# Catfish Atlas · 南美异形鱼图鉴

本仓库为正式开发目录。站点位于 `site/`，主入口为 `site/index.html`。地图与交互由 `site/assets/app.phase1.js` 管理，样式位于 `site/assets/three-tier.css`，标本数据见 `site/data/catfish.json`。

- 从仓库根目录运行 `python3 serve.py`，独立预览端口 8769。联调使用下方的 8765 地址。
- 保留同属排列、产地标注、居中名称、鱼体游动和横竖屏布局。修改后检查标本详情、搜索、换馆和手机视口。
- 使用经核验的物种记录与有来源的素材。历史快照和旧端口仅供参考。生产资源的 OSS 地址与站点子路径应保持兼容。

## 独立仓库与联调

- 本目录是唯一开发根。Git 写入前核对 `git rev-parse --show-toplevel` 和 `git remote get-url origin`，远端应为 `tristanzh-dotcom/catfish-atlas`。如有偏差，停止写入并核查。提交、推送及发布按 TZ 的具体指令执行。
- 其他图鉴仅按任务需要参考。共享素材库不作为本项目的常驻工作目录。
- 三馆联调可在本机从此目录运行 `python3 ../scripts/serve_dual_atlas.py`，打开 [本馆预览](http://127.0.0.1:8765/catfish-atlas/)。联调脚本只用于本地预览，线上部署不依赖父目录。
