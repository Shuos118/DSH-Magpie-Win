# 更新记录

本项目遵循语义化版本，版本号与上游 dsh-go-magpie 对齐。

## 1.5.0

### 变更

- 适配 DeepSeek Harness 0.3 系列（已验证 0.3.0-rc.1 至 0.3.0-rc.4 的 bundle patch、client 模块系统、slots 注入与 webServer 前缀路由接口）
- `engines.dsh` 更新为 `>=0.3.0-rc.1 <0.4.0-0`
- 修复 `package.json` 中 `dshGo.title.zh` 的中文乱码

## 1.4.3

### 变更

- GitHub 仓库更名为 `DSH-Magpie-Win`，`package.json` 的 `repository`、`homepage`、`bugs` 与两个 README 的语言切换链接同步更新
- npm 包名保持 `dsh-magpie-win`（npm 不接受大写字母），安装命令不变

## 1.4.2

### 变更

- 中文文档重命名为 `README-zh.md`。npm 会强制打包并优先展示匹配 `README.*` 的文件，改名后包内只含英文 `README.md`，npm 页面统一显示英文版

## 1.4.1

### 修复

- npm 页面上的 README 语言切换链接失效：相对路径在 npm 上无法跳转，两个 README 的语言链接改为 GitHub 绝对地址
- `package.json` 的 `files` 字段引用了已重命名的 `README.en.md`，改为 `README.zh.md`

### 变更

- 文档结构改为 `README.md`（英文，默认）+ `README.zh.md`（中文），npm 页面展示英文版

## 1.4.0

首个发布版本，基于 dsh-go-magpie 1.4.0。

### 新增

- Windows 平台支持。通过官方发布元数据获取 `magpie-cli-windows-<arch>.exe` 的下载地址与 SHA-256，校验通过后落盘，不再依赖 `install.sh`
- 下载源按「国内镜像 → 官方源 → GitHub」顺序回退，任一源 90 秒无数据即切换
- 下载进度上报，面板可显示已下载大小与百分比
- 图形面板：侧栏入口与主页面，包含状态、操作、设置、日志四个区域
- HTTP 接口：`/dsh-magpie-win` 前缀下的状态查询与操作路由

### 变更

- 平台判定由仅 Linux 扩展为 Linux 与 Windows
- Windows 下配置文件与二进制存放于 `%LOCALAPPDATA%\dsh-magpie-win`
- 子进程统一设置 `windowsHide`，启动时不再出现控制台窗口
- 面板采用 Miuix 视觉规范：大圆角、胶囊按钮、半透明表面层级、统一缓动曲线
- 面板版本一栏显示插件版本，另增 magpie 版本一行
- 网关地址仅保留复制操作；Web 地址保留打开与复制
- 项目更名为 dsh-magpie-win：包名、插件 id、`cordis.patch.yml`、HTTP 路由前缀、README 与图标文案统一
- Windows 数据目录仍沿用 `%LOCALAPPDATA%\dsh-magpie-win`，避免升级时重新下载 91 MB 二进制

### 工具

- 新增 `scripts/fetch-bun.ps1`，从国内镜像预置 magpie 所需的 Bun 运行时

## 待办

- 发布至 npm
- 补充自动化测试
