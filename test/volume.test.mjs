/**
 * Regression test for the audibility fix: the plugin's own `volume` setting is
 * the master gain, while uisfx applies a second, per-cue `defaultVolume` when
 * the player is called without an explicit `volume`. Multiplying the two left
 * task completion far too quiet. The plugin must request unity voice gain so
 * the volume slider is the only gain control.
 *
 * The client bundle is evaluated against a minimal fake AudioContext that
 * records every GainNode's starting value.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadClientBundle() {
  let definition
  const gains = []

  class FakeGainNode {
    constructor() {
      this.gain = { value: 1 }
      gains.push(this)
    }
    connect() {}
    disconnect() {}
  }

  class FakeBufferSource {
    constructor() {
      this.playbackRate = { value: 1 }
    }
    connect() {}
    disconnect() {}
    addEventListener() {}
    start() {}
    stop() {}
  }

  class FakeAudioContext {
    constructor() {
      this.state = 'running'
      this.currentTime = 0
      this.sampleRate = 44100
      this.destination = {}
    }
    createGain() { return new FakeGainNode() }
    createBufferSource() { return new FakeBufferSource() }
    createBuffer(_channels, length) {
      return {
        getChannelData: () => new Float32Array(length),
      }
    }
    resume() { return Promise.resolve() }
    close() { return Promise.resolve() }
  }

  const source = readFileSync(join(root, 'lib/client.js'), 'utf8')
  globalThis.window = {
    __ModuleLoader__: { load: (def) => { definition = def } },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    AudioContext: FakeAudioContext,
  }
  globalThis.document = { addEventListener() {}, removeEventListener() {}, querySelector: () => null }
  globalThis.Element = class Element {}
  globalThis.fetch = () => Promise.resolve({ json: () => Promise.resolve({ ok: false }) })

  // eslint-disable-next-line no-eval
  ;(0, eval)(source)
  assert.equal(definition?.id, 'dsh-plugin-uisfx', 'client bundle should register itself')

  const react = {
    createElement: () => null,
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: () => {},
  }
  const mod = definition.factory((name) => {
    if (name === 'react') return react
    throw new Error(`unexpected require(${name})`)
  })
  return { mod, gains }
}

function mountPlugin() {
  const { mod, gains } = loadClientBundle()
  let service
  const ctx = {
    reflect: { provide: (name, value) => { if (name === 'uisfx') service = value; return () => {} } },
    locale: { register: () => () => {}, bind: () => (key) => key },
    slots: { inject: () => () => {}, register: () => () => {} },
    sessions: {
      list: { getSnapshot: () => ({ ids: [], byId: {}, phase: 'ready', projectionsBySession: {} }), subscribe: () => () => {} },
      binding: () => undefined,
    },
    uiSession: {
      current: { getSnapshot: () => ({ key: 's1' }), subscribe: () => () => {} },
      sessionStatus: { getSnapshot: () => new Map(), subscribe: () => () => {} },
    },
    effect: (fn) => { fn(); return () => {} },
  }
  mod.apply(ctx)
  assert.ok(service, 'plugin should provide the ctx.uisfx service')
  return { service, gains }
}

test('task completion is played at unity voice gain so the volume slider is the only gain', () => {
  const { service, gains } = mountPlugin()

  service.play('task.success')

  const values = gains.map((node) => node.gain.value)
  assert.ok(
    values.includes(1),
    `expected a unity voice gain (no per-cue defaultVolume multiplier), got gains ${JSON.stringify(values)}`,
  )
})
