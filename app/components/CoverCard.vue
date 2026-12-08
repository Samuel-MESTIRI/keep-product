<script setup lang="ts">
// Carte d'un projet ou d'une liste : mosaïque des derniers produits, nom, résumé.
defineProps<{
  to: string
  title: string
  /** Fichier d'icône (assets/icons), ex. boardIcon(…) ou projectIcon(…) */
  icon: string
  subtitle: string
  covers: string[]
}>()
const emit = defineEmits<{ longpress: [] }>()
</script>

<template>
  <NuxtLink v-long-press="() => emit('longpress')" :to="to" class="no-callout group block transition active:scale-[0.98]">
    <div class="grid aspect-square grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-md bg-line ring-1 ring-line">
      <div v-if="covers.length === 1" class="col-span-2 row-span-2 bg-photo">
        <img :src="covers[0]" alt="" class="size-full object-contain p-2" loading="lazy" decoding="async" referrerpolicy="no-referrer">
      </div>
      <template v-else-if="covers.length">
        <div v-for="i in 4" :key="i" class="min-h-0 bg-photo">
          <img v-if="covers[i - 1]" :src="covers[i - 1]" alt="" class="size-full object-contain p-1" loading="lazy" decoding="async" referrerpolicy="no-referrer">
        </div>
      </template>
      <div v-else class="col-span-2 row-span-2 flex items-center justify-center bg-surface-alt text-muted">
        <AppIcon :name="icon" :size="44" />
      </div>
    </div>
    <div class="mt-2 flex items-start gap-2 px-0.5">
      <AppIcon :name="icon" :size="20" class="mt-0.5 shrink-0 text-accent" />
      <div class="min-w-0">
        <h3 class="truncate font-semibold">
          {{ title }}
        </h3>
        <p class="tabular line-clamp-2 text-[13px] leading-snug text-ink-2">
          {{ subtitle }}
        </p>
      </div>
    </div>
  </NuxtLink>
</template>
