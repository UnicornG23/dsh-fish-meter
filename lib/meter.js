/**
 * dsh-fish-meter 的纯函数：汇总会话 usage、拼出饭量文本。
 * 不依赖任何 DSH 服务，方便单测。
 */

function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/**
 * 汇总会话事件里的 assistant/message usage。
 * @param {readonly any[] | undefined} events
 */
export function sumUsage(events) {
  const total = { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, reasoning: 0, grand: 0 }
  for (const event of events ?? []) {
    if (!event || event.type !== 'assistant/message') continue
    const usage = event.data?.usage
    if (!usage) continue
    const input = toNumber(usage.inputTokens)
    const output = toNumber(usage.outputTokens)
    total.calls += 1
    total.input += input
    total.output += output
    total.cacheRead += toNumber(usage.cacheReadTokens)
    total.cacheWrite += toNumber(usage.cacheWriteTokens)
    total.reasoning += toNumber(usage.reasoningTokens)
    total.grand += typeof usage.totalTokens === 'number' && Number.isFinite(usage.totalTokens)
      ? usage.totalTokens
      : input + output
  }
  return total
}

export function formatTokens(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—'
  return Math.round(Number(value)).toLocaleString('en-US')
}

/**
 * 拼一段给人看的饭量报告。
 * @param {{ sessionId: string, pressure?: any, measurement?: any, usage?: any }} input
 */
export function buildMeterReport({ sessionId, pressure, measurement, usage }) {
  const p = pressure ?? {}
  const m = measurement ?? {}
  const u = usage ?? { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, reasoning: 0, grand: 0 }

  const lines = ['🍚 大肥鱼饭量计', `会话：${sessionId}`]

  if (p.pressureTokens == null) {
    lines.push('上下文压力：还没量到（还没有记录到请求大小）')
  } else {
    let pct = ''
    if (p.contextWindow != null && p.contextWindow > 0) {
      pct = `（${((100 * p.pressureTokens) / p.contextWindow).toFixed(1)}%）`
    }
    lines.push(`上下文压力：${formatTokens(p.pressureTokens)} / ${formatTokens(p.contextWindow)} tokens${pct}`)
  }

  const base = m.baseline?.tokens
  lines.push(
    `当前请求测量：${formatTokens(m.totalTokens)} tokens（基线 ${formatTokens(base)} + 增量 ${formatTokens(m.surfaceDeltaTokens)}；surface ${formatTokens(m.surfaceTokens)}）`,
  )

  if (u.calls > 0) {
    lines.push(`本会话累计（${u.calls} 次模型回复）：`)
    lines.push(`  输入 ${formatTokens(u.input)}（缓存读 ${formatTokens(u.cacheRead)} / 写 ${formatTokens(u.cacheWrite)}）`)
    lines.push(`  输出 ${formatTokens(u.output)} · 推理 ${formatTokens(u.reasoning)}`)
    lines.push(`  合计 ${formatTokens(u.grand)} tokens`)
  } else {
    lines.push('本会话累计：还没有记录到 usage。')
  }

  return lines.join('\n')
}
