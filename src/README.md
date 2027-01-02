# src/ — 应用页面的源文件

`pb_public/index.html` 是由本文件夹中的文件**构建**生成的。请在这里修改 HTML，而不要直接改 `pb_public/index.html`——下一次构建会覆盖你的修改。

| 文件 | 说明 |
|---|---|
| `frame.html` | 框架文件：`<head>`（meta 标签、样式表、少量内联脚本）、带 include 标记的 `<body>`、主内联脚本以及 `<script src="js/…">` 列表 |
| `parts/*.html` | 应用之外的界面：登录页、管理员主页、仪表盘、应用外壳、标签栏、搜索、版本日志终端 |
| `parts/pages/*.html` | 应用的每个页面对应一个文件（日历、食谱、财务、设置……） |
| `parts/popups/*.html` | 弹窗，按功能区域分组 |
| `version.txt` | 应用版本号，例如 `1.102.0`——唯一设置它的地方 |
| `build.js` | 构建脚本（Node.js，无需 npm 依赖） |

## 构建

```sh
node src/build.js            # 写出 pb_public/index.html
node src/build.js --check    # 仅检查 pb_public/index.html 是否与 src/ 一致（不一致时退出码为 1）
```

构建生成的 `pb_public/index.html` 也会一并提交：pinn. 直接从发布压缩包安装和更新，NAS 上不做任何构建。GitHub Actions 会在每次 push 和 pull request 时运行 `node src/build.js --check`；可用 `node .github/scripts/check-all.js` 自行运行全部检查（参见 [.github/CONTRIBUTING.md](../.github/CONTRIBUTING.md)）。

## 规则

- 仅包含 `<!-- @include path/file.html -->` 的行会被该文件替换（路径相对于 `src/parts/`，缩进保持部件文件中的原样）。部件可以包含其他部件；`src/parts/` 下的每个文件必须被恰好使用一次。
- `{{VERSION}}` 会被替换为 `version.txt` 中的版本号（生成 `APP_VERSION` 以及每个 `js/` 和 `css/` 文件的 `?v=` 参数，使浏览器在更新后获取新文件）。
- 启动检查的清单（`PINN_APP_PARTS`、`PINN_APP_STYLES`）由构建脚本根据 `<script src="js/…">` 和 `<link rel="stylesheet" href="css/…">` 行自动填写；构建还会从同一组脚本/样式行重写 `pinn-setup.sh` 中 `target_of()` 的 `# >>> app file targets` … `# <<< app file targets` 安装名单生成区（勿手改，`node src/build.js --check` 会校验一致性）。新增 `pb_public/js/` 或 `pb_public/css/` 文件只需在 `src/frame.html` 加对应行（JS 另需在文件末尾注册 `PINN_PARTS`），无需手动编辑 `pinn-setup.sh`。
- 元素 ID 被 `pb_public/js/` 中的脚本使用——移动 HTML 时请保持它们不变。
- 代码注释使用英文；应用文字保持原样（文字在运行时翻译，参见 `js/languages.js`）。
