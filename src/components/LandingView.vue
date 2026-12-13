<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  ArrowRight,
  Clock,
  Globe,
  Moon,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Zap,
} from '@lucide/vue'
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
const previewShiftHours = ref<number>(0)
const activeHubId = ref<string>('nbo')
const headlinePhase = ref<number>(0)

let timerId: number | undefined
let phraseTimerId: number | undefined

const heroPhrases = [
  'Better coordination.',
  'Zero timezone math.',
  'DST handled right.',
]

const activeHeroPhrase = computed(
  () => heroPhrases[headlinePhase.value % heroPhrases.length]!,
)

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
  phraseTimerId = window.setInterval(() => {
    headlinePhase.value += 1
  }, 3600)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  if (timerId !== undefined) {
    window.clearTimeout(timerId)
  }
  if (phraseTimerId !== undefined) {
    window.clearInterval(phraseTimerId)
  }
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

interface PreviewHub {
  id: string
  city: string
  country: string
  ianaZone: string
  longitudePct: number
}

const previewHubs: PreviewHub[] = [
  { id: 'los', city: 'Lagos', country: 'Nigeria', ianaZone: 'Africa/Lagos', longitudePct: 38 },
  { id: 'lon', city: 'London', country: 'United Kingdom', ianaZone: 'Europe/London', longitudePct: 35 },
  { id: 'ams', city: 'Amsterdam', country: 'Netherlands', ianaZone: 'Europe/Amsterdam', longitudePct: 38 },
  { id: 'nbo', city: 'Nairobi', country: 'Kenya', ianaZone: 'Africa/Nairobi', longitudePct: 58 },
  { id: 'dxb', city: 'Dubai', country: 'UAE', ianaZone: 'Asia/Dubai', longitudePct: 71 },
]

const effectiveMillis = computed(
  () => nowMillis.value + previewShiftHours.value * 3_600_000,
)

const previewSnapshots = computed(() =>
  previewHubs.map((hub) => ({
    ...hub,
    snap: buildClockSnapshot(
      hub.ianaZone,
      props.primaryZone,
      effectiveMillis.value,
      {
        use24Hour: false,
        showSeconds: previewShiftHours.value === 0,
      },
    ),
  })),
)

const activeHub = computed(
  () =>
    previewSnapshots.value.find((h) => h.id === activeHubId.value) ??
    previewSnapshots.value[0]!,
)

const shiftLabel = computed(() => {
  if (previewShiftHours.value === 0) return 'Live now'
  const sign = previewShiftHours.value > 0 ? '+' : ''
  return `${sign}${previewShiftHours.value}h shift`
})
</script>

<template>
  <div class="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
    <!-- Subtle sliding world graticule & continent silhouettes -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-0 overflow-hidden opacity-[0.11] dark:opacity-[0.14]"
    >
      <svg
        viewBox="0 0 1440 760"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="animate-map-drift h-[112%] w-[112%] -ml-[6%] -mt-[4%] text-emerald-400"
      >
        <!-- Latitude & longitude lines -->
        <g stroke="currentColor" stroke-width="0.8" stroke-dasharray="4 6" opacity="0.55">
          <line x1="0" y1="140" x2="1440" y2="140" />
          <line x1="0" y1="260" x2="1440" y2="260" />
          <line x1="0" y1="380" x2="1440" y2="380" />
          <line x1="0" y1="500" x2="1440" y2="500" />
          <line x1="0" y1="620" x2="1440" y2="620" />
          <line x1="240" y1="0" x2="240" y2="760" />
          <line x1="480" y1="0" x2="480" y2="760" />
          <line x1="720" y1="0" x2="720" y2="760" />
          <line x1="960" y1="0" x2="960" y2="760" />
          <line x1="1200" y1="0" x2="1200" y2="760" />
        </g>

        <!-- Simplified stylized continents -->
        <g fill="currentColor" opacity="0.32">
          <!-- North America -->
          <path d="M170 155 L340 135 L395 190 L330 275 L255 310 L215 245 Z" />
          <!-- South America -->
          <path d="M335 355 L415 390 L395 520 L345 615 L310 535 Z" />
          <!-- Europe -->
          <path d="M645 145 L775 130 L805 205 L735 235 L665 215 Z" />
          <!-- Africa -->
          <path d="M655 265 L780 260 L825 365 L765 535 L705 520 L660 390 Z" />
          <!-- Asia -->
          <path d="M825 140 L1145 150 L1210 265 L1085 355 L925 335 L845 245 Z" />
          <!-- Australia -->
          <path d="M1085 455 L1215 450 L1235 545 L1115 565 Z" />
        </g>
      </svg>
    </div>

    <!-- Ambient radial top glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 top-[-14rem] -z-0 h-[28rem] bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.16),transparent_65%)]"
    />

    <!-- Top bar -->
    <header class="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 backdrop-blur-md">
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
            class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition-all cursor-pointer"
            @click="emit('open-dashboard')"
          >
            <span>Open World Clock</span>
            <ArrowRight class="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main hero & interactive preview -->
    <main class="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-center">
        <!-- Left value proposition -->
        <div class="lg:col-span-7 space-y-6 animate-card-enter">
          <div class="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <span class="h-2 w-2 rounded-full bg-emerald-400 animate-live-dot" />
            <span>Zero account setup · Persistent browser workspace</span>
          </div>

          <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-[3.35rem] leading-[1.1]">
            One world. Different clocks.
            <span class="block kinetic-gradient-text mt-1 transition-all duration-300">
              {{ activeHeroPhrase }}
            </span>
          </h1>

          <p class="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
            Keep your local time, custom-labeled team and family clocks, and date-accurate meeting conversions in one quiet tab—powered by IANA timezone rules so seasonal clock shifts never surprise you.
          </p>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition-all shadow-lg shadow-emerald-500/15 cursor-pointer"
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
                <p class="text-xs text-[var(--text-secondary)]">Compare proposed meeting times side by side.</p>
              </div>
            </div>
            <div class="flex items-start gap-2.5">
              <Globe class="h-4 w-4 mt-0.5 text-amber-400 shrink-0" />
              <div>
                <p class="text-sm font-medium">DST-aware math</p>
                <p class="text-xs text-[var(--text-secondary)]">Handles seasonal transitions and day rollovers.</p>
              </div>
            </div>
            <div class="flex items-start gap-2.5">
              <ShieldCheck class="h-4 w-4 mt-0.5 text-indigo-400 shrink-0" />
              <div>
                <p class="text-sm font-medium">Private by default</p>
                <p class="text-xs text-[var(--text-secondary)]">Saved labels and clocks stay in your browser.</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Right interactive clock & time-shift explorer -->
        <div class="lg:col-span-5 animate-card-enter">
          <div class="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xs p-5 shadow-2xl shadow-black/25 space-y-4">
            <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div class="flex items-center gap-2">
                <SlidersHorizontal class="h-3.5 w-3.5 text-emerald-400" />
                <span class="font-mono text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  Interactive Time Explorer
                </span>
              </div>
              <span class="rounded-md bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 font-mono text-[11px] text-emerald-400">
                {{ shiftLabel }}
              </span>
            </div>

            <!-- Interactive meridian track -->
            <div class="relative h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 flex items-center">
              <div class="w-full h-[2px] bg-[var(--border-strong)] relative">
                <button
                  v-for="hub in previewSnapshots"
                  :key="`pin-${hub.id}`"
                  type="button"
                  class="group/pin absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer"
                  :style="{ left: `${hub.longitudePct}%` }"
                  :title="`${hub.city}: ${hub.snap.timeFormatted}`"
                  @click="activeHubId = hub.id"
                >
                  <span
                    class="h-3 w-3 rounded-full border-2 transition-transform duration-150"
                    :class="[
                      activeHubId === hub.id
                        ? 'scale-125 border-white bg-emerald-400 shadow-sm shadow-emerald-400'
                        : hub.snap.isBusinessHours
                          ? 'border-[var(--bg-canvas)] bg-emerald-400/80 group-hover/pin:scale-110'
                          : hub.snap.period === 'daytime'
                            ? 'border-[var(--bg-canvas)] bg-amber-400/80 group-hover/pin:scale-110'
                            : 'border-[var(--bg-canvas)] bg-indigo-400/80 group-hover/pin:scale-110',
                    ]"
                  />
                </button>
              </div>
            </div>

            <!-- Interactive hour shift slider -->
            <div class="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <div class="flex items-center justify-between text-xs">
                <span class="text-[var(--text-secondary)]">Preview offset shift</span>
                <button
                  v-if="previewShiftHours !== 0"
                  type="button"
                  class="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 hover:underline cursor-pointer"
                  @click="previewShiftHours = 0"
                >
                  <RotateCcw class="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
              <input
                v-model.number="previewShiftHours"
                type="range"
                min="-8"
                max="8"
                step="1"
                aria-label="Preview time shift in hours"
                class="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            <!-- Hub selector rows -->
            <div class="space-y-2">
              <button
                v-for="item in previewSnapshots"
                :key="item.id"
                type="button"
                class="w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer"
                :class="
                  item.id === activeHub.id
                    ? 'border-emerald-500/45 bg-emerald-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 hover:border-[var(--border-strong)]'
                "
                @click="activeHubId = item.id"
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
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Minimal footer -->
    <footer class="relative z-10 border-t border-[var(--border-subtle)] py-4">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 text-xs text-[var(--text-muted)]">
        <span class="font-mono">taim</span>
        <span>Built for cross-timezone clarity</span>
      </div>
    </footer>
  </div>
</template>