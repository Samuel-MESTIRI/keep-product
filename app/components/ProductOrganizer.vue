<script setup lang="ts">
import type { SheetAction } from './ActionSheet.vue'

/**
 * Rangement des produits : menu d'actions (appui long, menu ⋮) et choix de la
 * destination. Utilisé par la page d'une liste (avec `fromBoardId` : « déplacer »
 * retire de cette liste), l'onglet Produits et la fiche produit (sans liste
 * d'origine : « déplacer » retire de toutes les listes).
 */
interface Item { id: number, name: string, boardIds: number[] }
type Mode = 'move' | 'add'

const emit = defineEmits<{ done: [] }>()

const toast = useToast()
const { confirm } = useConfirm()
const { data: boards } = useBoards()
const { data: projects } = useProjects()

const menuOpen = ref(false)
const destOpen = ref(false)
const items = ref<Item[]>([])
const from = ref<number | null>(null)
const mode = ref<Mode>('move')

const fromBoard = computed(() => boards.value.find(b => b.id === from.value))
const label = (boardId: number) => {
  const b = boards.value.find(x => x.id === boardId)
  const p = projects.value.find(x => x.id === b?.projectId)
  return b ? (projects.value.length > 1 && p ? `${p.name} › ${b.name}` : b.name) : 'la liste'
}
const what = computed(() => (items.value.length > 1 ? `${items.value.length} produits` : items.value[0]?.name ?? ''))

// Listes déjà occupées par TOUS les produits choisis : inutile de les proposer
const current = computed(() => {
  const [first, ...rest] = items.value
  if (!first) return []
  return first.boardIds.filter(id => rest.every(i => i.boardIds.includes(id)))
})

const actions = computed<SheetAction[]>(() => {
  const item = items.value[0]
  if (!item) return []
  const list: SheetAction[] = [
    { label: from.value ? 'Déplacer vers…' : (item.boardIds.length ? 'Ranger ailleurs…' : 'Ranger dans…'), icon: 'boards', run: () => pickDestination('move') },
  ]
  if (item.boardIds.length) list.push({ label: from.value ? 'Ajouter aussi à…' : 'Ajouter à une autre liste…', icon: 'plus', run: () => pickDestination('add') })
  if (from.value) list.push({ label: `Retirer de « ${fromBoard.value?.name ?? 'cette liste'} »`, icon: 'close', run: () => removeFromList() })
  list.push(
    { label: 'Modifier la fiche', icon: 'edit', run: () => navigateTo(`/products/${item.id}/edit`) },
    { label: 'Supprimer le produit', icon: 'trash', danger: true, run: () => deleteProduct(item) },
  )
  return list
})

/** Menu d'actions d'un produit. */
function openMenu(item: Item, fromBoardId: number | null = null) {
  items.value = [item]
  from.value = fromBoardId
  menuOpen.value = true
}

/** Choix direct de la destination (sélection multiple, menu ⋮). */
function openDestination(list: Item[], m: Mode, fromBoardId: number | null = null) {
  items.value = list
  from.value = fromBoardId
  pickDestination(m)
}

function pickDestination(m: Mode) {
  mode.value = m
  destOpen.value = true
}

async function send(body: { mode: 'move' | 'add' | 'remove', toBoardId?: number | null, fromBoardId?: number | null }) {
  const ids = items.value.map(i => i.id)
  await $fetch('/api/products/move', { method: 'POST', body: { productIds: ids, ...body } })
  await Promise.all([refreshCollections(), ...ids.map(id => refreshNuxtData(`product-${id}`))])
  emit('done')
}

async function onPick(boardId: number) {
  try {
    await send({ mode: mode.value, toBoardId: boardId, fromBoardId: mode.value === 'move' ? from.value : null })
    toast.show(`${what.value} ${mode.value === 'move' ? 'rangé' : 'ajouté'}${items.value.length > 1 ? 's' : ''} dans ${label(boardId)}`)
  }
  catch (e) {
    toast.error(errorMessage(e))
  }
}

async function removeFromList(list?: Item[], fromBoardId?: number) {
  if (list) items.value = list
  if (fromBoardId) from.value = fromBoardId
  if (!from.value) return
  try {
    await send({ mode: 'remove', fromBoardId: from.value })
    toast.show(`${what.value} retiré${items.value.length > 1 ? 's' : ''} de ${label(from.value)}`)
  }
  catch (e) {
    toast.error(errorMessage(e))
  }
}

async function deleteProduct(item: Item) {
  const ok = await confirm({ title: 'Supprimer ce produit ?', message: 'Il sera retiré de toutes tes listes.', confirmLabel: 'Supprimer', danger: true })
  if (!ok) return
  await $fetch(`/api/products/${item.id}`, { method: 'DELETE' })
  await refreshCollections()
  toast.show('Produit supprimé')
  emit('done')
}

defineExpose({ openMenu, openDestination, removeFromList })
</script>

<template>
  <ActionSheet v-model="menuOpen" :title="items[0]?.name" :actions="actions" />
  <DestinationSheet
    v-model="destOpen"
    :title="(mode === 'move' ? 'Ranger' : 'Ajouter') + (items.length > 1 ? ` ${items.length} produits` : '') + (mode === 'move' ? ' dans…' : ' à…')"
    :current="current"
    @pick="onPick"
  />
</template>
