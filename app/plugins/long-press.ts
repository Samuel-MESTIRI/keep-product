import type { Directive } from 'vue'

/**
 * `v-long-press="handler"` : appui long (≈ 0,45 s) au doigt, ou clic droit à la
 * souris. Le clic qui suit l'appui long est annulé, pour qu'une carte-lien ne
 * s'ouvre pas en plus du menu. Le doigt qui bouge (défilement) annule l'appui.
 */
type Handler = (e: Event) => void
interface State { handler?: Handler, cleanup: () => void }

const DELAY = 450
const states = new WeakMap<HTMLElement, State>()

const longPress: Directive<HTMLElement, Handler | undefined> = {
  mounted(el, binding) {
    let timer: ReturnType<typeof setTimeout> | undefined
    let fired = false
    let x = 0
    let y = 0
    const clear = () => {
      clearTimeout(timer)
      timer = undefined
    }
    const fire = (e: Event) => {
      fired = true
      clear()
      navigator.vibrate?.(10)
      states.get(el)?.handler?.(e)
    }
    const down = (e: PointerEvent) => {
      if (e.button > 0) return
      fired = false
      x = e.clientX
      y = e.clientY
      clear()
      timer = setTimeout(() => fire(e), DELAY)
    }
    const move = (e: PointerEvent) => {
      if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) clear()
    }
    const click = (e: MouseEvent) => {
      if (!fired) return
      e.preventDefault()
      e.stopPropagation()
      fired = false
    }
    // Clic droit (Mac, PC) et appui long Android : même menu, sans celui du navigateur
    const context = (e: Event) => {
      e.preventDefault()
      if (!fired) fire(e)
    }

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', clear)
    el.addEventListener('pointercancel', clear)
    el.addEventListener('pointerleave', clear)
    el.addEventListener('click', click, true)
    el.addEventListener('contextmenu', context)
    states.set(el, {
      handler: binding.value,
      cleanup: () => {
        clear()
        el.removeEventListener('pointerdown', down)
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerup', clear)
        el.removeEventListener('pointercancel', clear)
        el.removeEventListener('pointerleave', clear)
        el.removeEventListener('click', click, true)
        el.removeEventListener('contextmenu', context)
      },
    })
  },
  updated(el, binding) {
    const state = states.get(el)
    if (state) state.handler = binding.value
  },
  unmounted(el) {
    states.get(el)?.cleanup()
    states.delete(el)
  },
  getSSRProps: () => ({}),
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('long-press', longPress)
})
