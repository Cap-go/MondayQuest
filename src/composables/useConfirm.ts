import { shallowRef } from 'vue'

export interface ConfirmOptions {
  title: string
  message?: string
  /** Verb for the action itself ("Erase everything"), never "OK". */
  confirm: string
  cancel?: string
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void
}

/** The question the app-wide ConfirmSheet is showing, if any. */
export const pendingConfirm = shallowRef<Pending | null>(null)

/** Asks in a bottom sheet instead of window.confirm(): resolves false on cancel, swipe-down or backdrop tap. */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  pendingConfirm.value?.resolve(false)
  return new Promise((resolve) => {
    pendingConfirm.value = { ...options, resolve }
  })
}
