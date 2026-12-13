<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import LandingView from './components/LandingView.vue'
import { loadPreferences, savePreferences } from './services/storage'
import type { UserPreferences } from './types/clock'

const prefs = ref<UserPreferences>(loadPreferences())
const showLanding = ref<boolean>(!prefs.value.hasVisitedDashboard)

const applyThemeToDocument = (mode: UserPreferences['theme']) => {
  const root = document.documentElement
  if (mode === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

watch(
  () => prefs.value.theme,
  (mode) => {
    applyThemeToDocument(mode)
    savePreferences(prefs.value)
  },
  { immediate: true },
)

watch(
  prefs,
  (nextPrefs) => {
    savePreferences(nextPrefs)
  },
  { deep: true },
)

onMounted(() => {
  applyThemeToDocument(prefs.value.theme)
})

const toggleTheme = () => {
  prefs.value.theme = prefs.value.theme === 'dark' ? 'light' : 'dark'
}

const openDashboard = () => {
  prefs.value.hasVisitedDashboard = true
  showLanding.value = false
}

const returnToLanding = () => {
  showLanding.value = true
}
</script>

<template>
  <LandingView
    v-if="showLanding"
    :theme="prefs.theme"
    :primary-zone="prefs.primaryZone"
    @open-dashboard="openDashboard"
    @toggle-theme="toggleTheme"
  />

  <div
    v-else
    class="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] px-4 py-10 sm:px-6"
  >
    <div class="mx-auto max-w-4xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
      <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <div>
          <p class="font-mono text-xs uppercase tracking-wider text-emerald-400">taim workspace</p>
          <h2 class="text-xl font-semibold">Dashboard Ready for Milestone 4</h2>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--border-strong)] cursor-pointer"
            @click="toggleTheme"
          >
            Theme: {{ prefs.theme }}
          </button>
          <button
            type="button"
            class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--border-strong)] cursor-pointer"
            @click="returnToLanding"
          >
            Landing View
          </button>
        </div>
      </div>
      <p class="text-sm text-[var(--text-secondary)]">
        Primary timezone detected: <span class="font-mono text-[var(--text-primary)]">{{ prefs.primaryZone }}</span>.
        Next milestone adds live primary &amp; saved clocks, custom labels, location search, and persistent storage controls.
      </p>
    </div>
  </div>
</template>