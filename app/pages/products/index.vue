<script setup lang="ts">
useHead({ title: 'Mes produits · KeepProduct' })

const { user } = useUserSession()
const [{ data: products, status }, { data: boards }, { data: projects }] = await Promise.all([useProducts(), useBoards(), useProjects()])

const search = ref('')
const activeProject = ref<number | null>(null)
const activeBoard = ref<number | null>(null)
const onlySales = ref(false)

const salesCount = computed(() => products.value.filter(p => discountPercent(p.price, p.originalPrice)).length)

// Listes proposées en filtre : celles du projet choisi, sinon toutes
const visibleBoards = computed(() => (activeProject.value ? boards.value.filter(b => b.projectId === activeProject.value) : boards.value))
const projectBoardIds = computed(() => new Set(visibleBoards.value.map(b => b.id)))

function toggleProject(id: number) {
  activeProject.value = activeProject.value === id ? null : id
  activeBoard.value = null
}

const filtered = computed(() => {
  let list = products.value
  if (activeProject.value) list = list.filter(p => p.boardIds.some(id => projectBoardIds.value.has(id)))
  if (activeBoard.value) list = list.filter(p => p.boardIds.includes(activeBoard.value!))
  if (onlySales.value) list = list.filter(p => discountPercent(p.price, p.originalPrice))
  return searchProducts(list, search.value)
})

const total = computed(() => filtered.value.reduce((s, p) => s + (p.price ?? 0) * p.quantity, 0))

// La fiche d'un produit ouverte d'ici fait défiler les produits affichés (filtres compris)
provideBrowseContext(() => ({
  ids: filtered.value.map(p => p.id),
  label: (activeBoard.value && boards.value.find(b => b.id === activeBoard.value)?.name)
    || (activeProject.value && projects.value.find(p => p.id === activeProject.value)?.name)
    || 'Produits',
}))

function toggleBoard(id: number) {
  activeBoard.value = activeBoard.value === id ? null : id
}

// Appui long sur un produit : le ranger dans une liste, le modifier, le supprimer
const organizer = ref<{ openMenu: Function }>()

function resetFilters() {
  search.value = ''
  activeProject.value = null
  activeBoard.value = null
  onlySales.value = false
}
</script>

<template>
  <div>
    <header class="mb-5 flex items-center justify-between gap-3 pt-2">
      <div class="min-w-0">
        <p class="text-ink-2">
          Bonjour{{ user?.name ? ` ${user.name}` : '' }}
        </p>
        <h1 class="text-[28px] leading-tight font-bold tracking-tight">
          Mes produits
        </h1>
      </div>
      <IconButton icon="plus" label="Ajouter un produit" variant="solid" to="/add" :size="26" />
    </header>

    <template v-if="products.length">
      <label class="relative mb-3 block">
        <span class="sr-only">Rechercher un produit</span>
        <AppIcon name="search" :size="22" class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input v-model="search" type="search" class="field rounded-full! pl-12" placeholder="Rechercher : canapé, IKEA, chêne…" enterkeyhint="search">
      </label>

      <div v-if="projects.length > 1" class="no-scrollbar -mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-1">
        <BoardChip
          v-for="p in projects"
          :key="p.id"
          :label="p.name"
          :icon="projectIcon(p.icon)"
          :count="p.count"
          :active="activeProject === p.id"
          @click="toggleProject(p.id)"
        />
      </div>

      <div class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <BoardChip v-if="salesCount" label="Promos" icon="sell" :count="salesCount" :active="onlySales" @click="onlySales = !onlySales" />
        <BoardChip
          v-for="b in visibleBoards"
          :key="b.id"
          :label="b.name"
          :board="b.icon"
          :count="b.count"
          :active="activeBoard === b.id"
          @click="toggleBoard(b.id)"
        />
      </div>

      <p v-if="filtered.length" class="tabular mb-3 text-[14px] text-ink-2">
        {{ plural(filtered.length, 'produit') }}<template v-if="total"> · {{ formatPrice(total) }}</template>
      </p>
    </template>

    <ProductGrid v-if="filtered.length" :products="filtered" @longpress="p => organizer?.openMenu(p)" />

    <EmptyState
      v-else-if="products.length"
      icon="search"
      title="Rien ne correspond"
      text="Essaie un autre mot ou retire un filtre."
    >
      <AppButton variant="secondary" @click="resetFilters">
        Tout afficher
      </AppButton>
    </EmptyState>

    <EmptyState
      v-else-if="status !== 'pending'"
      icon="bag"
      title="Aucun produit pour l'instant"
      text="Colle le lien d'un meuble, d'une lampe ou d'un pot de peinture : la fiche se remplit toute seule."
    >
      <AppButton to="/add" icon="link">
        Ajouter depuis un lien
      </AppButton>
    </EmptyState>
    <ProductOrganizer ref="organizer" />
  </div>
</template>
