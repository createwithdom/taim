<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ArrowRight, Clock, Globe, Moon, ShieldCheck, Sun, Zap } from '@lucide/vue'
import { buildClockSnapshot } from '../services/timeEngine'
import type { ThemeMode } from '../types/clock'

const props = defineProps<{
  theme: ThemeMode
  primaryZone: string
}>()

const emit = defineEmits<{
  (e: 'open-dashboard'): void
  (e: 'toggle-theme'): void
}>()

const nowMillis = ref<number>(Date.now())
let timerId: number | undefined

const syncTick = () => {
  nowMillis.value = Date.now()
}

const scheduleNextTick = () => {
  const msUntilNextSecond = 1000 - (Date.now() % 1000)
  timerId = window.setTimeout(() => {
    syncTick()
    scheduleNextTick()
  }, msUntilNextSecond)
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

interface PreviewHub {
  id: string
  city: string
  country: string
  ianaZone: string
}

const previewHubs: PreviewHub[] = [
  { id: 'nbo', city: 'Nairobi', country: 'Kenya', ianaZone: 'Africa/Nairobi' },
  { id: 'los', city: 'Lagos', country: 'Nigeria', ianaZone: 'Africa/Lagos' },
  { id: 'lon', city: 'London', country: 'United Kingdom', ianaZone: 'Europe/London' },
  { id: 'dxb', city: 'Dubai', country: 'UAE', ianaZone: 'Asia/Dubai' },
]

const previewSnapshots = computed(() =>
  previewHubs.map((hub) => ({
    ...hub,
    snap: buildClockSnapshot(hub.ianaZone, props.primaryZone, nowMillis.value, {
      use24Hour: false,
      showSeconds: true,
    }),
  })),
)
</script>

<template>
  <div class="min-h-screen flex flex-col justify-between bg-[var(--bg-canvas)] text-[var(--text-primary)]">
    <!-- Top bar -->
    <header class="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div class="flex items-center gap-2.5">
          <span class="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Clock class="h-4 w-4" />
          </span>
          <span class="font-mono text-base font-semibold tracking-tight">taim</span>
          <span class="hidden sm:inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
            IANA / DST
          </span>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            :aria-label="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="emit('toggle-theme')"
          >
            <Sun v-if="theme === 'dark'" class="h-4 w-4" />
            <Moon v-else class="h-4 w-4" />
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
            @click="emit('open-dashboard')"
          >
            <span>Open World Clock</span>
            <ArrowRight class="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main hero & live clock preview -->
    <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-center">
        <!-- Left value proposition -->
        <div class="lg:col-span-7 space-y-6">
          <div class="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <span class="h-2 w-2 rounded-full bg-emerald-400 animate-live-dot" />
            <span>Zero account setup · Local browser memory</span>
          </div>

          <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.35rem] leading-[1.08]">
            One world. Different clocks. Better coordination.
          </h1>

          <p class="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
            Keep your local time, saved team and family clocks, and date-accurate meeting conversions in one quiet tab—built on IANA timezone rules so seasonal clock shifts never catch you off guard.
          </p>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              @click="emit('open-dashboard')"
            >
              <span>Open World Clock</span>
              <ArrowRight class="h-4 w-4" />
            </button>
            <span class="font-mono text-xs text-[var(--text-muted)]">
              Detected zone: {{ primaryZone }}
            </span>
          </div>

          <div class="grid gap-3 pt-4 sm:grid-cols-3 border-t border-[var(--border-subtle)]">
            <div class="flex items-start gap-2.5">
              <Zap class="h-4 w-4 mt-0.5 text-emerald-400 shrink-0" />
              <div>
                <p class="text-sm font-medium">Instant conversion</p>
                <p class="text-xs text-[var(--text-secondary)]">Pick any date and compare local times side by side.</p>
              </div>
            </div>
            <div class="flex items-start gap-2.5">
              <Globe class="h-4 w-4 mt-0.5 text-amber-400 shrink-0" />
              <div>
                <p class="text-sm font-medium">DST-aware math</p>
                <p class="text-xs text-[var(--text-secondary)]">Accounts for seasonal shifts across regions.</p>
              </div>
            </div>
            <div class="flex items-start gap-2.5">
              <ShieldCheck class="h-4 w-4 mt-0.5 text-indigo-400 shrink-0" />
              <div>
                <p class="text-sm font-medium">Private by default</p>
                <p class="text-xs text-[var(--text-secondary)]">Custom labels stay saved in your browser.</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Right live clock preview strip -->
        <div class="lg:col-span-5">
          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xl shadow-black/20">
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5 mb-4">
              <span class="font-mono text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                Live Preview
              </span>
              <span class="font-mono text-xs text-emerald-400">
                Real-time IANA
              </span>
            </div>

            <div class="space-y-2.5">
              <div
                v-for="item in previewSnapshots"
                :key="item.id"
                class="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-2.5"
              >
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-medium">{{ item.city }}</span>
                    <span
                      class="h-2 w-2 rounded-full"
                      :class="
                        item.snap.isBusinessHours
                          ? 'bg-emerald-400'
                          : item.snap.period === 'daytime'
                            ? 'bg-amber-400'
                            : 'bg-indigo-400'
                      "
                    />
                  </div>
                  <p class="text-xs text-[var(--text-secondary)]">
                    {{ item.country }} · <span class="font-mono">{{ item.snap.relativeOffsetLabel }}</span>
                  </p>
                </div>

                <div class="text-right">
                  <p class="font-mono text-sm font-semibold">
                    {{ item.snap.timeFormatted }}
                  </p>
                  <p class="font-mono text-[11px] text-[var(--text-muted)]">
                    {{ item.snap.abbreviation }} · {{ item.snap.relativeDay }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Minimal footer -->
    <footer class="border-t border-[var(--border-subtle)] py-4">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 text-xs text-[var(--text-muted)]">
        <span class="font-mono">taim</span>
        <span>Built for cross-timezone clarity</span>
      </div>
    </footer>
  </div>
</template>