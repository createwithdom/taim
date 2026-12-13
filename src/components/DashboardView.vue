<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Clock, Compass, Moon, Plus, RotateCcw, Sun } from '@lucide/vue'
import { buildClockSnapshot } from '../services/timeEngine'
import type { SavedLocation, UserPreferences } from '../types/clock'
import ClockCard from './ClockCard.vue'
import FooterQuickLinks from './FooterQuickLinks.vue'
import LocationModal from './LocationModal.vue'
import MeetingConverter from './MeetingConverter.vue'
import PrimaryClock from './PrimaryClock.vue'

const props = defineProps<{
  preferences: UserPreferences
}>()

const emit = defineEmits<{
  (e: 'toggle-theme'): void
  (e: 'toggle-24h'): void
  (e: 'toggle-seconds'): void
  (e: 'open-landing'): void
  (e: 'update-primary', payload: { zone: string; label?: string }): void
  (e: 'set-primary', location: SavedLocation): void
  (
    e: 'upsert-location',
    payload: {
      id?: string
      city: string
      country: string
      ianaZone: string
      customLabel?: string
    },
  ): void
  (e: 'remove-location', id: string): void
  (e: 'restore-defaults'): void
  (e: 'add-quick-link', payload: { label: string; url: string }): void
  (e: 'remove-quick-link', id: string): void
}>()

const nowMillis = ref<number>(Date.now())
let timerId: number | undefined

const syncTick = () => {
  nowMillis.value = Date.now()
}

const scheduleNextTick = () => {
  const intervalMs = props.preferences.showSeconds
    ? 1000 - (Date.now() % 1000)
    : 60_000 - (Date.now() % 60_000)
  timerId = window.setTimeout(() => {
    syncTick()
    scheduleNextTick()
  }, Math.max(50, intervalMs))
}

const onVisibilityChange = () => {
  if (!document.hidden) {
    syncTick()
  }
}

onMounted(() => {
  syncTick()
  scheduleNextTick()
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  if (timerId !== undefined) {
    window.clearTimeout(timerId)
  }
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

const primarySnapshot = computed(() =>
  buildClockSnapshot(
    props.preferences.primaryZone,
    props.preferences.primaryZone,
    nowMillis.value,
    {
      use24Hour: props.preferences.use24Hour,
      showSeconds: props.preferences.showSeconds,
    },
  ),
)

const locationRows = computed(() =>
  props.preferences.savedLocations.map((location) => ({
    location,
    snapshot: buildClockSnapshot(
      location.ianaZone,
      props.preferences.primaryZone,
      nowMillis.value,
      {
        use24Hour: props.preferences.use24Hour,
        showSeconds: props.preferences.showSeconds,
      },
    ),
  })),
)

const isModalOpen = ref(false)
const editingLocation = ref<SavedLocation | null>(null)

const openAddModal = () => {
  editingLocation.value = null
  isModalOpen.value = true
}

const openEditModal = (id: string) => {
  const target = props.preferences.savedLocations.find((loc) => loc.id === id) ?? null
  editingLocation.value = target
  isModalOpen.value = target !== null
}

const closeModal = () => {
  isModalOpen.value = false
  editingLocation.value = null
}
</script>

<template>
  <div class="relative min-h-screen flex flex-col overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-0 overflow-hidden"
    >
      <div
        class="animate-pulse-orb absolute -left-24 top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div
        class="animate-pulse-orb absolute right-[-5rem] top-1/3 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl"
        style="animation-delay: 2.2s"
      />

      <svg
        viewBox="0 0 1440 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="animate-wave-drift absolute inset-x-0 top-16 h-[28rem] w-[108%] -ml-[4%] opacity-[0.12] dark:opacity-[0.16] text-emerald-400"
      >
        <path
          d="M-60 150 C 220 70, 520 230, 820 150 C 1120 70, 1320 190, 1520 130"
          stroke="currentColor"
          stroke-width="1.2"
          stroke-dasharray="5 7"
        />
        <path
          d="M-60 280 C 260 360, 560 190, 880 280 C 1160 355, 1340 220, 1520 270"
          stroke="currentColor"
          stroke-width="1"
          stroke-dasharray="3 8"
          class="text-amber-300"
        />
        <path
          d="M-60 410 C 240 330, 540 470, 840 390 C 1140 310, 1340 430, 1520 380"
          stroke="currentColor"
          stroke-width="1"
          stroke-dasharray="6 8"
          class="text-indigo-300"
        />
        <circle cx="290" cy="128" r="3.5" fill="currentColor" />
        <circle cx="760" cy="166" r="3.5" fill="currentColor" />
        <circle cx="1140" cy="122" r="3.5" fill="currentColor" />
      </svg>
    </div>

    <header class="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="flex items-center gap-2 text-left group cursor-pointer"
            title="Return to landing overview"
            @click="emit('open-landing')"
          >
            <span class="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 group-hover:border-emerald-400/50 transition-colors">
              <Clock class="h-4 w-4" />
            </span>
            <span class="font-mono text-base font-semibold tracking-tight">taim</span>
          </button>

          <span class="hidden md:inline-block font-mono text-xs text-[var(--text-muted)]">
            / dashboard
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title="Toggle 12-hour or 24-hour clock"
            @click="emit('toggle-24h')"
          >
            {{ preferences.use24Hour ? '24h' : '12h' }}
          </button>

          <button
            type="button"
            class="hidden sm:inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title="Toggle seconds display"
            @click="emit('toggle-seconds')"
          >
            {{ preferences.showSeconds ? ':SS on' : ':SS off' }}
          </button>

          <button
            type="button"
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            :aria-label="preferences.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="emit('toggle-theme')"
          >
            <Sun v-if="preferences.theme === 'dark'" class="h-4 w-4" />
            <Moon v-else class="h-4 w-4" />
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            @click="openAddModal"
          >
            <Plus class="h-3.5 w-3.5" />
            <span>Add Location</span>
          </button>
        </div>
      </div>
    </header>

    <main class="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <PrimaryClock
        :snapshot="primarySnapshot"
        :primary-zone="preferences.primaryZone"
        :primary-label="preferences.primaryLabel"
        @update-primary="emit('update-primary', $event)"
      />

      <section aria-label="Saved world clocks" class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <Compass class="h-4 w-4 text-emerald-400" />
            <h2 class="text-base font-semibold tracking-tight">
              Saved Clocks
            </h2>
            <span class="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
              {{ locationRows.length }}
            </span>
          </div>

          <div class="flex items-center gap-4 text-[11px] text-[var(--text-muted)]">
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full bg-emerald-400" />
              Business (09:00–17:00)
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full bg-amber-400" />
              Daytime
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2 w-2 rounded-full bg-indigo-400" />
              Night
            </span>
          </div>
        </div>

        <div
          v-if="locationRows.length > 0"
          class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <ClockCard
            v-for="row in locationRows"
            :key="row.location.id"
            :location="row.location"
            :snapshot="row.snapshot"
            @edit="openEditModal"
            @remove="emit('remove-location', $event)"
            @set-primary="emit('set-primary', $event)"
          />
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/60 p-8 text-center space-y-3"
        >
          <p class="text-sm font-medium text-[var(--text-primary)]">
            No saved clocks yet
          </p>
          <p class="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            Add locations for teammates, clients, or family members—or restore the starter team clocks.
          </p>
          <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              @click="openAddModal"
            >
              <Plus class="h-3.5 w-3.5" />
              <span>Add Location</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              @click="emit('restore-defaults')"
            >
              <RotateCcw class="h-3.5 w-3.5" />
              <span>Restore Starter Clocks</span>
            </button>
          </div>
        </div>
      </section>

      <MeetingConverter
        :primary-zone="preferences.primaryZone"
        :primary-label="preferences.primaryLabel"
        :saved-locations="preferences.savedLocations"
        :use24-hour="preferences.use24Hour"
      />
    </main>

    <LocationModal
      :is-open="isModalOpen"
      :editing-location="editingLocation"
      @close="closeModal"
      @save="emit('upsert-location', $event)"
    />

    <footer class="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/60">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <FooterQuickLinks
          :links="preferences.quickLinks"
          @add-link="emit('add-quick-link', $event)"
          @remove-link="emit('remove-quick-link', $event)"
        />
      </div>
    </footer>
  </div>
</template>