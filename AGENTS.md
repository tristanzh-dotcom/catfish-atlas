# Catfish Atlas · 南美异形鱼图鉴

本仓库为正式开发目录。站点位于 `site/`，主入口为 `site/index.html`。地图与交互由 `site/assets/app.phase1.js` 管理，样式位于 `site/assets/three-tier.css`，标本数据见 `site/data/catfish.json`。

- 保留同属排列、产地标注、居中名称、鱼体游动和横竖屏布局。修改后检查标本详情、搜索、换馆和手机视口。
- 使用经核验的物种记录与有来源的素材。历史快照和旧端口仅供参考。生产资源的 OSS 地址与站点子路径应保持兼容。

## Atlas 跨项目协作

- 涉及地图、布局、交互、动画、移动端或换馆时，先读取 [ATLAS_STANDARD.md](../ATLAS_STANDARD.md)。若当前工作树与其他图鉴不在同一个父目录，使用本机原项目目录的上一级查找。无法读取时注明限制，按本文件继续可独立验证的工作。
- 按需只读参考 `../pufferfish-atlas/` 与 `../channidae-atlas/` 的相关实现。默认仅改动本仓库。跨仓库任务按 TZ 授权范围分别实施与验收。
- 本目录是唯一开发根。Git 写入前核对 `git rev-parse --show-toplevel`、`git remote get-url origin` 和 `git status --short --branch`，远端应为 `tristanzh-dotcom/catfish-atlas`。如根目录或远端有偏差，先核查。提交、推送及发布按 TZ 的具体指令执行。
- 换馆入口、稳定路径、资源独立性和发布顺序遵循公共规范。开发、本地发布和验收统一使用 [本馆预览](http://127.0.0.1:8765/catfish-atlas/)。从本仓库根目录执行 `python3 ../scripts/serve_dual_atlas.py`，或直接复用已启动的三馆服务。
