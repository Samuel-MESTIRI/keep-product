<script setup lang="ts">
import type { ProjectIcon } from '#shared/utils/constants'
import type { ProjectDraft } from '~/components/ProjectEditor.vue'

useHead({ title: 'Mes projets · KeepProduct' })

const [{ data: projects, status }, { data: products }] = await Promise.all([useProjects(), useProducts()])

const editor = ref<ProjectDraft | null>(null)
const unsorted = computed(() => products.value.filter(p => !p.boardIds.length).length)

// Appui long sur un projet : le modifier ou le supprimer
const toast = useToast()
const { confirm } = useConfirm()
const menuProject = ref<(typeof projects.value)[number] | null>(null)
const menuOpen = ref(false)
const menuActions = computed(() => {
  const p = menuProject.value
  if (!p) return []
  return [
    { label: 'Modifier le projet', icon: 'edit', run: () => (editor.value = { id: p.id, name: p.name, icon: p.icon as ProjectIcon }) },
    { label: 'Supprimer le projet', icon: 'trash', danger: true, run: () => removeProject(p) },
  ]
})

async function removeProject(p: { id: number, name: string }) {
  const ok = await confirm({ title: `Supprimer « ${p.name} » ?`, message: 'Ses listes sont supprimées. Les produits sont conservés dans « Produits ».', confirmLabel: 'Supprimer le projet', danger: true })
  if (!ok) return
  try {
    await $fetch(`/api/projects/${p.id}`, { method: 'DELETE' })
    await refreshCollections()
    toast.show('Projet supprimé')
  }
  catch (e) {
    toast.error(errorMessage(e))
  }
}

const subtitle = (p: { boardCount: number, count: number, total: number }) =>
  [plural(p.boardCount, 'liste'), plural(p.count, 'produit'), p.total ? formatPrice(p.total) : null].filter(Boolean).join(' · ')
</script>

<template>
  <div>
    <header class="mb-5 flex items-center justify-between gap-3 pt-2">
      <div>
        <p class="text-ink-2">
          Chaque projet regroupe ses listes
        </p>
        <h1 class="text-[28px] leading-tight font-bold tracking-tight">
          Mes projets
        </h1>
      </div>
      <IconButton icon="plus" label="Nouveau projet" variant="solid" :size="26" @click="editor = { id: null, name: '', icon: 'maison' }" />
    </header>

    <div v-if="projects.length" class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
      <CoverCard
        v-for="p in projects"
        :key="p.id"
        :to="`/projects/${p.id}`"
        :title="p.name"
        :icon="projectIcon(p.icon)"
        :subtitle="subtitle(p)"
        :covers="p.covers"
        @longpress="menuProject = p; menuOpen = true"
      />
    </div>

    <EmptyState
      v-else-if="status !== 'pending'"
      icon="project-maison"
      title="Aucun projet"
      text="Crée un projet (ta maison, un appartement, une résidence secondaire…) puis ses listes par pièce."
    >
      <AppButton icon="plus" @click="editor = { id: null, name: '', icon: 'maison' }">
        Créer un projet
      </AppButton>
    </EmptyState>

    <p v-if="unsorted" class="mt-8 text-center text-[14px] text-ink-2">
      {{ plural(unsorted, 'produit') }} sans liste ·
      <NuxtLink to="/products" class="font-semibold text-primary">voir tous les produits</NuxtLink>
    </p>

    <ActionSheet v-model="menuOpen" :title="menuProject?.name" :actions="menuActions" />
    <ProjectEditor v-model="editor" @saved="(p, created) => created && navigateTo(`/projects/${p.id}`)" />
  </div>
</template>
