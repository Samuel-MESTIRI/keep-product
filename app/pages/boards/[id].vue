<script setup lang="ts">
import type { BoardIcon } from '#shared/utils/constants'
import type { BoardDraft } from '~/components/BoardEditor.vue'

const route = useRoute()
const id = Number(route.params.id)

const [{ data: boards }, { data: products, status }, { data: projects }] = await Promise.all([useBoards(), useProducts(), useProjects()])
const board = computed(() => boards.value.find(b => b.id === id))
if (!board.value) throw createError({ statusCode: 404, statusMessage: 'Liste introuvable' })
const project = computed(() => projects.value.find(p => p.id === board.value?.projectId))
const projectPath = computed(() => (project.value ? `/projects/${project.value.id}` : '/'))

useHead({ title: () => `${board.value?.name ?? 'Liste'} · KeepProduct` })

const items = computed(() => products.value.filter(p => p.boardIds.includes(id)))
const hidePurchased = ref(false)
const visible = computed(() => (hidePurchased.value ? items.value.filter(p => !p.purchased) : items.value))
const purchasedCount = computed(() => items.value.filter(p => p.purchased).length)

// La fiche d'un produit ouverte d'ici fait défiler les produits affichés de cette liste
provideBrowseContext(() => ({ ids: visible.value.map(p => p.id), label: board.value?.name ?? null }))

const editor = ref<BoardDraft | null>(null)

function edit() {
  if (board.value) editor.value = { id: board.value.id, name: board.value.name, icon: board.value.icon as BoardIcon, projectId: board.value.projectId }
}

// Rangement : appui long sur un produit, ou sélection de plusieurs produits
const organizer = ref<{ openMenu: Function, openDestination: Function, removeFromList: Function }>()
const selecting = ref(false)
const selected = ref<number[]>([])
const selectedItems = computed(() => items.value.filter(p => selected.value.includes(p.id)))

// Barre d'actions en bas : la barre d'onglets s'efface pendant la sélection
const hideNav = useState('hide-nav', () => false)
watch(selecting, value => (hideNav.value = value))
onBeforeUnmount(() => (hideNav.value = false))

function startSelecting() {
  selected.value = []
  selecting.value = true
}

function stopSelecting() {
  selecting.value = false
  selected.value = []
}

function toggle(productId: number) {
  selected.value = selected.value.includes(productId) ? selected.value.filter(i => i !== productId) : [...selected.value, productId]
}

function toggleAll() {
  selected.value = selected.value.length === visible.value.length ? [] : visible.value.map(p => p.id)
}
</script>

<template>
  <div v-if="board">
    <header class="mb-4 flex min-h-12 items-center gap-2 pt-1">
      <IconButton icon="back" :label="project ? `Retour à ${project.name}` : 'Retour'" class="-ml-3 text-primary!" @click="goBack(projectPath)" />
      <AppIcon :name="boardIcon(board.icon)" :size="26" class="shrink-0 text-accent" />
      <div class="min-w-0 flex-1">
        <NuxtLink v-if="project" :to="projectPath" class="flex items-center gap-1 text-[13px] font-medium text-ink-2">
          <AppIcon :name="projectIcon(project.icon)" :size="14" />
          <span class="truncate">{{ project.name }}</span>
        </NuxtLink>
        <h1 class="truncate text-[26px] leading-tight font-bold tracking-tight">
          {{ board.name }}
        </h1>
      </div>
      <IconButton icon="edit" label="Modifier la liste" variant="soft" :size="22" @click="edit" />
    </header>

    <!-- Budget -->
    <section v-if="items.length" class="card tabular mb-4 grid grid-cols-3 divide-x divide-line py-3 text-center">
      <div>
        <p class="text-[20px] font-bold">
          {{ items.length }}
        </p>
        <p class="text-[12px] text-muted">
          {{ items.length > 1 ? 'produits' : 'produit' }}
        </p>
      </div>
      <div>
        <p class="text-[20px] font-bold">
          {{ formatPrice(board.total) ?? '—' }}
        </p>
        <p class="text-[12px] text-muted">
          budget total
        </p>
      </div>
      <div>
        <p class="text-[20px] font-bold text-accent">
          {{ formatPrice(board.remaining) ?? '—' }}
        </p>
        <p class="text-[12px] text-muted">
          reste à acheter
        </p>
      </div>
    </section>

    <!-- Sélection en cours -->
    <div v-if="selecting" class="mb-4 flex min-h-11 items-center gap-2">
      <p class="flex-1 font-semibold">
        {{ selected.length ? `${selected.length} sélectionné${selected.length > 1 ? 's' : ''}` : 'Touche les produits à ranger' }}
      </p>
      <button type="button" class="min-h-11 px-2 font-semibold text-primary" @click="toggleAll">
        {{ selected.length === visible.length ? 'Aucun' : 'Tout' }}
      </button>
      <button type="button" class="min-h-11 px-2 font-semibold text-ink-2" @click="stopSelecting">
        Annuler
      </button>
    </div>

    <div v-else class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
      <AppButton variant="secondary" icon="plus" :to="`/add?board=${id}`" class="min-h-11! w-auto! shrink-0 px-4! text-[15px]!">
        Ajouter
      </AppButton>
      <BoardChip v-if="items.length" label="Sélectionner" icon="check-circle" class="min-h-11!" @click="startSelecting" />
      <BoardChip
        v-if="purchasedCount"
        :label="hidePurchased ? `${purchasedCount} acheté${purchasedCount > 1 ? 's' : ''} masqué${purchasedCount > 1 ? 's' : ''}` : 'Masquer les achetés'"
        icon="bag"
        :active="hidePurchased"
        class="min-h-11!"
        @click="hidePurchased = !hidePurchased"
      />
    </div>

    <ProductGrid
      v-if="visible.length"
      :products="visible"
      :selectable="selecting"
      :selected="selected"
      @toggle="toggle"
      @longpress="p => organizer?.openMenu(p, id)"
    />

    <EmptyState
      v-else-if="status !== 'pending' && !items.length"
      :icon="boardIcon(board.icon)"
      title="Liste vide"
      text="Ajoute un produit depuis un lien, ou range ici un produit existant depuis sa fiche."
    />

    <p v-if="visible.length && !selecting" class="mt-6 text-center text-[13px] text-muted">
      Appui long sur un produit pour le ranger ailleurs
    </p>

    <!-- Actions sur la sélection -->
    <Teleport to="body">
      <Transition enter-from-class="translate-y-full" leave-to-class="translate-y-full" enter-active-class="transition-transform duration-200" leave-active-class="transition-transform duration-150">
        <div
          v-if="selecting"
          class="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-3 backdrop-blur-xl"
          style="padding-bottom: max(env(safe-area-inset-bottom), 12px)"
        >
          <div class="mx-auto grid max-w-2xl grid-cols-3 gap-2">
            <button
              v-for="a in [
                { label: 'Déplacer', icon: 'boards', run: () => organizer?.openDestination(selectedItems, 'move', id) },
                { label: 'Ajouter à', icon: 'plus', run: () => organizer?.openDestination(selectedItems, 'add', id) },
                { label: 'Retirer', icon: 'close', run: () => organizer?.removeFromList(selectedItems, id) },
              ]"
              :key="a.label"
              type="button"
              class="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md text-[13px] font-semibold text-primary transition active:bg-surface-alt disabled:opacity-40"
              :disabled="!selected.length"
              @click="a.run"
            >
              <AppIcon :name="a.icon" :size="22" />
              {{ a.label }}
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>

    <ProductOrganizer ref="organizer" @done="stopSelecting" />

    <BoardEditor v-model="editor" @deleted="(_id, projectId) => navigateTo(`/projects/${projectId}`, { replace: true })" />
  </div>
</template>
