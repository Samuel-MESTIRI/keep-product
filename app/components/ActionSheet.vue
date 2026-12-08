<script setup lang="ts">
export interface SheetAction {
  label: string
  icon: string
  danger?: boolean
  run: () => void
}

// Menu d'actions en bas d'écran (appui long sur une carte, menu ⋮).
const open = defineModel<boolean>({ default: false })
defineProps<{ title?: string, subtitle?: string, actions: SheetAction[] }>()

function choose(action: SheetAction) {
  open.value = false
  action.run()
}
</script>

<template>
  <BottomSheet v-model="open" :title="title">
    <p v-if="subtitle" class="-mt-3 mb-3 truncate text-[14px] text-ink-2">
      {{ subtitle }}
    </p>
    <div class="flex flex-col gap-1">
      <AppButton
        v-for="a in actions"
        :key="a.label"
        variant="ghost"
        :icon="a.icon"
        class="justify-start!"
        :class="a.danger ? 'text-danger!' : 'text-ink!'"
        @click="choose(a)"
      >
        {{ a.label }}
      </AppButton>
    </div>
  </BottomSheet>
</template>
