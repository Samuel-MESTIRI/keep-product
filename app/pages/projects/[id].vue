<script setup lang="ts">
import type { ProjectIcon } from '#shared/utils/constants'
import type { BoardDraft } from '~/components/BoardEditor.vue'
import type { ProjectDraft } from '~/components/ProjectEditor.vue'

const route = useRoute()
const id = Number(route.params.id)

const [{ data: projects }, { data: boards, status }] = await Promise.all([useProjects(), useBoards()])
const project = computed(() => projects.value.find(p => p.id === id))
if (!project.value) throw createError({ statusCode: 404, statusMessage: 'Projet introuvable' })

useHead({ title: () => `${project.value?.name ?? 'Projet'} · KeepProduct` })

const lists = computed(() => boards.value.filter(b => b.projectId === id))

const boardEditor = ref<BoardDraft | null>(null)
const projectEditor = ref<ProjectDraft | null>(null)

function newList() {
  boardEditor.value = { id: null, name: '', icon: 'autre', projectId: id }
}

function editProject() {
  if (project.value) projectEditor.value = { id, name: project.value.name, icon: project.value.icon as ProjectIcon }
}

const subtitle = (b: { count: number, total: number }) =>
  plural(b.count, 'produit') + (b.total ? ` · ${formatPrice(b.total)}` : '')
</script>

<template>
  <div v-if="project">
    <header class="mb-4 flex min-h-12 items-center gap-2 pt-1">
      <IconButton icon="back" label="Retour aux projets" class="-ml-3 text-primary!" @click="goBack('/')" />
      <AppIcon :name="projectIcon(project.icon)" :size="26" class="shrink-0 text-accent" />
      <h1 class="min-w-0 flex-1 truncate text-[26px] leading-tight font-bold tracking-tight">
        {{ project.name }}
      </h1>
      <IconButton icon="edit" label="Modifier le projet" variant="soft" :size="22" @click="editProject" />
    </header>

    <!-- Budget du projet (un produit présent dans deux listes compte une fois) -->
    <section v-if="project.count" class="card tabular mb-4 grid grid-cols-3 divide-x divide-line py-3 text-center">
      <div>
        <p class="text-[20px] font-bold">
          {{ project.count }}
        </p>
        <p class="text-[12px] text-muted">
          {{ project.count > 1 ? 'produits' : 'produit' }}
        </p>
      </div>
      <div>
        <p class="text-[20px] font-bold">
          {{ formatPrice(project.total) ?? '—' }}
        </p>
        <p class="text-[12px] text-muted">
          budget total
        </p>
      </div>
      <div>
        <p class="text-[20px] font-bold text-accent">
          {{ formatPrice(project.remaining) ?? '—' }}
        </p>
        <p class="text-[12px] text-muted">
          reste à acheter
        </p>
      </div>
    </section>

    <div class="mb-4 flex items-center justify-between">
      <h2 class="section-label">
        {{ plural(lists.length, 'liste') }}
      </h2>
      <button type="button" class="flex min-h-11 items-center gap-1 px-2 font-semibold text-primary" @click="newList">
        <AppIcon name="plus" :size="20" /> Nouvelle liste
      </button>
    </div>

    <div v-if="lists.length" class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
      <CoverCard
        v-for="b in lists"
        :key="b.id"
        :to="`/boards/${b.id}`"
        :title="b.name"
        :icon="boardIcon(b.icon)"
        :subtitle="subtitle(b)"
        :covers="b.covers"
      />
    </div>

    <EmptyState
      v-else-if="status !== 'pending'"
      icon="boards"
      title="Aucune liste"
      text="Crée une liste par pièce (Salon, Cuisine…) ou par thème pour ranger tes produits."
    >
      <AppButton icon="plus" @click="newList">
        Créer une liste
      </AppButton>
    </EmptyState>

    <BoardEditor v-model="boardEditor" @saved="b => navigateTo(`/boards/${b.id}`)" />
    <ProjectEditor v-model="projectEditor" @deleted="navigateTo('/', { replace: true })" />
  </div>
</template>
