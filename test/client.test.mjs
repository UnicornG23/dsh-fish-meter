import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const code = fs.readFileSync(path.join(dir, '..', 'client.js'), 'utf8')

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`ok - ${name}`)
}

function mount() {
  let loaded
  const head = { children: [], appendChild(node) { this.children.push(node) } }
  const body = {}
  const documentStub = {
    createElement: () => ({ setAttribute() {}, remove() {}, textContent: '' }),
    head,
    body,
    addEventListener() {},
    removeEventListener() {},
  }
  const sandbox = {
    window: { __ModuleLoader__: { load(definition) { loaded = definition } } },
    document: documentStub,
    Node: class Node {},
  }
  vm.createContext(sandbox)
  vm.runInContext(code, sandbox)

  const hookState = { open: false }
  const fakeReact = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: () => [
      hookState.open,
      (next) => { hookState.open = typeof next === 'function' ? next(hookState.open) : next },
    ],
    useRef: (initial) => ({ current: initial }),
    useId: () => ':r1:',
    useEffect: () => {},
  }
  const fakeReactDom = {
    createPortal: (node, container) => ({ __portal: true, node, container }),
  }
  const plugin = loaded.factory((spec) => {
    if (spec === 'react') return fakeReact
    if (spec === 'react-dom') return fakeReactDom
    throw new Error(`unexpected require: ${spec}`)
  })

  let registered
  const cleanups = []
  plugin.apply({
    slots: {
      inject(name, callback) {
        assert.equal(name, 'conversation.composer.dock')
        callback()
      },
      register(options, component) {
        registered = { options, component }
        return () => {}
      },
    },
    effect(fn) {
      cleanups.push(fn())
    },
  })

  return { loaded, plugin, registered, cleanups, hookState, document: documentStub, body, fakeReact }
}

check('浏览器端能自注册并往 composer dock 挂一个 fish-meter 小品', () => {
  const mounted = mount()
  assert.equal(mounted.loaded.id, 'dsh-fish-meter')
  assert.deepEqual(Array.from(mounted.plugin.inject), ['slots'])
  assert.equal(mounted.registered.options.id, 'fish-meter')
  assert.equal(mounted.registered.options.order, 2)
  assert.equal(mounted.cleanups.length, 1)
})

check('默认是按钮，单击打开毛玻璃小窗（portal 到 body）', () => {
  const mounted = mount()
  const pressure = { projectedTokens: 212751, pressureTokens: 198100, contextWindow: 1048576 }
  const breakdown = { systemTokens: 5000, toolsTokens: 12000, messageTokens: 195751 }
  const props = {
    useProjection(name) {
      if (name === 'contextPressure') return pressure
      if (name === 'contextBreakdown') return breakdown
      return undefined
    },
  }

  const closed = mounted.registered.component(props)
  const anchor = closed.children[0]
  assert.equal(anchor.type, 'span')
  assert.equal(anchor.props['data-composer-stat'], 'fish-meter')
  assert.equal(closed.children[1], null)

  const button = anchor.children[0]
  assert.equal(button.type, 'button')
  assert.equal(button.props['aria-haspopup'], 'dialog')
  assert.equal(button.props['aria-expanded'], false)
  assert.match(button.props['aria-label'], /20%/)
  assert.equal(button.children[1].children[0], '上下文 213K tok')

  button.props.onClick()
  const opened = mounted.registered.component(props)
  const portal = opened.children[1]
  assert.equal(portal.__portal, true)
  assert.equal(portal.container, mounted.body)

  const panel = portal.node
  assert.equal(panel.props.className, 'dfm-panel')
  assert.equal(panel.props.role, 'dialog')
  assert.equal(panel.props.style.positionAnchor, anchor.props.style.anchorName)
  assert.equal(panel.children[0].children[1].children[0], '212,751 tok')

  const values = panel.children[2].children.flat(Infinity)
    .filter((node) => node && node.type === 'dd')
    .map((node) => node.children[0])
  assert.deepEqual(values, ['20%', '1,048,576 tok', '835,825 tok', '5,000 tok', '12,000 tok', '195,751 tok'])

  // 打开后要重新取按钮：闭包里的 open 是上一次渲染的值
  opened.children[0].children[0].props.onClick()
  const reclosed = mounted.registered.component(props)
  assert.equal(reclosed.children[1], null)
})

check('没有上下文投影时不渲染', () => {
  const mounted = mount()
  assert.equal(mounted.registered.component({ useProjection: () => undefined }), null)
})

console.log(`\n${passed} 个客户端测试全过，本鱼的小鱼点开有详情啦。`)
