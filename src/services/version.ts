import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { ref } from 'vue'

export const nativeVersion = ref('')

export function loadVersion() {
  if (Capacitor.isNativePlatform())
    void App.getInfo().then(info => (nativeVersion.value = info.version)).catch(() => {})
}
