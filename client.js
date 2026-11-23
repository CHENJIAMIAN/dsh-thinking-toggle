/**
 * Toggle-thinking: a single composer-toolbar button that switches the current
 * model's reasoning effort between "off" (thinking disabled) and the last
 * reasoning level it was on, cycling on every click.
 *
 * It reads the same per-session ModelDirectory that the built-in model menu
 * uses, so a change here is what the model seat shows next, and it submits
 * through the same `session.selectModel` call.
 */
window.__ModuleLoader__.load({
  id: 'dsh-thinking-toggle',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'toggleThinking'
    const OFF = 'off'

    const DICT = {
      zh: {
        on: '思考',
        off: '未思考',
        label: '模型思考开关',
        turnOn: '点击开启思考',
        turnOff: '点击关闭思考',
        failed: '切换失败：{message}',
      },
      en: {
        on: 'Thinking',
        off: 'Off',
        label: 'Thinking toggle',
        turnOn: 'Turn thinking on',
        turnOff: 'Turn thinking off',
        failed: 'Switch failed: {message}',
      },
    }

    const CSS = [
      '.dsh-tt-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 9px;',
      'border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);',
      'font-size:13px;line-height:20px;font-weight:400;white-space:nowrap;cursor:pointer;',
      'font-family:inherit;transition:background-color .12s ease,color .12s ease}',
      '.dsh-tt-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.dsh-tt-btn:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}',
      '.dsh-tt-btn:disabled{opacity:.5;cursor:default}',
      '.dsh-tt-dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--dsw-alias-label-dimmed);transition:background-color .12s ease}',
      '.dsh-tt-btn.dsh-tt-on{color:var(--dsw-alias-label-primary)}',
      '.dsh-tt-btn.dsh-tt-on .dsh-tt-dot{background:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent)}',
      '.dsh-tt-btn.dsh-tt-err{color:var(--dsw-alias-state-error-primary)}',
    ].join('')

    /** Find one provider's exact model entry in the loaded catalog groups. */
    function findModel(groups, provider, model) {
      if (!Array.isArray(groups)) return undefined
      for (const group of groups) {
        if (group.id !== provider) continue
        const models = group.models || []
        for (const entry of models) if (entry.id === model) return entry
      }
      return undefined
    }

    function ThinkingToggle(props) {
      const sessionId = props.targetSessionId !== undefined ? props.targetSessionId : props.sessionId
      const getDirectory = props.getDirectory
      const t = props.t

      // Hidden for addressed subagent sessions: their model RPCs are unavailable.
      let isSubagent = false
      try {
        if (typeof props.useSession === 'function') {
          isSubagent = props.useSession(snapshot => Boolean(snapshot && snapshot.subagent))
        }
      } catch (_error) { isSubagent = false }

      const dir = React.useMemo(() => {
        try { return getDirectory(sessionId) } catch (_error) { return null }
      }, [sessionId, getDirectory])

      const subscribe = React.useCallback(cb => (dir ? dir.store.subscribe(cb) : () => {}), [dir])
      const getSnapshot = React.useCallback(() => (dir ? dir.store.getSnapshot() : null), [dir])
      const snap = React.useSyncExternalStore(subscribe, getSnapshot)

      React.useEffect(() => {
        if (!dir) return
        try { Promise.resolve(dir.load()).catch(() => {}) } catch (_error) { /* surfaced on the store */ }
      }, [dir])

      const lastOn = React.useRef(null)
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)

      if (isSubagent || !dir || !snap) return null
      const current = snap.current
      if (!current || !current.provider || !current.model) return null

      const modelEntry = findModel(snap.groups, current.provider, current.model)
      const reasoning = modelEntry && modelEntry.reasoning
      const efforts = reasoning && Array.isArray(reasoning.efforts) ? reasoning.efforts : []
      const hasOff = efforts.some(level => level.id === OFF)
      const nonOff = efforts.filter(level => level.id !== OFF)
      // Not a reasoning model, or no way to reach both states: nothing to toggle.
      if (!reasoning || !hasOff || nonOff.length === 0) return null

      const effective = current.reasoningEffort !== undefined
        ? current.reasoningEffort
        : reasoning.defaultEffort
      const on = effective !== OFF // undefined / default level means thinking is on
      if (on && effective !== undefined) lastOn.current = effective

      const chooseOnLevel = () => {
        const remembered = lastOn.current
        if (remembered && nonOff.some(level => level.id === remembered)) return remembered
        const fallbackDefault = reasoning.defaultEffort
        if (fallbackDefault && fallbackDefault !== OFF && nonOff.some(level => level.id === fallbackDefault)) {
          return fallbackDefault
        }
        return nonOff[nonOff.length - 1].id
      }

      const selecting = busy || snap.status === 'selecting'
      const toggle = () => {
        if (selecting) return
        setBusy(true)
        setError(null)
        const reasoningEffort = on ? OFF : chooseOnLevel()
        const selection = { provider: current.provider, model: current.model, reasoningEffort }
        Promise.resolve(dir.select(selection)).then((result) => {
          if (result && result.ok === false) {
            const message = result.error && result.error.message ? result.error.message : String(result.error)
            setError(message)
          }
        }).catch((failure) => {
          setError(failure && failure.message ? failure.message : String(failure))
        }).finally(() => { setBusy(false) })
      }

      const label = on ? (t ? t('on') : '思考') : (t ? t('off') : '未思考')
      const hint = error
        ? (t ? t('failed', { message: error }) : '切换失败：' + error)
        : (on ? (t ? t('turnOff') : '点击关闭思考') : (t ? t('turnOn') : '点击开启思考'))

      return h(React.Fragment, null,
        h('style', { key: 'style' }, CSS),
        h('button', {
          key: 'btn',
          type: 'button',
          className: 'dsh-tt-btn' + (on ? ' dsh-tt-on' : '') + (error ? ' dsh-tt-err' : ''),
          'aria-pressed': on,
          'aria-label': hint,
          title: hint,
          disabled: selecting,
          onMouseDown: event => event.preventDefault(),
          onClick: toggle,
        },
          h('span', { key: 'dot', className: 'dsh-tt-dot', 'aria-hidden': true }),
          h('span', { key: 'text', className: 'dsh-tt-text' }, label),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'toggle-thinking: dictionaries')
        ctx.inject(['slots', 'modelDirectories'], (scope) => {
          scope.slots.inject('conversation.input.left', () => scope.slots.register({
            name: 'conversation.input.left',
            id: 'toggle-thinking',
            order: 5,
            locale: NS,
            inject: (sessionId) => ({
              targetSessionId: sessionId,
              getDirectory: (sid) => scope.modelDirectories.directoryFor(sid),
            }),
          }, ThinkingToggle))
        })
      },
    }
  },
})
