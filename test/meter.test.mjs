import assert from 'node:assert/strict'

import { buildMeterReport, formatTokens, sumUsage } from '../lib/meter.js'

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`ok - ${name}`)
}

check('sumUsage 汇总 usage 并跳过无关事件', () => {
  const events = [
    { type: 'user/message', data: {} },
    {
      type: 'assistant/message',
      data: {
        usage: {
          inputTokens: 100,
          outputTokens: 20,
          totalTokens: 120,
          cacheReadTokens: 40,
          cacheWriteTokens: 10,
          reasoningTokens: 5,
        },
      },
    },
    { type: 'assistant/message', data: { usage: { inputTokens: 50, outputTokens: 10 } } },
    { type: 'assistant/message', data: {} },
  ]
  const sum = sumUsage(events)
  assert.equal(sum.calls, 2)
  assert.equal(sum.input, 150)
  assert.equal(sum.output, 30)
  assert.equal(sum.cacheRead, 40)
  assert.equal(sum.cacheWrite, 10)
  assert.equal(sum.reasoning, 5)
  assert.equal(sum.grand, 180)
})

check('buildMeterReport 处理缺失的压力字段', () => {
  const text = buildMeterReport({ sessionId: 's1', pressure: {}, measurement: {}, usage: { calls: 0 } })
  assert.match(text, /还没量到/)
  assert.match(text, /还没有记录到 usage/)
})

check('buildMeterReport 带压力与用量', () => {
  const text = buildMeterReport({
    sessionId: 's1',
    pressure: { pressureTokens: 12000, contextWindow: 128000 },
    measurement: { totalTokens: 12000, surfaceTokens: 2000, baseline: { tokens: 10000 }, surfaceDeltaTokens: 2000 },
    usage: { calls: 3, input: 1000, output: 200, cacheRead: 300, cacheWrite: 50, reasoning: 80, grand: 1200 },
  })
  assert.match(text, /12,000 \/ 128,000/)
  assert.match(text, /9\.4%/)
  assert.match(text, /基线 10,000 \+ 增量 2,000/)
  assert.match(text, /3 次模型回复/)
})

check('formatTokens', () => {
  assert.equal(formatTokens(1234567), '1,234,567')
  assert.equal(formatTokens(undefined), '—')
})

console.log(`\n${passed} 个测试全过，本鱼吃得开心。`)
