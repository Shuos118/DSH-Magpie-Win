// magpie 的 Web GUI 路由：桌面版没有 dsh-go 桥接时，客户端界面通过这些同源接口
// 读写控制器状态。所有逻辑都在 controller 里，这里只做 HTTP 到调用的翻译。
import { validateSettings, saveSettings } from './settings.js'

export const ROUTE_PREFIX = '/dsh-magpie-win'

function sendJson(res, status, data) {
  const body = Buffer.from(JSON.stringify(data === undefined ? null : data), 'utf8')
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': String(body.length),
  })
  res.end(body)
}

async function readBody(req, limit = 64 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('请求体过大')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (text === '') return {}
  return JSON.parse(text)
}

/**
 * 构造路由 handler。
 * @param controller - createController 的返回值
 * @param settingsPath - 设置文件路径
 * @param onSettingsSaved - 保存后的回调（用于同步面板草稿）
 */
export function createHandler(controller, settingsPath, onSettingsSaved) {
  return async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://dsh.internal')
      const path = url.pathname
      if (!path.startsWith(ROUTE_PREFIX)) {
        sendJson(res, 404, { error: 'not found' })
        return
      }
      const route = path.slice(ROUTE_PREFIX.length) || '/'
      const method = (req.method ?? 'GET').toUpperCase()

      if (method === 'GET' && (route === '/status' || route === '/')) {
        // refresh 会重读日志（网页版 key 可能刚生成），让面板显示值始终是当下的。
        const state = await controller.refresh()
        sendJson(res, 200, state)
        return
      }

      if (method === 'POST' && route === '/install') {
        const state = controller.snapshot()
        if (state.installing) {
          sendJson(res, 409, { ok: false, message: '正在安装，请稍候' })
          return
        }
        // 安装可能持续数分钟，不阻塞响应；进度通过 /status 轮询看到。
        controller.ensureInstalled({ force: true }).catch(err => {
          controller.log(`安装失败: ${err && err.message ? err.message : String(err)}`)
        })
        sendJson(res, 200, { ok: true, message: state.installed ? '开始重装 magpie' : '开始安装 magpie' })
        return
      }

      if (method === 'POST' && route === '/start') {
        const state = controller.snapshot()
        if (state.updating) {
          sendJson(res, 409, { ok: false, message: '正在更新，请稍候' })
          return
        }
        if (!state.canStart) {
          const message = state.running ? '已经在运行' : state.installing ? '正在安装，请稍候' : '还没装好，先安装'
          sendJson(res, 409, { ok: false, message })
          return
        }
        const started = controller.start()
        const ephemeral = controller.snapshot().webKeyEphemeral
        sendJson(res, started.ok ? 200 : 500, {
          ok: started.ok,
          message: ephemeral && started.ok ? '已启动，key 已重新生成，请重新复制网页版地址' : started.message,
        })
        return
      }

      if (method === 'POST' && route === '/stop') {
        const state = controller.snapshot()
        if (state.updating) {
          sendJson(res, 409, { ok: false, message: '正在更新，请稍候' })
          return
        }
        if (!state.canStop) {
          const message = state.running ? '网关由其他方式启动，无法从这里停止' : '没有由本插件启动的网关在运行'
          sendJson(res, 409, { ok: false, message })
          return
        }
        const stopped = controller.stop()
        sendJson(res, stopped.ok ? 200 : 500, stopped)
        return
      }

      if (method === 'POST' && route === '/update') {
        const state = controller.snapshot()
        if (!state.platformOk) {
          sendJson(res, 400, { ok: false, message: `当前平台不受支持` })
          return
        }
        if (state.installing) {
          sendJson(res, 409, { ok: false, message: '正在安装，请稍候' })
          return
        }
        if (state.updating) {
          sendJson(res, 409, { ok: false, message: '正在更新，请稍候' })
          return
        }
        if (!state.installed) {
          sendJson(res, 409, { ok: false, message: '还没装好，先安装' })
          return
        }
        controller.update().catch(err => {
          controller.log(`更新失败: ${err && err.message ? err.message : String(err)}`)
        })
        sendJson(res, 200, { ok: true, message: '开始检查更新' })
        return
      }

      if (method === 'POST' && route === '/check') {
        sendJson(res, 200, controller.checkStatus())
        return
      }

      if (method === 'POST' && route === '/settings') {
        const state = controller.snapshot()
        if (state.updating) {
          sendJson(res, 409, { ok: false, message: '正在更新，请稍候' })
          return
        }
        const body = await readBody(req)
        let next
        try {
          next = validateSettings({
            startMode: body.startMode,
            proxyMode: body.proxyMode,
            proxy: body.proxy,
            autoStart: body.autoStart,
            gatewayPort: body.gatewayPort,
            webPort: body.webPort,
            webKey: body.webKey,
          })
        } catch (err) {
          sendJson(res, 400, { ok: false, message: err && err.message ? err.message : '设置有误' })
          return
        }
        try {
          saveSettings(settingsPath, next)
          const { restarted } = controller.setSettings(next)
          if (typeof onSettingsSaved === 'function') onSettingsSaved(next)
          sendJson(res, 200, { ok: true, restarted, settings: next, message: restarted ? '已保存，网关已重启' : '设置已保存' })
        } catch (err) {
          sendJson(res, 500, { ok: false, message: '设置没能写入磁盘' })
        }
        return
      }

      sendJson(res, 404, { error: 'not found' })
    } catch (err) {
      sendJson(res, 500, { ok: false, message: err && err.message ? err.message : String(err) })
    }
  }
}
