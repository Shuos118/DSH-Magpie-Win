# dsh-magpie-win

 [English](https://github.com/Shuos118/dsh-magpie-win/blob/main/README.md)

将 magpie 本地网关塞进 DeepSeek Harness 

在 DeepSeek Harness 中安装并托管 [magpie](https://github.com/yetone/magpie) 网关的插件，提供状态管理、进程托管与图形化配置面板，支持 Linux 与 Windows。本项目基于 [Hipple/dsh-go-magpie](https://github.com/Hipple/dsh-go-magpie) 扩展，新增 Windows 平台支持与 Web GUI 面板。

## 功能

- **自动安装**：检测并下载 magpie 官方二进制，校验 SHA-256 后落盘
- **进程托管**：启动、停止、重启网关，进程异常退出时记录状态
- **两种运行模式**：`serve` 仅提供网关；`web` 在网关之外附带网页控制台
- **图形面板**：在 DSH 界面的侧栏提供入口，可查看状态、地址、日志并修改配置
- **配置持久化**：端口、启动方式、网页密钥、代理、自动启动均写入配置文件
- **随 DSH 启停**：默认在插件加载时自动拉起网关，卸载或退出时清理自身启动的进程

## 环境要求

| 项目 | 要求 |
|---|---|
| DeepSeek Harness | `>= 0.2.1-rc.2 < 0.3.0` |
| Node.js | `>= 22.19` |
| Windows | 10 1803 及以上，x64 或 arm64 |
| Linux | 需 GTK 3 与 WebKitGTK 4.1（桌面版）或纯命令行环境 |

## 安装

从本地目录安装（开发模式，符号链接，改动代码后重启 DSH 即生效）：

```bash
dsh plugin --profile desktop add link:/path/to/dsh-magpie-win --config.minimumReleaseAge=0
```

从 npm 安装：

```bash
dsh plugin --profile desktop add dsh-magpie-win
```

安装完成后重启 DeepSeek Harness。侧栏出现 **Magpie** 图标，点击即可打开面板。

## 使用

### 图形面板

面板分为四个区域：

| 区域 | 内容 |
|---|---|
| 状态 | 运行状态、版本、启动方式、网关地址、Web 地址、最近错误 |
| 操作 | 启动 / 停止、检查更新、诊断、安装 / 重装 |
| 设置 | 启动方式、端口、网页密钥、代理、自动启动 |
| 日志 | 本次运行期间的输出 |

网关地址需通过客户端程序访问，面板仅提供复制；Web 地址可直接在浏览器中打开。

### 命令行

magpie 本身是独立命令行工具，安装后可直接调用：

```bash
magpie serve                                # 仅启动网关，默认 127.0.0.1:3425
magpie web --addr 127.0.0.1:3430 --no-open  # 网关 + 网页控制台
magpie tui                                  # 终端界面
magpie ls                                   # 列出已检测的 Agent
magpie <agent> <model>                      # 设置指定 Agent 使用的模型
magpie <agent> default                      # 恢复该 Agent 的原始设置
magpie usage --csv --account <名称>         # 导出用量明细
```

Windows 下二进制默认安装到：

```
%LOCALAPPDATA%\dsh-magpie\bin\magpie.exe
```

## 配置项

配置保存在插件目录的 `data/settings.json`，也可在面板的「设置」区域修改。

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `startMode` | `web` | `web` 同时启动网关与网页控制台；`serve` 仅启动网关 |
| `gatewayPort` | `3425` | 网关监听端口 |
| `webPort` | `3430` | 网页控制台端口，仅 `web` 模式生效 |
| `webKey` | 空 | 网页访问密钥，留空则每次启动随机生成；填写后固定不变 |
| `proxyMode` | `off` | `off` 不使用代理；`fallback` 直连失败时重试；`always` 始终使用 |
| `proxy` | 空 | 代理地址，支持 `http`、`https`、`socks5`、`socks5h` |
| `autoStart` | `true` | 插件加载时自动安装并启动网关 |

修改端口或密钥后，由插件托管的网关会自动重启以应用新配置。

## HTTP 接口

面板通过同源路由与宿主通信，前缀为 `/dsh-magpie-win`。

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/status` | 获取当前状态快照，含日志尾部 |
| `POST` | `/install` | 安装或重装 magpie（异步） |
| `POST` | `/start` | 启动网关 |
| `POST` | `/stop` | 停止网关 |
| `POST` | `/update` | 检查并更新 magpie（异步） |
| `POST` | `/check` | 执行状态诊断并写入日志 |
| `POST` | `/settings` | 校验并保存配置 |

## 故障排查

### 面板长时间停留在安装状态

magpie 主程序约 91 MB，下载耗时取决于网络状况。插件按「国内镜像 → 官方源 → GitHub」的顺序尝试，面板会显示实时下载进度。若长时间无进展，检查网络连通性后重试。

### 网页控制台中插件列表持续加载

magpie 的插件功能依赖 Bun 运行时，首次启用时会自行下载。国内网络下该下载常失败。可预先放置运行时以跳过此步骤：

```bash
powershell -File scripts/fetch-bun.ps1
```

脚本会从国内镜像下载并解压至 `%USERPROFILE%\.cache\magpie\bun\<版本>\magpie-bun.exe`，magpie 下次启动时直接复用。

### 启动时弹出控制台窗口

已通过为所有子进程设置 `windowsHide` 解决。若仍出现窗口，请确认安装的版本为 `1.4.0-win.1` 或更高。

### 在线目录拉取超时

日志中出现 `catalog: TLS handshake timeout` 或 `partners: TLS handshake timeout` 属网络问题，不影响本地网关使用，网络恢复后自动重试。

## 目录结构

```
dsh-magpie-win/
├── lib/
│   ├── core.js        控制器：平台适配、安装、进程托管、状态采集
│   ├── routes.js      HTTP 接口实现
│   ├── client.js      图形面板（侧栏入口与主区域页面）
│   ├── index.js       插件入口
│   ├── view.js        DSH Go 原生面板视图
│   └── settings.js    配置校验与持久化
├── locale/            界面文案
├── scripts/
│   └── fetch-bun.ps1  预置 Bun 运行时
├── cordis.patch.yml   插件注册配置
├── package.json
├── CHANGELOG.md
└── NOTICE.md
```

## 许可

MIT License，详见 [LICENSE](LICENSE)。
