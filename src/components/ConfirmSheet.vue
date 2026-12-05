<script setup lang="ts">
import type { ConfirmOptions } from '~/composables/useConfirm'
import { nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { answerConfirm, cancelConfirm, pendingConfirm } from '~/composables/useConfirm'
import { haptic } from '~/services/haptics'
import { coverTabbar } from '~/services/navigation'

// One sheet for every "are you sure?": a thumb-zone sheet the user can swipe away,
// with the safe choice as the big button and the destructive verb spelled out above it.
const sheet = ref<any>(null)
const route = useRoute()
// What the sheet shows: kept after the question is answered so the text and buttons
// stay on screen through the exit animation (answering again is a no-op).
const shown = shallowRef<ConfirmOptions | null>(null)

watch(pendingConfirm, async (p) => {
  if (p) {
    shown.value = p
    // before present(): the native bar must be gone as the sheet starts to rise
    coverTabbar('confirm', true)
  }
  await nextTick()
  // answered or cancelled from outside (Back, navigation): close the sheet too
  if (p)
    sheet.value?.present?.()
  else
    sheet.value?.dismiss?.()
})

// The question belongs to the page that asked it: leaving that page (native navbar
// Back, Android Back, a notification or deep link) cancels it, so it can never act
// on a page the user has already left.
watch(() => route.fullPath, () => cancelConfirm())

function answer(ok: boolean) {
  if (answerConfirm(ok))
    haptic.tap()
}

function onPresentedChange(e: Event) {
  // Only a finished dismissal counts. If a newer question already re-presented the
  // sheet, this late event belongs to the previous one and must not cancel it.
  if ((e as CustomEvent<{ presented: boolean }>).detail?.presented || sheet.value?.presented)
    return
  coverTabbar('confirm', false)
  // swipe-down, backdrop tap or Escape: same as Cancel
  cancelConfirm()
}
</script>

<template>
  <cap-sheet ref="sheet" content-placement="bottom" swipe-dismissal="true" @cap-sheet-presented-change="onPresentedChange">
    <cap-sheet-portal>
      <cap-sheet-view>
        <cap-sheet-backdrop />
        <cap-sheet-content class="confirm-sheet" role="alertdialog">
          <cap-sheet-handle />
          <template v-if="shown">
            <cap-sheet-title class="t-display text-2xl block mt-3 title">
              {{ shown.title }}
            </cap-sheet-title>
            <cap-sheet-description v-if="shown.message" class="t-body text-graphite block mt-2">
              {{ shown.message }}
            </cap-sheet-description>
            <button class="btn w-full mt-6" @click="answer(true)">
              {{ shown.confirm }}
            </button>
            <button class="btn btn-ink w-full mt-3" @click="answer(false)">
              {{ shown.cancel ?? $t('common.cancel') }}
            </button>
          </template>
        </cap-sheet-content>
      </cap-sheet-view>
    </cap-sheet-portal>
  </cap-sheet>
</template>

<style scoped>
.title {
  /* a question breaks between words, not mid-word (t-display hyphenates long titles) */
  hyphens: manual;
}

.confirm-sheet {
  background: var(--color-sheet);
  padding: 10px calc(var(--safe-right) + 20px) calc(var(--safe-bottom) + 24px) calc(var(--safe-left) + 20px);
  border-top: 2.5px solid var(--color-ink);
  /* the sheet view stops at the home indicator: reach the bottom edge, the padding keeps buttons clear of it */
  margin-bottom: calc(-1 * var(--safe-bottom));
}
</style>
