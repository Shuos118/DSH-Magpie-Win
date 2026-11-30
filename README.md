# dsh-magpie-win

 [中文](https://github.com/Shuos118/dsh-magpie-win/blob/main/README-zh.md)

A DeepSeek Harness plugin that installs and supervises the [magpie](https://github.com/yetone/magpie) gateway, with process management, status reporting and a graphical configuration panel. Supports Linux and Windows. This project extends [Hipple/dsh-go-magpie](https://github.com/Hipple/dsh-go-magpie) with Windows support and a Web GUI panel.

## Features

- **Automatic installation**: detects and downloads the official magpie binary, verified by SHA-256 before writing to disk
- **Process supervision**: start, stop and restart the gateway; records state when the process exits unexpectedly
- **Two run modes**: `serve` provides the gateway only; `web` adds a browser-based console alongside it
- **Graphical panel**: a sidebar entry inside DeepSeek Harness for status, addresses, logs and configuration
- **Persistent configuration**: ports, run mode, web key, proxy and autostart are stored on disk
- **Lifecycle bound to DSH**: starts the gateway on plugin load by default, terminates its own child process on unload or exit

## Requirements

| Item | Requirement |
|---|---|
| DeepSeek Harness | `>= 0.2.1-rc.2 < 0.3.0` |
| Node.js | `>= 22.19` |
| Windows | 10 build 17134 or later, x64 or arm64 |
| Linux | GTK 3 and WebKitGTK 4.1 for the desktop build, or a headless environment |

## Installation

Install from a local directory (development mode — symlinked, so code changes apply after restarting DSH):

```bash
dsh plugin --profile desktop add link:/path/to/dsh-magpie-win --config.minimumReleaseAge=0
```

Install from npm:

```bash
dsh plugin --profile desktop add dsh-magpie-win
```

Restart DeepSeek Harness after installation. A **Magpie** icon appears in the sidebar.

## Usage

### Graphical panel

The panel is organized into four sections:

| Section | Contents |
|---|---|
| Status | Run state, version, run mode, gateway address, web address, last error |
| Actions | Start / stop, check for updates, diagnostics, install / reinstall |
| Settings | Run mode, ports, web key, proxy, autostart |
| Logs | Output of the current session |

The gateway address is an API endpoint for client applications, so the panel only offers a copy action. The web address opens directly in a browser.

### Command line

magpie is an independent command-line tool and can be invoked directly once installed:

```bash
magpie serve                                # gateway only, 127.0.0.1:3425 by default
magpie web --addr 127.0.0.1:3430 --no-open  # gateway plus web console
magpie tui                                  # terminal interface
magpie ls                                   # list detected agents
magpie <agent> <model>                      # assign a model to an agent
magpie <agent> default                      # restore the agent's original settings
magpie usage --csv --account <name>         # export usage records
```

On Windows the binary is installed to:

```
%LOCALAPPDATA%\dsh-magpie\bin\magpie.exe
```

## Configuration

Settings are stored in `data/settings.json` inside the plugin directory and can also be edited from the panel.

| Key | Default | Description |
|---|---|---|
| `startMode` | `web` | `web` runs the gateway and the web console; `serve` runs the gateway only |
| `gatewayPort` | `3425` | Gateway listening port |
| `webPort` | `3430` | Web console port, used in `web` mode only |
| `webKey` | empty | Web access key. Generated per run when empty; fixed across restarts when set |
| `proxyMode` | `off` | `off` disables the proxy; `fallback` retries through it on failure; `always` always uses it |
| `proxy` | empty | Proxy URL; supports `http`, `https`, `socks5` and `socks5h` |
| `autoStart` | `true` | Install and start the gateway when the plugin loads |

Changing ports or the web key restarts the plugin-managed gateway so the new values take effect.

## HTTP routes

The panel communicates with the host over same-origin routes under the `/dsh-magpie-win` prefix.

| Method | Path | Description |
|---|---|---|
| `GET` | `/status` | Current state snapshot, including the log tail |
| `POST` | `/install` | Install or reinstall magpie (asynchronous) |
| `POST` | `/start` | Start the gateway |
| `POST` | `/stop` | Stop the gateway |
| `POST` | `/update` | Check for and apply updates (asynchronous) |
| `POST` | `/check` | Run diagnostics and write the result to the log |
| `POST` | `/settings` | Validate and save configuration |

## Troubleshooting

### The panel stays in the installing state

The magpie binary is roughly 91 MB; download time depends on the network. The plugin tries a domestic mirror, then the official source, then GitHub, and the panel reports live progress. Verify connectivity and retry if no progress appears.

### The plugin list in the web console keeps loading

magpie's plugin feature depends on the Bun runtime, which it downloads on first use. That download frequently fails on domestic networks. Pre-provision the runtime to skip it:

```bash
powershell -File scripts/fetch-bun.ps1
```

The script downloads from a domestic mirror and extracts to `%USERPROFILE%\.cache\magpie\bun\<version>\magpie-bun.exe`, where magpie reuses it on the next start.

### A console window appears at startup

Resolved by setting `windowsHide` on every child process. If a window still appears, confirm the installed version is `1.4.0-win.1` or later.

### Online catalog requests time out

Messages such as `catalog: TLS handshake timeout` or `partners: TLS handshake timeout` indicate network problems. They do not affect the local gateway, and the requests retry automatically once connectivity recovers.

## Layout

```
dsh-magpie-win/
├── lib/
│   ├── core.js        Controller: platform handling, installation, supervision, state
│   ├── routes.js      HTTP route implementation
│   ├── client.js      Graphical panel (sidebar entry and main page)
│   ├── index.js       Plugin entry point
│   ├── view.js        DSH Go native panel view
│   └── settings.js    Configuration validation and persistence
├── locale/            UI strings
├── scripts/
│   └── fetch-bun.ps1  Provision the Bun runtime
├── cordis.patch.yml   Plugin registration
├── package.json
├── CHANGELOG.md
└── NOTICE.md
```

## License

MIT License. See [LICENSE](LICENSE).
