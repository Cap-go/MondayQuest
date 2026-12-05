<script setup lang="ts">
import type { Challenge } from '~/data/challenges'
import { Capacitor } from '@capacitor/core'
import { FileSharer } from '@capgo/capacitor-file-sharer'
import { toast } from '@capgo/capacitor-pretty-toast'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import QuestIcon from '~/components/QuestIcon.vue'
import { useL } from '~/composables/useL'
import { ct } from '~/i18n/content'
import { haptic } from '~/services/haptics'
import { coverTabbar } from '~/services/navigation'
import { sfx } from '~/services/sound'
import { useQuest } from '~/stores/quest'

// Jokers keep people going when a challenge isn't for them: skip it (it still unlocks
// the next level), and earn more by sharing the app or redoing a finished challenge.
const props = defineProps<{ challenge?: Challenge }>()
const emit = defineEmits<{ used: [] }>()
const quest = useQuest()
const L = useL()
const sheet = ref<any>(null)
const sharing = ref(false)

// Leaving the page (navbar or Android Back) closes the sheet, and its exit then gives the
// tab bar back. If the page itself is torn down, no dismissal event comes: release it here.
const route = useRoute()
watch(() => route.fullPath, () => {
  if (sheet.value?.presented)
    sheet.value.dismiss?.()
})
onBeforeUnmount(() => coverTabbar('joker', false))

function onPresentedChange(e: Event) {
  // restore only once the dismissal has finished (presenting covers it up front)
  if (!(e as CustomEvent<{ presented: boolean }>).detail?.presented && !sheet.value?.presented)
    coverTabbar('joker', false)
}

const nextMonth = computed(() => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toLocaleDateString(L.tag(), { month: 'long' })
})
const canUse = computed(() => !!props.challenge && quest.canUseJoker(props.challenge))
const title = computed(() => (props.challenge ? ct(props.challenge).title : '') ?? '')

function present() {
  haptic.tap()
  coverTabbar('joker', true)
  sheet.value?.present?.()
}

function use() {
  if (!props.challenge || !quest.useJoker(props.challenge))
    return
  sfx.play('stamp')
  haptic.success()
  sheet.value?.dismiss?.()
  toast.success(L('Joker played'), { message: L(`"${title.value}" is skipped.`) })
  emit('used')
}

/** Booklet-style invitation card, shared with the link. */
function card(): string {
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1350
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f6f4ef'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#141414'
  ctx.font = '800 150px Archivo'
  ctx.fillText('MONDAY', 90, 520)
  ctx.fillText('QUEST', 90, 670)
  ctx.font = '400 54px "Didact Gothic"'
  ctx.fillText(L('52 challenges, one a week.'), 96, 790)
  ctx.fillText(L('Start with me on Monday?'), 96, 870)
  ctx.lineWidth = 12
  for (let i = 0; i < 7; i++) {
    ctx.strokeRect(96 + i * 128, 980, 92, 92)
    if (i < 3) {
      ctx.beginPath()
      ctx.moveTo(110 + i * 128, 1030)
      ctx.lineTo(132 + i * 128, 1056)
      ctx.lineTo(186 + i * 128, 984)
      ctx.stroke()
    }
  }
  ctx.font = '800 44px Archivo'
  ctx.fillText('MONDAYQUEST.COM', 96, 1230)
  return c.toDataURL('image/png').split(',')[1]!
}

async function share() {
  if (sharing.value)
    return
  sharing.value = true
  haptic.press()
  const text = L('Do Monday Quest with me: 52 challenges, one every Monday. https://mondayquest.com')
  let shared = false
  try {
    if (Capacitor.isNativePlatform()) {
      await FileSharer.share({ filename: 'monday-quest.png', base64Data: card(), contentType: 'image/png', title: 'Monday Quest', text })
      shared = true
    }
    else if (navigator.share) {
      await navigator.share({ title: 'Monday Quest', text })
      shared = true
    }
    else {
      await navigator.clipboard.writeText(text)
      toast.info(L('Link copied'))
      shared = true
    }
  }
  catch {}
  sharing.value = false
  if (shared && quest.earnShareJoker()) {
    sfx.play('chime')
    haptic.success()
    toast.success(L('Joker earned!'), { message: L('Thanks for spreading Monday Quest.') })
  }
}

defineExpose({ present })
</script>

<template>
  <cap-sheet ref="sheet" detents="34em" content-placement="bottom" swipe-dismissal="true" @cap-sheet-presented-change="onPresentedChange">
    <cap-sheet-portal>
      <cap-sheet-view>
        <cap-sheet-backdrop />
        <cap-sheet-content class="joker-sheet">
          <cap-sheet-handle />
          <div class="flex items-end justify-between mt-2">
            <h3 class="t-display text-2xl">
              Jokers
            </h3>
            <div class="flex gap-1">
              <QuestIcon v-for="i in Math.max(quest.jokerBalance, 0)" :key="i" name="joker" :size="30" :stroke="3" />
              <span v-if="!quest.jokerBalance" class="t-label text-pencil">{{ L('none yet') }}</span>
            </div>
          </div>
          <p class="t-body text-sm text-graphite mt-1">
            {{ L('A joker skips a challenge that isn\'t for you. It still counts to unlock the next level.') }}
          </p>

          <button v-if="canUse" class="choice inverted" @click="use">
            <span class="t-display text-lg">{{ L('Skip with a joker') }}</span>
            <span class="t-body text-sm">« {{ title }} » · {{ L(`${quest.jokerBalance - 1} left after`) }}</span>
          </button>
          <p v-else-if="challenge && !quest.jokerBalance" class="t-body text-sm mt-3">
            {{ L('No joker yet. You earn one by sharing Monday Quest with someone:') }}
          </p>

          <button class="choice" :disabled="sharing" @click="share">
            <span class="t-display text-lg">{{ L('Share with a friend') }}{{ quest.canEarnShareJoker ? ' · +1' : '' }}</span>
            <span class="t-body text-sm text-graphite">
              {{ quest.canEarnShareJoker ? L('One joker per month, the first time you share Monday Quest with someone.') : L(`This month's joker is earned. Next one in ${nextMonth}.`) }}
            </span>
          </button>
        </cap-sheet-content>
      </cap-sheet-view>
    </cap-sheet-portal>
  </cap-sheet>
</template>

<style scoped>
.joker-sheet {
  background: var(--color-sheet);
  padding: 10px calc(var(--safe-right) + 20px) calc(var(--safe-bottom) + 24px) calc(var(--safe-left) + 20px);
  border-top: 2.5px solid var(--color-ink);
}

.choice {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  text-align: left;
  margin-top: 12px;
  padding: 14px 16px;
  border: 2.5px solid var(--color-ink);
  transition: transform 160ms var(--ease-spring);
}

.choice:active:not(.static) {
  transform: scale(0.98);
}

.choice.static {
  border-style: dashed;
}

.choice.inverted {
  background: var(--color-ink);
  color: var(--color-paper);
}

.choice:disabled {
  opacity: 0.5;
}
</style>
