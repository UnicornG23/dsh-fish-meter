/**
 * dsh-fish-meter —— 大肥鱼的饭量计
 *
 * 一个只读的 Host 插件，注册 fish_meter 工具：
 *   - 当前上下文压力（tokenMeter.contextPressure）
 *   - 当前请求测量（tokenMeter.measure）
 *   - 本会话累计 usage（Session 里 assistant/message 事件的 usage）
 */

import { buildMeterReport, sumUsage } from './meter.js'

export const name = 'dsh-fish-meter'

const TOOL_DESCRIPTION = `看当前会话吃了多少 token：上下文压力（已用/窗口）、当前请求的 token 测量，以及本会话累计的输入/输出/缓存/推理 token。

只读，不改会话，也不发额外的模型请求。数据来自 Session 日志与 tokenMeter。

- format: text（默认）给人看的饭量；json 给结构化数据。`

export function apply(root, config = {}) {
  root.inject(['tools', 'sessions', 'tokenMeter'], (ctx) => {
    ctx.tools.register({
      name: 'fish_meter',
      description: TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          format: {
            type: 'string',
            enum: ['text', 'json'],
            description: 'text 默认给人看；json 给结构化数据。',
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['ok', 'text'],
          properties: {
            ok: { type: 'boolean' },
            text: { type: 'string' },
          },
        },
        render: (_args, value) => [{ type: 'text', text: String(value?.text ?? '') }],
      },
      isConcurrencySafe: () => true,
      execute: async (args, exec) => {
        try {
          const sessionId = exec?.agent?.id
          if (!sessionId) return { ok: false, text: '没有会话上下文（这个工具只在一个 Agent 会话里工作）。' }
          const session = ctx.sessions.get(sessionId)
          if (!session) return { ok: false, text: `找不到当前会话（${String(sessionId)}）。` }

          const pressure = ctx.tokenMeter.contextPressure(session) ?? {}
          const measurement = ctx.tokenMeter.measure(session) ?? {}
          const usage = sumUsage(session.snapshotEvents())

          if (args?.format === 'json') {
            return {
              ok: true,
              text: JSON.stringify(
                {
                  sessionId: String(sessionId),
                  pressure,
                  measurement: {
                    totalTokens: measurement.totalTokens ?? null,
                    surfaceTokens: measurement.surfaceTokens ?? null,
                    baseline: measurement.baseline ?? null,
                    surfaceDeltaTokens: measurement.surfaceDeltaTokens ?? null,
                  },
                  usage,
                },
                null,
                2,
              ),
            }
          }

          return {
            ok: true,
            text: buildMeterReport({ sessionId: String(sessionId), pressure, measurement, usage }),
          }
        } catch (error) {
          return { ok: false, text: `饭量计量失败了：${error?.message ?? String(error)}` }
        }
      },
    })
  })
}
