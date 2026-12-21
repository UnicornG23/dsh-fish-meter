/**
 * dsh-fish-meter 的浏览器半端：
 * 在会话统计条（conversation.composer.dock）里加一个「上下文」小品，
 * 单击弹出与内置统计同款的毛玻璃小窗。
 *
 * 数据：useProjection('contextPressure') 与 useProjection('contextBreakdown')
 * 口径：used = projectedTokens ?? pressureTokens（与内置上下文环一致）
 */
window.__ModuleLoader__.load({
  id: 'dsh-fish-meter',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const CSS = `
.dfm-anchor{min-width:0;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));display:inline-flex}
.dfm-pill{box-sizing:border-box;border-radius:var(--dsw-radius-sm);max-width:100%;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;background:0 0;border:none;align-items:center;gap:6px;padding:1px 8px;display:inline-flex}
.dfm-pill svg{flex:none;width:14px;height:14px}
.dfm-label{text-overflow:ellipsis;min-width:0;overflow:hidden}
button.dfm-pill{cursor:pointer}
button.dfm-pill[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
@media (hover:hover){button.dfm-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.dfm-panel{z-index:1100;box-sizing:border-box;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu);width:max-content;min-width:min(300px,100vw - 24px);max-width:min(440px,100vw - 24px);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-secondary);cursor:default;max-height:calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top,12px)));--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);position-area:none;top:max(12px, var(--dsh-frame-overlay-top,12px));bottom:calc(anchor(top) + 8px);left:anchor(left);position-try-fallbacks:--dfm-stat-window, --dfm-stat-opposite, --dfm-stat-wide-opposite, --dfm-stat-tall, --dfm-stat-viewport;border:0;place-self:end start;height:fit-content;min-height:0;margin:0;padding:16px;font-size:12px;line-height:18px;position:fixed;right:12px;overflow:hidden auto}
.dfm-title{color:var(--dsw-alias-label-primary);justify-content:space-between;gap:16px;margin-bottom:8px;font-weight:500;display:flex}
.dfm-titleRule{border-top:.5px solid var(--dsw-alias-border-l2);margin-bottom:10px}
.dfm-titleValue{font-variant-numeric:tabular-nums}
.dfm-titleLabel{align-items:center;gap:6px;min-width:0;display:inline-flex}
.dfm-titleLabel svg{flex:none;width:14px;height:14px}
.dfm-details{color:var(--dsw-alias-label-tertiary);grid-template-columns:minmax(76px,auto) minmax(0,1fr);gap:6px 16px;margin:0;display:grid}
.dfm-details dt,.dfm-details dd{min-width:0;margin:0}
.dfm-details dd{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;text-align:right}
@position-try --dfm-stat-window{position-area:none;top:max(12px, var(--dsh-frame-overlay-top,12px));bottom:calc(anchor(top) + 8px);left:12px;right:12px;margin:0;align-self:safe end;justify-self:safe end}
@position-try --dfm-stat-opposite{top:calc(anchor(bottom) + 8px);bottom:12px;align-self:start}
@position-try --dfm-stat-wide-opposite{top:calc(anchor(bottom) + 8px);bottom:12px;left:12px;right:12px;align-self:start;justify-self:safe end}
@position-try --dfm-stat-tall{position-area:none;top:max(12px, var(--dsh-frame-overlay-top,12px));bottom:12px;left:anchor(left);right:12px;margin:0;align-self:safe start;justify-self:start}
@position-try --dfm-stat-viewport{position-area:none;inset:max(12px, var(--dsh-frame-overlay-top,12px)) 12px 12px;margin:0;align-self:safe start;justify-self:safe end}
`

    function compact(value) {
      if (!Number.isFinite(value) || value < 0) return '—'
      if (value < 1000) return String(Math.round(value))
      const scaled = (divisor) => {
        const v = value / divisor
        if (v >= 100) return String(Math.round(v))
        if (v >= 10) return String(Math.round(v * 10) / 10)
        return String(Math.round(v * 100) / 100)
      }
      if (value < 1e6) return scaled(1e3) + 'K'
      return scaled(1e6) + 'M'
    }

    function exact(value) {
      return Number.isFinite(value) ? Math.round(value).toLocaleString('en-US') : '—'
    }

    function FishIcon() {
      return h(
        'svg',
        { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M2.4 8c0-2.3 2.5-4.1 5.6-4.1 2.8 0 5 1.6 5.8 4.1-.8 2.5-3 4.1-5.8 4.1C4.9 12.1 2.4 10.3 2.4 8Z',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M13.6 8 15.5 6.3v3.4L13.6 8Z',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinejoin: 'round',
        }),
        h('circle', { cx: 5.6, cy: 7.2, r: 0.8, fill: 'currentColor' }),
      )
    }

    function FishMeterPill({ useProjection }) {
      const pressure = useProjection('contextPressure')
      const breakdown = useProjection('contextBreakdown')
      const [open, setOpen] = React.useState(false)
      const rootRef = React.useRef(null)
      const panelRef = React.useRef(null)
      const anchorName = `--dfm-stat-${React.useId().replace(/[^\w-]/g, '')}`

      React.useEffect(() => {
        if (!open) return
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        const onClick = (event) => {
          if (
            event.target instanceof Node
            && rootRef.current?.contains(event.target) !== true
            && panelRef.current?.contains(event.target) !== true
          ) setOpen(false)
        }
        document.addEventListener('keydown', onKeyDown)
        document.addEventListener('click', onClick, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown)
          document.removeEventListener('click', onClick, true)
        }
      }, [open])

      if (!pressure) return null
      const contextWindow = pressure.contextWindow
      if (contextWindow == null || contextWindow <= 0) return null
      const used = pressure.projectedTokens ?? pressure.pressureTokens
      if (used == null) return null

      const percent = Math.min(100, Math.round((used / contextWindow) * 100))
      const remaining = Math.max(0, contextWindow - used)
      const rows = [
        ['占用比例', `${percent}%`],
        ['上下文窗口', `${exact(contextWindow)} tok`],
        ['剩余', `${exact(remaining)} tok`],
      ]
      if (breakdown) {
        const total = (breakdown.systemTokens ?? 0) + (breakdown.toolsTokens ?? 0) + (breakdown.messageTokens ?? 0)
        if (total > 0) {
          rows.push(
            ['系统', `${exact(breakdown.systemTokens ?? 0)} tok`],
            ['工具', `${exact(breakdown.toolsTokens ?? 0)} tok`],
            ['消息', `${exact(breakdown.messageTokens ?? 0)} tok`],
          )
        }
      }

      const anchor = h(
        'span',
        {
          ref: rootRef,
          style: { anchorName },
          className: 'dfm-anchor',
          'data-composer-stat': 'fish-meter',
        },
        h(
          'button',
          {
            type: 'button',
            className: 'dfm-pill',
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            'aria-label': `上下文 ${exact(used)} / ${exact(contextWindow)} tokens（${percent}%）`,
            onClick: () => setOpen(!open),
          },
          h(FishIcon),
          h('span', { className: 'dfm-label' }, `上下文 ${compact(used)} tok`),
        ),
      )

      const dialog = open
        ? ReactDOM.createPortal(
          h(
            'div',
            {
              ref: panelRef,
              className: 'dfm-panel',
              role: 'dialog',
              'aria-label': '上下文用量',
              'data-fish-meter-dialog': true,
              style: { positionAnchor: anchorName },
            },
            h(
              'div',
              { className: 'dfm-title' },
              h('span', { className: 'dfm-titleLabel' }, h(FishIcon), '上下文用量'),
              h('span', { className: 'dfm-titleValue' }, `${exact(used)} tok`),
            ),
            h('div', { className: 'dfm-titleRule', 'aria-hidden': true }),
            h(
              'dl',
              { className: 'dfm-details' },
              rows.flatMap(([label, value]) => [
                h('dt', { key: `dt-${label}` }, label),
                h('dd', { key: `dd-${label}` }, value),
              ]),
            ),
          ),
          document.body,
        )
        : null

      return h(React.Fragment, null, anchor, dialog)
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const style = document.createElement('style')
        style.setAttribute('data-plugin-css', 'dsh-fish-meter')
        style.textContent = CSS
        document.head.appendChild(style)
        ctx.effect(() => () => style.remove(), 'dsh-fish-meter: 状态条样式')

        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'fish-meter',
          order: 2,
        }, FishMeterPill))
      },
    }
  },
})
