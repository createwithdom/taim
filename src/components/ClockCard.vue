<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpCircle, Pencil, Trash2 } from '@lucide/vue'
import type { ClockSnapshot, SavedLocation } from '../types/clock'

const props = defineProps<{
  location: SavedLocation
  snapshot: ClockSnapshot
}>()

defineEmits<{
  (e: 'edit', id: string): void
  (e: 'remove', id: string): void
  (e: 'set-primary', location: SavedLocation): void
}>()

const parsedMinuteOfDay = computed(() => {
  const raw = props.snapshot.timeFormatted.trim()
  const isPm = /\bPM\b/i.test(raw)
  const isAm = /\bAM\b/i.test(raw)
  const cleanClock = raw.replace(/\s*(AM|PM)\s*/i, '')
  const [hStr, mStr] = cleanClock.split(':')
  let hour = Number(hStr ?? 0)
  const minute = Number(mStr ?? 0)

  if (isAm && hour === 12) hour = 0
  if (isPm && hour < 12) hour += 12

  return Math.max(0, Math.min(1440, hour * 60 + minute))
})

const dayProgressPct = computed(() => (parsedMinuteOfDay.value / 1440) * 100)

const currentHour24 = computed(() => Math.floor(parsedMinuteOfDay.value / 60))

// Atmosphere theme based on local hour:
// 06:00-16:59 -> 'sun' | 17:00-19:59 -> 'rain' | 20:00-05:59 -> 'stars'
const atmosphereMode = computed<'sun' | 'rain' | 'stars'>(() => {
  const h = currentHour24.value
  if (h >= 6 && h <= 16) return 'sun'
  if (h >= 17 && h <= 19) return 'rain'
  return 'stars'
})

const businessStartPct = (540 / 1440) * 100
const businessWidthPct = ((1020 - 540) / 1440) * 100

const statusAccentClass = computed(() => {
  if (props.snapshot.isBusinessHours) {
    return 'hover:border-emerald-500/45 shadow-sm hover:shadow-emerald-500/5'
  }
  if (props.snapshot.period === 'daytime') {
    return 'hover:border-amber-500/45 shadow-sm hover:shadow-amber-500/5'
  }
  return 'hover:border-indigo-500/45 shadow-sm hover:shadow-indigo-500/5'
})
</script>

<template>
  <article
    class="clock-card-surface animate-card-enter group relative overflow-hidden flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
    :class="statusAccentClass"
  >
    <!-- Time-of-day micro atmosphere -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <!-- Sun glow for daytime hours -->
      <div
        v-if="atmosphereMode === 'sun'"
        class="animate-sun-float -right-7 -top-7 absolute h-28 w-28 rounded-full bg-amber-400/15 blur-xl"
      />

      <!-- Gentle rain streaks for early evening transition -->
      <template v-else-if="atmosphereMode === 'rain'">
        <span
          v-for="n in 6"
          :key="`rain-${n}`"
          class="animate-rain-drop absolute top-0 h-3 w-[1.5px] rounded-full bg-sky-400/40"
          :style="{
            left: `${14 + n * 13}%`,
            animationDelay: `${n * 0.18}s`,
          }"
        />
      </template>

      <!-- Falling stars for nighttime -->
      <template v-else>
        <div class="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent" />
        <span
          v-for="n in 5"
          :key="`star-${n}`"
          class="animate-star-fall absolute top-1 h-1.5 w-1.5 rounded-full bg-indigo-200/80 shadow-xs shadow-indigo-300"
          :style="{
            left: `${18 + n * 15}%`,
            animationDelay: `${n * 0.75}s`,
          }"
        />
      </template>
    </div>

    <div class="relative z-10">
      <!-- Top row: custom label or city + actions -->
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h3 class="truncate text-base font-semibold text-[var(--text-primary)]">
              {{ location.customLabel || `${location.city}, ${location.country}` }}
            </h3>
            <span
              class="h-2 w-2 shrink-0 rounded-full"
              :class="
                snapshot.isBusinessHours
                  ? 'bg-emerald-400 animate-live-dot'
                  : snapshot.period === 'daytime'
                    ? 'bg-amber-400'
                    : 'bg-indigo-400'
              "
              :title="
                snapshot.isBusinessHours
                  ? 'Business hours (09:00–17:00)'
                  : snapshot.period === 'daytime'
                    ? 'Daytime'
                    : 'Nighttime'
              "
            />
          </div>
          <p class="truncate text-xs text-[var(--text-secondary)]">
            <span v-if="location.customLabel">{{ location.city }}, {{ location.country }} · </span>
            <span class="font-mono">{{ snapshot.ianaZone }}</span>
          </p>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-emerald-500/10 hover:text-emerald-400 transition-colors cursor-pointer"
            :aria-label="`Set ${location.customLabel || location.city} as primary clock`"
            title="Set as primary clock"
            @click="$emit('set-primary', location)"
          >
            <ArrowUpCircle class="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            :aria-label="`Edit ${location.customLabel || location.city}`"
            title="Edit location or label"
            @click="$emit('edit', location.id)"
          >
            <Pencil class="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer"
            :aria-label="`Remove ${location.customLabel || location.city}`"
            title="Remove location"
            @click="$emit('remove', location.id)"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <!-- Time readout -->
      <div class="mt-4 flex items-baseline justify-between gap-2">
        <p class="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          {{ snapshot.timeFormatted }}
        </p>

        <span
          class="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--text-secondary)]"
        >
          {{ snapshot.relativeOffsetLabel }}
        </span>
      </div>

      <!-- 24h day & business hours progress bar -->
      <div class="mt-3.5 space-y-1">
        <div
          class="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
          :title="`Local day progress · Business hours 09:00–17:00`"
        >
          <div
            class="absolute top-0 bottom-0 bg-emerald-500/25"
            :style="{
              left: `${businessStartPct}%`,
              width: `${businessWidthPct}%`,
            }"
          />
          <div
            class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full border border-[var(--bg-surface)] transition-all duration-500"
            :class="
              snapshot.isBusinessHours
                ? 'bg-emerald-400 shadow-xs shadow-emerald-400'
                : snapshot.period === 'daytime'
                  ? 'bg-amber-400'
                  : 'bg-indigo-400'
            "
            :style="{ left: `${dayProgressPct}%` }"
          />
        </div>
        <div class="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
          <span>00:00</span>
          <span>09:00–17:00</span>
          <span>24:00</span>
        </div>
      </div>
    </div>

    <!-- Bottom row: date, relative day, timezone abbr -->
    <div class="relative z-10 mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
      <div class="flex items-center gap-1.5 text-[var(--text-secondary)]">
        <span>{{ snapshot.dateFormatted }}</span>
        <span
          v-if="snapshot.relativeDay !== 'Today'"
          class="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
          :class="
            snapshot.relativeDay === 'Tomorrow'
              ? 'bg-amber-500/15 text-amber-300'
              : 'bg-indigo-500/15 text-indigo-300'
          "
        >
          {{ snapshot.relativeDay }}
        </span>
      </div>

      <span class="font-mono text-[11px] text-[var(--text-muted)]">
        {{ snapshot.abbreviation }}
      </span>
    </div>
  </article>
</template>