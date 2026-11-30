/**
 * magpie 的 Web GUI 客户端：桌面版（没有 dsh-go 桥接）用这一块渲染面板。
 *
 * 数据面全部走同源 HTTP 路由 `/dsh-magpie-win/*`（见 lib/routes.js），
 * 这样 Electron 的协议转发和反向代理前缀都能工作，也避开了跨域。
 *
 * 视觉风格：Miuix（小米 HyperOS）—— 大圆角、柔和大面积留白、胶囊按钮、
 * 低对比描边、按压缩放反馈。
 */

window.__ModuleLoader__.load({
  // 必须与 package.json.name 完全一致（含 npm scope）
  id: 'dsh-magpie-win',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const ROUTE = 'dsh-magpie-win'
    // PANEL_ID / STYLE_ID 是宿主侧的稳定标识：改掉会让已保存的面板状态和
    // 已注入的样式表失联，跟包名无关，故意不跟着改。
    const PANEL_ID = 'dsh-magpie'
    const STYLE_ID = 'dsh-magpie-style'

    // ---------------------------------------------------------------- http

    function directoryBase(value) {
      let url
      try {
        url = new URL(value === '' || value === undefined ? 'http://dsh.internal/' : value, 'http://dsh.internal/')
      } catch {
        url = new URL('http://dsh.internal/')
      }
      url.search = ''
      url.hash = ''
      if (!url.pathname.endsWith('/')) url.pathname = `${url.pathname}/`
      return url.href
    }

    function routeUrl(path) {
      const base = typeof document !== 'undefined' && typeof document.baseURI === 'string' ? document.baseURI : ''
      return new URL(path.replace(/^\/+/, ''), directoryBase(base)).href
    }

    async function request(path, method, body) {
      const init = {
        method: method || 'GET',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
        cache: 'no-store',
      }
      if (body !== undefined) {
        init.headers['content-type'] = 'application/json'
        init.body = JSON.stringify(body)
      }
      const response = await fetch(routeUrl(`${ROUTE}/${path}`), init)
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok && (!payload || payload.ok !== false)) {
        throw new Error(payload && payload.message ? payload.message : `HTTP ${response.status}`)
      }
      return payload
    }

    // --------------------------------------------------------------- style

    const CSS = `
.mg-page {
  --mg-line: color-mix(in srgb, currentColor 10%, transparent);
  --mg-line-2: color-mix(in srgb, currentColor 18%, transparent);
  --mg-surface: color-mix(in srgb, currentColor 4%, transparent);
  --mg-surface-2: color-mix(in srgb, currentColor 7%, transparent);
  --mg-surface-3: color-mix(in srgb, currentColor 11%, transparent);
  --mg-text-2: color-mix(in srgb, currentColor 58%, transparent);
  --mg-text-3: color-mix(in srgb, currentColor 42%, transparent);
  --mg-accent: #3482ff;
  --mg-ok: #12b76a;
  --mg-warn: #f79009;
  --mg-err: #f04438;
  --mg-mono: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace;
  --mg-radius: 18px;
  --mg-ease: cubic-bezier(.32, .72, 0, 1);
  height: 100%;
  overflow-y: auto;
  padding: 28px 22px 44px;
  box-sizing: border-box;
  font-size: 14px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.mg-inner { max-width: 760px; margin: 0 auto; }

/* ---------- 头部 ---------- */
.mg-head { display: flex; align-items: center; gap: 16px; margin-bottom: 26px; padding: 0 2px; }
.mg-logo {
  position: relative;
  width: 52px; height: 52px; flex: 0 0 52px; border-radius: 16px;
  display: grid; place-items: center;
  background: #000;
  box-shadow: 0 6px 20px rgba(0,0,0,.18), inset 0 0 0 1px rgba(128,128,128,.28);
  overflow: hidden;
  isolation: isolate;
}
/* 流动的黑白渐变：比容器大 3 倍，靠 background-position 循环推移 */
.mg-logo::before {
  content: '';
  position: absolute; inset: 0; z-index: 0;
  background-image: linear-gradient(
    115deg,
    #000000 0%,
    #2b2b2b 12%,
    #ffffff 28%,
    #6e6e6e 44%,
    #000000 58%,
    #d8d8d8 74%,
    #ffffff 86%,
    #000000 100%
  );
  background-size: 320% 320%;
  animation: mg-flow 7s linear infinite;
}
/* 斜向扫光，周期性掠过 */
.mg-logo::after {
  content: '';
  position: absolute; inset: -40%; z-index: 1;
  background: linear-gradient(
    100deg,
    transparent 38%,
    rgba(255,255,255,.62) 50%,
    transparent 62%
  );
  background-size: 240% 100%;
  animation: mg-sheen 3.4s cubic-bezier(.45, 0, .25, 1) infinite;
  pointer-events: none;
}
.mg-logo svg { position: relative; z-index: 2; color: #fff; mix-blend-mode: difference; }
@keyframes mg-flow {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
@keyframes mg-sheen {
  0% { background-position: 185% 0; }
  55%, 100% { background-position: -85% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .mg-logo::before, .mg-logo::after { animation: none; }
  .mg-logo::after { opacity: 0; }
}
.mg-head-text { min-width: 0; flex: 1; }
.mg-title { font-size: 21px; font-weight: 700; letter-spacing: -.2px; margin: 0 0 2px; }
.mg-sub { font-size: 12.5px; color: var(--mg-text-2); margin: 0; }

/* ---------- 徽章 ---------- */
.mg-badge {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 6px 14px; border-radius: 999px;
  font-size: 12.5px; font-weight: 600; white-space: nowrap;
  border: 1px solid var(--mg-line-2);
  background: var(--mg-surface);
  transition: all .2s var(--mg-ease);
}
.mg-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--mg-text-3); flex: 0 0 7px; }
.mg-badge.ok { color: var(--mg-ok); border-color: color-mix(in srgb, var(--mg-ok) 30%, transparent); background: color-mix(in srgb, var(--mg-ok) 11%, transparent); }
.mg-badge.ok .mg-dot { background: var(--mg-ok); box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--mg-ok) 16%, transparent); }
.mg-badge.warn { color: var(--mg-warn); border-color: color-mix(in srgb, var(--mg-warn) 30%, transparent); background: color-mix(in srgb, var(--mg-warn) 11%, transparent); }
.mg-badge.warn .mg-dot { background: var(--mg-warn); box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--mg-warn) 16%, transparent); }
.mg-badge.err { color: var(--mg-err); border-color: color-mix(in srgb, var(--mg-err) 30%, transparent); background: color-mix(in srgb, var(--mg-err) 11%, transparent); }
.mg-badge.err .mg-dot { background: var(--mg-err); box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--mg-err) 16%, transparent); }

/* ---------- 卡片 ---------- */
.mg-card {
  border-radius: var(--mg-radius);
  background: var(--mg-surface);
  margin-bottom: 14px;
  overflow: hidden;
  border: 1px solid var(--mg-line);
  transition: border-color .2s var(--mg-ease);
}
.mg-card:hover { border-color: var(--mg-line-2); }
.mg-card-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 17px 22px 0;
}
.mg-card-title { font-size: 14.5px; font-weight: 650; letter-spacing: -.1px; margin: 0; }
.mg-card-body { padding: 14px 22px 20px; }

/* ---------- 信息行 ---------- */
.mg-rows { display: flex; flex-direction: column; gap: 2px; }
.mg-row { display: flex; align-items: center; gap: 14px; padding: 9px 0; min-height: 26px; }
.mg-row + .mg-row { border-top: 1px solid var(--mg-line); }
.mg-k { flex: 0 0 84px; font-size: 13px; color: var(--mg-text-2); }
.mg-v { flex: 1; min-width: 0; font-size: 13.5px; word-break: break-all; }

/* ---------- 地址 ---------- */
.mg-addr { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mg-addr code {
  font-family: var(--mg-mono); font-size: 12.5px;
  padding: 4px 10px; border-radius: 9px;
  background: var(--mg-surface-2);
}
.mg-addr-actions { display: inline-flex; gap: 6px; }

/* ---------- 按钮（Miuix 胶囊） ---------- */
.mg-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  padding: 9px 20px; border-radius: 999px;
  border: 1px solid transparent;
  background: var(--mg-surface-2); color: inherit;
  font-size: 13.5px; font-family: inherit; font-weight: 600;
  cursor: pointer; white-space: nowrap;
  transition: background .18s var(--mg-ease), transform .12s var(--mg-ease),
              opacity .18s var(--mg-ease), box-shadow .18s var(--mg-ease);
}
.mg-btn:hover:not(:disabled) { background: var(--mg-surface-3); }
.mg-btn:active:not(:disabled) { transform: scale(.965); }
.mg-btn:disabled { opacity: .38; cursor: not-allowed; }
.mg-btn:focus-visible { outline: 2px solid var(--mg-accent); outline-offset: 2px; }
.mg-btn.primary { background: var(--mg-accent); color: #fff; box-shadow: 0 3px 12px color-mix(in srgb, var(--mg-accent) 34%, transparent); }
.mg-btn.primary:hover:not(:disabled) { background: color-mix(in srgb, var(--mg-accent) 88%, #000); box-shadow: 0 5px 18px color-mix(in srgb, var(--mg-accent) 42%, transparent); }
.mg-btn.danger { color: var(--mg-err); background: color-mix(in srgb, var(--mg-err) 11%, transparent); }
.mg-btn.danger:hover:not(:disabled) { background: color-mix(in srgb, var(--mg-err) 18%, transparent); }
.mg-btn.mini { padding: 4px 12px; font-size: 12px; border-radius: 999px; font-weight: 600; }

.mg-actions { display: flex; flex-wrap: wrap; gap: 10px; }

/* ---------- 进度 ---------- */
.mg-progress { margin-top: 16px; }
.mg-progress-head { display: flex; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--mg-text-2); margin-bottom: 8px; }
.mg-bar { height: 7px; border-radius: 999px; background: var(--mg-surface-3); overflow: hidden; }
.mg-bar-fill { height: 100%; border-radius: 999px; background: var(--mg-accent); transition: width .35s var(--mg-ease); }
.mg-bar-fill.indeterminate { width: 36% !important; animation: mg-slide 1.35s var(--mg-ease) infinite; }
@keyframes mg-slide { 0% { margin-left: -36%; } 100% { margin-left: 100%; } }

/* ---------- 表单 ---------- */
.mg-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(178px, 1fr)); gap: 16px; }
.mg-field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.mg-label { font-size: 12.5px; color: var(--mg-text-2); font-weight: 550; padding-left: 2px; }
.mg-input, .mg-select {
  padding: 10px 14px; border-radius: 13px;
  border: 1px solid var(--mg-line-2);
  background: var(--mg-surface); color: inherit;
  font-size: 13.5px; font-family: inherit;
  width: 100%; box-sizing: border-box;
  transition: border-color .18s var(--mg-ease), background .18s var(--mg-ease), box-shadow .18s var(--mg-ease);
}
.mg-input:hover, .mg-select:hover { background: var(--mg-surface-2); }
.mg-input:focus, .mg-select:focus {
  outline: none;
  border-color: var(--mg-accent);
  background: var(--mg-surface-2);
  box-shadow: 0 0 0 3.5px color-mix(in srgb, var(--mg-accent) 16%, transparent);
}
.mg-input::placeholder { color: var(--mg-text-3); }

/* ---------- 开关 ---------- */
.mg-check { display: inline-flex; align-items: center; gap: 10px; font-size: 13.5px; cursor: pointer; user-select: none; }
.mg-check input { width: 17px; height: 17px; accent-color: var(--mg-accent); cursor: pointer; }

/* ---------- 提示 ---------- */
.mg-note, .mg-error {
  display: flex; align-items: flex-start; gap: 9px;
  padding: 13px 18px; border-radius: 15px; font-size: 13px; margin-bottom: 14px;
}
.mg-note { background: color-mix(in srgb, var(--mg-accent) 11%, transparent); color: var(--mg-accent); }
.mg-error { background: color-mix(in srgb, var(--mg-err) 11%, transparent); color: var(--mg-err); }

/* ---------- 日志 ---------- */
.mg-log {
  margin: 0; padding: 16px 20px 20px;
  font-family: var(--mg-mono); font-size: 11.5px; line-height: 1.75;
  max-height: 250px; overflow: auto;
  white-space: pre-wrap; word-break: break-all;
  color: var(--mg-text-2);
}
.mg-empty { color: var(--mg-text-3); font-size: 13px; padding: 6px 0; }
.mg-hint { font-size: 12px; color: var(--mg-warn); margin: 0; font-weight: 550; }
`

    function ensureStyle() {
      if (typeof document === 'undefined') return
      if (document.getElementById(STYLE_ID)) return
      const el = document.createElement('style')
      el.id = STYLE_ID
      el.textContent = CSS
      document.head.appendChild(el)
    }

    // ---------------------------------------------------------------- text

    const T = {
      title: 'Magpie 网关',
      subtitle: '统一管理各类 Agent 模型接入',
      overview: '状态',
      actions: '操作',
      settings: '设置',
      logs: '日志',
      install: '安装网关',
      reinstall: '重装',
      start: '启动网关',
      stop: '停止网关',
      update: '检查更新',
      check: '诊断',
      copy: '复制',
      open: '打开',
      save: '保存设置',
      saving: '保存中…',
      noLog: '（暂无日志）',
      unsupported: '当前平台不受支持',
      reading: '读取中…',
      installing: '正在安装',
      downloading: '正在下载',
      version: '插件版本',
      magpieVersion: 'magpie 版本',
      mode: '启动方式',
      gateway: '网关地址',
      web: 'Web 地址',
      lastError: '最近错误',
      autoStart: '随引擎自动启动',
      needsRestart: '有改动需要重启网关',
      keyHint: '留空则每次启动随机生成',
    }

    const MODE_TEXT = { web: '网关 + 网页控制台', serve: '仅网关' }

    function statusOf(state) {
      if (!state) return { tone: '', text: T.reading }
      if (!state.platformOk) return { tone: 'err', text: T.unsupported }
      if (state.installing) return { tone: 'warn', text: T.installing }
      if (state.running) return { tone: 'ok', text: state.owned ? '运行中' : '运行中（外部启动）' }
      if (!state.installed) return { tone: 'warn', text: '未安装' }
      return { tone: '', text: '已停止' }
    }

    function humanSize(bytes) {
      if (!bytes) return ''
      const mb = bytes / (1024 * 1024)
      return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`
    }

    // ---------------------------------------------------------- components

    // 品牌图形：左下角实心节点 + 三段渐次展开的弧。与 icon.svg 同源，
    // 语义上既是网关发出的数据流，也像喜鹊展开的羽翼。
    function MagpieMark(props) {
      const size = (props && props.size) || 24
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: { display: 'block' } },
        h(
          'g',
          { transform: 'translate(-1 -4)' },
          h('circle', { cx: 6.4, cy: 17.6, r: 2.3, fill: 'currentColor' }),
          h(
            'g',
            { fill: 'none', stroke: 'currentColor', strokeWidth: 2.05, strokeLinecap: 'round' },
            h('path', { d: 'M10 15.3C11.5 14.4 12.4 13 12.8 11.1' }),
            h('path', { d: 'M10.2 18.9C13.3 17.6 15.2 15 16.2 11.4' }),
            h('path', { d: 'M9.4 21.7C14.7 20.4 18.8 16.8 20.7 10.6' }),
          ),
        ),
      )
    }

    function Badge(props) {
      return h('span', { className: `mg-badge ${props.tone || ''}` }, h('span', { className: 'mg-dot' }), props.text)
    }

    function InfoRow(props) {
      return h('div', { className: 'mg-row' }, h('div', { className: 'mg-k' }, props.label), h('div', { className: 'mg-v' }, props.children))
    }

    function AddressRow(props) {
      return h(
        'div',
        { className: 'mg-addr' },
        h('code', null, props.value || '—'),
        props.value
          ? h(
              'span',
              { className: 'mg-addr-actions' },
              props.onOpen ? h('button', { type: 'button', className: 'mg-btn mini', onClick: props.onOpen }, T.open) : null,
              h('button', { type: 'button', className: 'mg-btn mini', onClick: props.onCopy }, T.copy),
            )
          : null,
      )
    }

    function ProgressBar(props) {
      const { transfer } = props
      if (!transfer || !transfer.active) return null
      const known = transfer.total > 0
      const pct = known ? Math.min(100, Math.round((transfer.received / transfer.total) * 100)) : 0
      const detail = known
        ? `${humanSize(transfer.received)} / ${humanSize(transfer.total)} · ${pct}%`
        : `${humanSize(transfer.received)} 已下载`
      return h(
        'div',
        { className: 'mg-progress' },
        h(
          'div',
          { className: 'mg-progress-head' },
          h('span', null, `${T.downloading}${transfer.label ? ` · ${transfer.label}` : ''}`),
          h('span', null, detail),
        ),
        h(
          'div',
          { className: 'mg-bar' },
          h('div', { className: `mg-bar-fill${known ? '' : ' indeterminate'}`, style: known ? { width: `${pct}%` } : undefined }),
        ),
      )
    }

    // ---------------------------------------------------------------- page

    function MagpiePage() {
      const [state, setState] = useState(null)
      const [form, setForm] = useState(null)
      const [busy, setBusy] = useState('')
      const [note, setNote] = useState(null)
      const [error, setError] = useState(null)
      const timer = useRef(null)

      useEffect(() => {
        ensureStyle()
      }, [])

      const pull = useCallback(async (initial) => {
        try {
          const next = await request('status')
          setState(next)
          if (initial && next && next.settings) setForm({ ...next.settings })
          setError(null)
        } catch (err) {
          setError(err && err.message ? err.message : String(err))
        }
      }, [])

      useEffect(() => {
        pull(true)
        timer.current = setInterval(() => pull(false), 1500)
        return () => {
          if (timer.current) clearInterval(timer.current)
        }
      }, [pull])

      const act = useCallback(
        async (name, fn) => {
          setBusy(name)
          setNote(null)
          setError(null)
          try {
            const result = await fn()
            if (result && result.message) setNote(result.message)
            await pull(false)
          } catch (err) {
            setError(err && err.message ? err.message : String(err))
          } finally {
            setBusy('')
          }
        },
        [pull],
      )

      const copy = useCallback(async (value) => {
        if (!value) return
        try {
          await navigator.clipboard.writeText(value)
          setNote('已复制到剪贴板')
        } catch {
          setNote(`复制失败，请手动复制：${value}`)
        }
      }, [])

      const open = useCallback((value) => {
        if (!value) return
        try {
          window.open(value, '_blank', 'noopener,noreferrer')
        } catch {
          setNote(`请用浏览器打开：${value}`)
        }
      }, [])

      const save = useCallback(async () => {
        if (!form) return
        await act('save', () => request('settings', 'POST', form))
      }, [form, act])

      const disabled = busy !== ''
      const installed = Boolean(state && state.installed)
      const running = Boolean(state && state.running)
      const canStart = Boolean(state && state.canStart)
      const canStop = Boolean(state && state.canStop)
      const badge = statusOf(state)

      const bind = (key) => ({
        value: form && form[key] !== undefined ? form[key] : '',
        onChange: (event) => setForm({ ...form, [key]: event.target.value }),
      })

      return h(
        'div',
        { className: 'mg-page' },
        h(
          'div',
          { className: 'mg-inner' },

          // ---------- 头部
          h(
            'div',
            { className: 'mg-head' },
            h(
              'div',
              { className: 'mg-logo' },
              h(MagpieMark, { size: 26 }),
            ),
            h(
              'div',
              { className: 'mg-head-text' },
              h('div', { className: 'mg-title' }, T.title),
              h('div', { className: 'mg-sub' }, T.subtitle),
            ),
            h(Badge, { tone: badge.tone, text: badge.text }),
          ),

          note ? h('div', { className: 'mg-note' }, note) : null,
          error ? h('div', { className: 'mg-error' }, error) : null,

          // ---------- 状态
          h(
            'div',
            { className: 'mg-card' },
            h('div', { className: 'mg-card-head' }, h('h2', { className: 'mg-card-title' }, T.overview)),
            h(
              'div',
              { className: 'mg-card-body' },
              h(
                'div',
                { className: 'mg-rows' },
                h(InfoRow, { label: T.version }, (state && state.pluginVersion) || '—'),
                h(InfoRow, { label: T.magpieVersion }, (state && state.version) || '—'),
                h(InfoRow, { label: T.mode }, MODE_TEXT[(state && state.mode) || 'web'] || '—'),
                h(
                  InfoRow,
                  { label: T.gateway },
                  h(AddressRow, {
                    value: state && state.gatewayUrl,
                    onCopy: () => copy(state && state.gatewayUrl),
                  }),
                ),
                h(
                  InfoRow,
                  { label: T.web },
                  h(AddressRow, {
                    value: state && state.webUrl,
                    onOpen: () => open(state && state.webUrl),
                    onCopy: () => copy(state && state.webUrl),
                  }),
                ),
                state && state.lastError ? h(InfoRow, { label: T.lastError }, h('span', { style: { color: 'var(--mg-err)' } }, state.lastError)) : null,
              ),
              h(ProgressBar, { transfer: state && state.transfer }),
            ),
          ),

          // ---------- 操作
          h(
            'div',
            { className: 'mg-card' },
            h('div', { className: 'mg-card-head' }, h('h2', { className: 'mg-card-title' }, T.actions)),
            h(
              'div',
              { className: 'mg-card-body' },
              h(
                'div',
                { className: 'mg-actions' },
                running
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'mg-btn danger',
                        disabled: disabled || !canStop,
                        onClick: () => act('stop', () => request('stop', 'POST')),
                      },
                      T.stop,
                    )
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'mg-btn primary',
                        disabled: disabled || !canStart,
                        onClick: () => act('start', () => request('start', 'POST')),
                      },
                      T.start,
                    ),
                h(
                  'button',
                  { type: 'button', className: 'mg-btn', disabled: disabled || !installed, onClick: () => act('update', () => request('update', 'POST')) },
                  T.update,
                ),
                h('button', { type: 'button', className: 'mg-btn', disabled: disabled, onClick: () => act('check', () => request('check', 'POST')) }, T.check),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'mg-btn',
                    disabled: disabled || Boolean(state && state.installing),
                    onClick: () => act('install', () => request('install', 'POST')),
                  },
                  installed ? T.reinstall : T.install,
                ),
              ),
              state && state.installing && !(state.transfer && state.transfer.active)
                ? h('div', { className: 'mg-progress' }, h('div', { className: 'mg-bar' }, h('div', { className: 'mg-bar-fill indeterminate' })))
                : null,
            ),
          ),

          // ---------- 设置
          form
            ? h(
                'div',
                { className: 'mg-card' },
                h(
                  'div',
                  { className: 'mg-card-head' },
                  h('h2', { className: 'mg-card-title' }, T.settings),
                  state && state.needsRestart ? h('span', { className: 'mg-hint' }, T.needsRestart) : null,
                ),
                h(
                  'div',
                  { className: 'mg-card-body' },
                  h(
                    'div',
                    { className: 'mg-form' },
                    h(
                      'label',
                      { className: 'mg-field' },
                      h('span', { className: 'mg-label' }, '启动方式'),
                      h(
                        'select',
                        { ...bind('startMode'), className: 'mg-select' },
                        h('option', { value: 'web' }, 'web'),
                        h('option', { value: 'serve' }, 'serve'),
                      ),
                    ),
                    h(
                      'label',
                      { className: 'mg-field' },
                      h('span', { className: 'mg-label' }, '网关端口'),
                      h('input', { ...bind('gatewayPort'), type: 'number', className: 'mg-input' }),
                    ),
                    form.startMode === 'web'
                      ? h(
                          'label',
                          { className: 'mg-field' },
                          h('span', { className: 'mg-label' }, '网页端口'),
                          h('input', { ...bind('webPort'), type: 'number', className: 'mg-input' }),
                        )
                      : null,
                    h(
                      'label',
                      { className: 'mg-field' },
                      h('span', { className: 'mg-label' }, '网页版 key'),
                      h('input', { ...bind('webKey'), placeholder: T.keyHint, className: 'mg-input' }),
                    ),
                    h(
                      'label',
                      { className: 'mg-field' },
                      h('span', { className: 'mg-label' }, '代理用法'),
                      h(
                        'select',
                        { ...bind('proxyMode'), className: 'mg-select' },
                        h('option', { value: 'off' }, '不用代理'),
                        h('option', { value: 'fallback' }, '直连失败再用'),
                        h('option', { value: 'always' }, '始终使用'),
                      ),
                    ),
                    form.proxyMode !== 'off'
                      ? h(
                          'label',
                          { className: 'mg-field' },
                          h('span', { className: 'mg-label' }, '代理地址'),
                          h('input', { ...bind('proxy'), placeholder: 'http://127.0.0.1:7890', className: 'mg-input' }),
                        )
                      : null,
                  ),
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', marginTop: '20px', flexWrap: 'wrap' } },
                    h(
                      'label',
                      { className: 'mg-check' },
                      h('input', {
                        type: 'checkbox',
                        checked: Boolean(form.autoStart),
                        onChange: (event) => setForm({ ...form, autoStart: event.target.checked }),
                      }),
                      h('span', null, T.autoStart),
                    ),
                    h('button', { type: 'button', className: 'mg-btn primary', disabled: disabled, onClick: save }, busy === 'save' ? T.saving : T.save),
                  ),
                ),
              )
            : null,

          // ---------- 日志
          h(
            'div',
            { className: 'mg-card' },
            h('div', { className: 'mg-card-head' }, h('h2', { className: 'mg-card-title' }, T.logs)),
            state && state.logTail
              ? h('pre', { className: 'mg-log' }, state.logTail)
              : h('div', { className: 'mg-card-body' }, h('div', { className: 'mg-empty' }, T.noLog)),
          ),
        ),
      )
    }

    // ---------------------------------------------------------- sidebar icon

    function MagpieIcon(props) {
      const size = (props && props.size) || 16
      return h(MagpieMark, { size })
    }

    // ------------------------------------------------------------- register

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, MagpiePage))
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: () => 'Magpie' }, MagpieIcon),
        )
      },
    }
  },
})
