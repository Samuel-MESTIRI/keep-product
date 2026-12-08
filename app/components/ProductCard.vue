<script setup lang="ts">
import { NuxtLink } from '#components'

export interface ProductCardItem {
  id: number
  name: string
  image: string | null
  remoteImage: string | null
  imageRatio: number | null
  merchant: string | null
  url: string | null
  price: number | null
  originalPrice: number | null
  currency: string
  availability: string
  purchased: boolean
  quantity: number
  boardIds: number[]
}

// `selectable` : mode sélection (un toucher coche la carte au lieu d'ouvrir la fiche)
const props = defineProps<{ product: ProductCardItem, selectable?: boolean, selected?: boolean }>()
const emit = defineEmits<{ longpress: [], toggle: [] }>()
const discount = computed(() => discountPercent(props.product.price, props.product.originalPrice))
// Photo sans proportions connues (photo du site marchand) : carré
const ratio = computed(() => props.product.imageRatio ?? 1)
const src = computed(() => productImage(props.product, 'thumb'))
</script>

<template>
  <component
    :is="selectable ? 'button' : NuxtLink"
    v-long-press="selectable ? undefined : () => emit('longpress')"
    :to="selectable ? undefined : `/products/${product.id}`"
    :type="selectable ? 'button' : undefined"
    :aria-pressed="selectable ? selected : undefined"
    class="no-callout group relative block w-full overflow-hidden rounded-md bg-surface text-left shadow-(--shadow-card) transition active:scale-[0.98]"
    :class="[
      selected ? 'ring-3 ring-primary' : 'ring-1 ring-line',
      { 'opacity-60': product.purchased && !selectable },
    ]"
    @click="selectable && emit('toggle')"
  >
    <span
      v-if="selectable"
      class="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full border-2 shadow-(--shadow-card)"
      :class="selected ? 'border-primary bg-primary text-on-primary' : 'border-white bg-black/25 text-transparent'"
      aria-hidden="true"
    >
      <AppIcon name="check" :size="18" />
    </span>
    <div class="relative bg-photo" :style="{ aspectRatio: product.image ? String(Math.max(0.55, Math.min(1.6, ratio))) : '1' }">
      <img
        v-if="src"
        :src="src"
        alt=""
        class="size-full object-contain"
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
      >
      <div v-else class="flex size-full items-center justify-center bg-placeholder text-line-strong">
        <AppIcon name="bag" :size="48" />
      </div>

      <span v-if="discount" class="absolute top-2 left-2 rounded-full bg-sale px-2 py-0.5 text-[12px] font-bold text-white">
        −{{ discount }} %
      </span>
      <span
        v-if="product.purchased && !selectable"
        class="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[12px] font-semibold text-white dark:text-black"
      >
        <AppIcon name="check" :size="14" /> Acheté
      </span>
      <span
        v-else-if="product.availability === 'out_of_stock'"
        class="absolute right-2 bottom-2 rounded-full bg-scrim px-2 py-0.5 text-[12px] font-medium text-white backdrop-blur-sm"
      >
        Rupture
      </span>
    </div>

    <div class="px-3 pt-2 pb-3">
      <p v-if="product.merchant" class="truncate text-[12px] font-medium tracking-wide text-muted uppercase">
        {{ product.merchant }}
      </p>
      <h3 class="line-clamp-2 text-[14px] leading-snug font-medium text-ink">
        {{ product.name }}
      </h3>
      <div class="mt-1 flex items-baseline justify-between gap-2">
        <PriceTag :price="product.price" :original-price="product.originalPrice" :currency="product.currency" />
        <span v-if="product.quantity > 1" class="shrink-0 text-[12px] text-muted">×{{ product.quantity }}</span>
      </div>
    </div>
  </component>
</template>
