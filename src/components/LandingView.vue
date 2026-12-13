<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Briefcase,
  Check,
  Clock,
  CloudRain,
  Code2,
  Copy,
  Globe,
  HeartHandshake,
  Moon,
  Pin,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  Zap,
} from '@lucide/vue'
import { buildClockSnapshot } from '../services/timeEngine'
import type { QuickLink, ThemeMode } from '../types/clock'
import FooterQuickLinks from './FooterQuickLinks.vue'

type WeatherMood = 'auto' | 'sunny' | 'rain' | 'night'

const props = defineProps<{
  theme: ThemeMode
  primaryZone: string
  quickLinks: QuickLink[]
}>()

const emit = defineEmits<{
  (e: 'open-dashboard'): void
  (e: 'toggle-theme'): void
  (e: 'add-quick-link', payload: { label: string; url: string }): void
  (e: 'remove-quick-link', id: string): void
}>()

const nowMillis = ref<number>(Date.now())
const previewShiftHours = ref<number>(0)
const activeHubId = ref<string>('nbo')
const headlinePhase = ref<number>(0)
const weatherMood = ref<WeatherMood>('auto')
const pinTipCopied = ref<boolean>(false)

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

// Top live date, day & time banner for reference / detected zone
const tickerZone = computed(() => props.primaryZone || 'Africa/Nairobi')

const tickerCityLabel = computed(() => {
  const parts = tickerZone.value.split('/')
  const rawCity = parts[parts.length - 1] ?? tickerZone
  return rawCity.replace(/_/g, ' ')
})

const liveTickerDisplay = computed(() => {
  const dateObj = new Date(nowMillis.value)
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: tickerZone.value,
    }).format(dateObj)

    const monthDayYear = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: tickerZone.value,
    }).format(dateObj)

    const timeStr = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: tickerZone.value,
    }).format(dateObj)

    return `Currently in ${tickerCityLabel.value}, it’s ${weekday}, ${monthDayYear} · ${timeStr}`
  } catch {
    return dateObj.toUTCString()
  }
})

const referenceClockSnapshot = computed(() =>
  buildClockSnapshot(tickerZone.value, tickerZone.value, nowMillis.value, {
    use24Hour: false,
    showSeconds: false,
  }),
)

const effectiveAtmosphere = computed<'sunny' | 'night' | 'rain'>(() => {
  if (weatherMood.value !== 'auto') {
    return weatherMood.value
  }
  return referenceClockSnapshot.value.period === 'night' ? 'night' : 'sunny'
})

const rainDrops = [
  { left: '8%', delay: '0s', top: '6%' },
  { left: '19%', delay: '0.4s', top: '14%' },
  { left: '31%', delay: '0.8s', top: '4%' },
  { left: '44%', delay: '0.2s', top: '18%' },
  { left: '57%', delay: '0.6s', top: '9%' },
  { left: '69%', delay: '1.0s', top: '15%' },
  { left: '81%', delay: '0.3s', top: '5%' },
  { left: '92%', delay: '0.7s', top: '12%' },
]

const nightStars = [
  { cx: 140, cy: 110, r: 2, delay: '0s' },
  { cx: 360, cy: 85, r: 2.5, delay: '0.9s' },
  { cx: 590, cy: 135, r: 1.8, delay: '1.6s' },
  { cx: 880, cy: 95, r: 2.4, delay: '0.4s' },
  { cx: 1120, cy: 145, r: 2, delay: '1.2s' },
  { cx: 1290, cy: 80, r: 2.6, delay: '2.0s' },
]

const copyPinChecklist = async () => {
  const text = `Pin taim as your everyday tool: Press Ctrl+D (or Cmd+D on Mac) to bookmark, right-click the tab to Pin Tab, or install/add to home screen from your browser menu.`
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      pinTipCopied.value = true
      window.setTimeout(() => {
        pinTipCopied.value = false
      }, 1800)
    }
  } catch {
    pinTipCopied.value = false
  }
}

interface PersonaScenario {
  id: 'eng' | 'agency' | 'family'
  tabLabel: string
  title: string
  audience: string
  summary: string
  highlightPrompt: string
  clocks: { label: string; sub: string; zone: string }[]
}

const personaScenarios: PersonaScenario[] = [
  {
    id: 'eng',
    tabLabel: 'Distributed Engineers',
    title: 'Ship releases & standups without 2 AM pings',
    audience: 'Remote devs, SREs, and open-source maintainers',
    summary:
      'Label clocks by role ("Prod On-Call – Berlin", "API Lead – Nairobi", "Infra – US East") and verify deploy windows across seasonal DST shifts in seconds.',
    highlightPrompt: 'Deploy check: 15:00 EAT -> 13:00 CET / 07:00 EST',
    clocks: [
      { label: 'API Lead · Nairobi', sub: 'Africa/Nairobi', zone: 'Africa/Nairobi' },
      { label: 'Prod On-Call · Berlin', sub: 'Europe/Berlin', zone: 'Europe/Berlin' },
      { label: 'Infra · New York', sub: 'America/New_York', zone: 'America/New_York' },
    ],
  },
  {
    id: 'agency',
    tabLabel: 'Consultants & Agencies',
    title: 'Send client meeting proposals with confidence',
    audience: 'Founders, freelancers, product managers, and sales teams',
    summary:
      'Stop double-checking Google every March and October. Test a future date, catch day rollovers ("Tomorrow" / "Yesterday"), and copy a clean one-line schedule into Slack or email.',
    highlightPrompt: 'Client Pitch: Tue 10:00 GMT -> 14:00 GST (Dubai)',
    clocks: [
      { label: 'UK Retainer Client', sub: 'Europe/London', zone: 'Europe/London' },
      { label: 'Dubai Design Partner', sub: 'Asia/Dubai', zone: 'Asia/Dubai' },
      { label: 'Singapore Ops', sub: 'Asia/Singapore', zone: 'Asia/Singapore' },
    ],
  },
  {
    id: 'family',
    tabLabel: 'Global Families & Nomads',
    title: 'Call home when everyone is actually awake',
    audience: 'Expats, international students, and travelers',
    summary:
      'Save warm personal labels like "Mom & Dad – Nairobi" or "Sister – Amsterdam" and spot daytime vs. nighttime hours at a single glance before dialing.',
    highlightPrompt: 'Sunday Catch-up: 19:00 EAT -> 17:00 CET / 11:00 EST',
    clocks: [
      { label: 'Home · Nairobi', sub: 'Africa/Nairobi', zone: 'Africa/Nairobi' },
      { label: 'Sister · Amsterdam', sub: 'Europe/Amsterdam', zone: 'Europe/Amsterdam' },
      { label: 'Cousin · Toronto', sub: 'America/Toronto', zone: 'America/Toronto' },
    ],
  },
]

const activePersonaId = ref<PersonaScenario['id']>('eng')

const activePersona = computed(
  () =>
    personaScenarios.find((p) => p.id === activePersonaId.value) ??
    personaScenarios[0]!,
)

const activePersonaClocks = computed(() =>
  activePersona.value.clocks.map((item) => ({
    ...item,
    snap: buildClockSnapshot(item.zone, props.primaryZone, nowMillis.value, {
      use24Hour: false,
      showSeconds: false,
    }),
  })),
)

interface TimeFact {
  tag: string
  title: string
  body: string
  codeHint: string
}

const timeFacts: TimeFact[] = [
  {
    tag: 'IANA Lore #01',
    title: 'The Day Samoa Skipped Friday',
    body: 'In 2011, Samoa jumped across the International Date Line to align trade with Australia & New Zealand—erasing December 30, 2011 completely from local calendars.',
    codeHint: 'Pacific/Apia: 2011-12-29 23:59 -> 2011-12-31 00:00',
  },
  {
    tag: 'Offset Quirk #02',
    title: 'Not All Timezones Are Whole Hours',
    body: 'Assuming offsets are integers breaks real-world apps. India sits at UTC+05:30, Nepal uses a 45-minute offset (UTC+05:45), and Australia’s Eucla uses UTC+08:45.',
    codeHint: 'Asia/Kathmandu === UTC+05:45 (+345 mins)',
  },
  {
    tag: 'DST Edge Case #03',
    title: 'The March & October Offset Trap',
    body: 'The US and Europe switch to Daylight Saving Time on different Sundays. For 2–3 weeks every spring and autumn, the London-to-New-York gap shrinks from 5 hours to 4.',
    codeHint: 'Europe/London vs America/New_York !== constant 5h',
  },
  {
    tag: 'Geo Puzzle #04',
    title: 'Donut Timezones Inside Arizona',
    body: 'Arizona ignores DST—except the Navajo Nation inside Arizona, which observes DST—except the Hopi Reservation inside the Navajo Nation, which ignores DST again.',
    codeHint: 'America/Phoenix vs America/Shiprock',
  },
  {
    tag: 'Systems Fact #05',
    title: 'China Spans 5 Geographical Zones on 1 Clock',
    body: 'Geographically wide enough for five solar hours, all official clocks across China run on UTC+08:00 (Asia/Shanghai), making 10:00 AM sunrise normal in western Xinjiang.',
    codeHint: 'Asia/Shanghai === UTC+08:00 nationwide',
  },
  {
    tag: 'Dev Wisdom #06',
    title: 'Why Storing Future Events in Pure UTC Fails',
    body: 'If a country amends its DST law next month, a future 09:00 local meeting stored only as a pre-computed UTC timestamp silently shifts by an hour. Store local wall time + IANA zone!',
    codeHint: '{ local: "2027-04-12T09:00", zone: "Europe/London" }',
  },
]

const factIndex = ref<number>(0)
const factCopied = ref<boolean>(false)

const currentFact = computed(() => timeFacts[factIndex.value % timeFacts.length]!)

const nextFact = () => {
  factIndex.value = (factIndex.value + 1) % timeFacts.length
  factCopied.value = false
}

const copyFact = async () => {
  const payload = `${currentFact.value.title} — ${currentFact.value.body} (${currentFact.value.codeHint})`
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(payload)
      factCopied.value = true
      window.setTimeout(() => {
        factCopied.value = false
      }, 1800)
    }
  } catch {
    factCopied.value = false
  }
}
</script>

<template>
  <div class="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
    <!-- Time-of-day & weather-responsive ambient backdrop -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-0 overflow-hidden transition-all duration-700"
    >
      <!-- Sky glow shifts with atmosphere -->
      <div
        class="absolute inset-x-0 top-[-12rem] h-[30rem] transition-all duration-700"
        :class="
          effectiveAtmosphere === 'sunny'
            ? 'bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.20),rgba(16,185,129,0.08)_45%,transparent_72%)]'
            : effectiveAtmosphere === 'rain'
              ? 'bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.16),rgba(99,102,241,0.08)_45%,transparent_72%)]'
              : 'bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.22),rgba(16,185,129,0.06)_48%,transparent_72%)]'
        "
      />

      <!-- Drifting world graticule -->
      <svg
        viewBox="0 0 1440 760"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="animate-map-drift h-[112%] w-[112%] -ml-[6%] -mt-[4%] opacity-[0.11] dark:opacity-[0.14]"
        :class="
          effectiveAtmosphere === 'sunny'
            ? 'text-amber-400'
            : effectiveAtmosphere === 'rain'
              ? 'text-sky-400'
              : 'text-indigo-400'
        "
      >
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

        <g fill="currentColor" opacity="0.28">
          <path d="M170 155 L340 135 L395 190 L330 275 L255 310 L215 245 Z" />
          <path d="M335 355 L415 390 L395 520 L345 615 L310 535 Z" />
          <path d="M645 145 L775 130 L805 205 L735 235 L665 215 Z" />
          <path d="M655 265 L780 260 L825 365 L765 535 L705 520 L660 390 Z" />
          <path d="M825 140 L1145 150 L1210 265 L1085 355 L925 335 L845 245 Z" />
          <path d="M1085 455 L1215 450 L1235 545 L1115 565 Z" />
        </g>

        <!-- Night twinkling stars -->
        <g v-if="effectiveAtmosphere === 'night'" fill="currentColor" opacity="0.75">
          <circle
            v-for="(star, idx) in nightStars"
            :key="`star-${idx}`"
            :cx="star.cx"
            :cy="star.cy"
            :r="star.r"
            class="animate-star-twinkle"
            :style="{ animationDelay: star.delay }"
          />
        </g>
      </svg>

      <!-- Sunny radial sun & rotating rays in upper right -->
      <div
        v-if="effectiveAtmosphere === 'sunny'"
        class="animate-sun-pulse absolute -right-12 top-14 h-56 w-56 rounded-full bg-amber-400/15 blur-2xl"
      />
      <svg
        v-if="effectiveAtmosphere === 'sunny'"
        viewBox="0 0 120 120"
        class="animate-sun-rays absolute right-6 top-20 h-28 w-28 text-amber-300/30"
        fill="none"
      >
        <circle cx="60" cy="60" r="20" fill="currentColor" opacity="0.45" />
        <g stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="60" y1="8" x2="60" y2="22" />
          <line x1="60" y1="98" x2="60" y2="112" />
          <line x1="8" y1="60" x2="22" y2="60" />
          <line x1="98" y1="60" x2="112" y2="60" />
          <line x1="23" y1="23" x2="33" y2="33" />
          <line x1="87" y1="87" x2="97" y2="97" />
          <line x1="97" y1="23" x2="87" y2="33" />
          <line x1="33" y1="87" x2="23" y2="97" />
        </g>
      </svg>

      <!-- Gentle rain streaks -->
      <div v-if="effectiveAtmosphere === 'rain'" class="absolute inset-0">
        <span
          v-for="(drop, idx) in rainDrops"
          :key="`drop-${idx}`"
          class="animate-rain-drop absolute h-7 w-[1.5px] rounded-full bg-sky-300/45"
          :style="{ left: drop.left, top: drop.top, animationDelay: drop.delay }"
        />
      </div>
    </div>

    <!-- Top live date, day & time ticker bar -->
    <div class="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 text-xs">
      <div class="mx-auto flex flex-wrap max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <div class="flex items-center gap-2 font-mono text-[11px] sm:text-xs text-[var(--text-primary)]">
          <span class="h-2 w-2 rounded-full bg-emerald-400 animate-live-dot shrink-0" />
          <span>{{ liveTickerDisplay }}</span>
        </div>

        <!-- Atmosphere / sky mood selector -->
        <div class="flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
          <span class="hidden sm:inline mr-1">Sky:</span>
          <button
            type="button"
            class="rounded-md px-2 py-0.5 transition-colors cursor-pointer"
            :class="weatherMood === 'auto' ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35' : 'hover:text-[var(--text-primary)]'"
            @click="weatherMood = 'auto'"
          >
            Auto ({{ referenceClockSnapshot.period === 'night' ? 'Night' : 'Day' }})
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors cursor-pointer"
            :class="weatherMood === 'sunny' ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35' : 'hover:text-[var(--text-primary)]'"
            @click="weatherMood = 'sunny'"
          >
            <Sun class="h-3 w-3" />
            <span>Sunny</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors cursor-pointer"
            :class="weatherMood === 'rain' ? 'bg-sky-500/15 text-sky-300 border border-sky-500/35' : 'hover:text-[var(--text-primary)]'"
            @click="weatherMood = 'rain'"
          >
            <CloudRain class="h-3 w-3" />
            <span>Rain</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors cursor-pointer"
            :class="weatherMood === 'night' ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/35' : 'hover:text-[var(--text-primary)]'"
            @click="weatherMood = 'night'"
          >
            <Moon class="h-3 w-3" />
            <span>Night</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Navigation header -->
    <header class="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-md">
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

    <main class="relative z-10 mx-auto w-full max-w-6xl flex-1 space-y-20 px-4 py-8 sm:px-6 sm:py-12">
      <!-- Everyday tool & pinning banner -->
      <section class="rounded-2xl border border-emerald-500/30 bg-[var(--bg-surface)]/90 backdrop-blur-xs p-5 sm:p-6 shadow-lg">
        <div class="grid gap-5 lg:grid-cols-12 lg:items-center">
          <div class="lg:col-span-7 space-y-2">
            <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-400">
              <Pin class="h-3 w-3" />
              <span>What is taim & how to pin it</span>
            </div>
            <h2 class="text-lg sm:text-xl font-semibold tracking-tight">
              Your everyday world-clock & meeting-time check—always one tab away.
            </h2>
            <p class="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              <strong>taim</strong> keeps your local clock, teammate/client timezones, DST-accurate meeting conversions, and favorite work links in one calm browser workspace—with zero login required.
            </p>
          </div>

          <div class="lg:col-span-5 space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 p-3.5">
            <div class="flex items-center justify-between">
              <span class="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-primary)]">
                <Bookmark class="h-3.5 w-3.5 text-amber-400" />
                <span>Pin as Everyday Tool</span>
              </span>
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                @click="copyPinChecklist"
              >
                <Check v-if="pinTipCopied" class="h-3 w-3 text-emerald-400" />
                <Copy v-else class="h-3 w-3" />
                <span>{{ pinTipCopied ? 'Copied' : 'Copy tip' }}</span>
              </button>
            </div>
            <ul class="space-y-1 text-[11px] text-[var(--text-secondary)]">
              <li>• <strong>Bookmark:</strong> Press <kbd class="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px]">Ctrl+D</kbd> (or <kbd class="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px]">Cmd+D</kbd> on Mac).</li>
              <li>• <strong>Pin Tab:</strong> Right-click the browser tab and choose <strong>Pin tab</strong>.</li>
              <li>• <strong>Quick App:</strong> Use your browser menu to <em>Install / Add to Home Screen</em>.</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Hero & Interactive Time Explorer -->
      <section class="grid gap-10 lg:grid-cols-12 lg:items-center">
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
              <span>Launch Workspace</span>
              <ArrowRight class="h-4 w-4" />
            </button>
            <span class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3.5 py-2.5 font-mono text-xs text-[var(--text-secondary)]">
              Auto-detected: <strong class="text-emerald-400">{{ primaryZone }}</strong>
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

            <div class="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
              <div class="flex items-center justify-between text-xs">
                <span class="text-[var(--text-secondary)]">Drag to scrub global hours</span>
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
      </section>

      <!-- Problem & Animated Solar Orbit Graphic -->
      <section class="grid gap-8 lg:grid-cols-12 lg:items-center border-t border-[var(--border-subtle)] pt-16">
        <div class="lg:col-span-5 flex items-center justify-center">
          <div class="relative flex h-72 w-72 sm:h-80 sm:w-80 items-center justify-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-6 shadow-xl">
            <div class="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.12),transparent_70%)]" />
            <svg viewBox="0 0 260 260" class="h-full w-full overflow-visible">
              <g class="animate-slow-spin-reverse">
                <circle
                  cx="130"
                  cy="130"
                  r="108"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1"
                  stroke-dasharray="4 8"
                  class="text-[var(--border-strong)]"
                />
                <circle cx="130" cy="22" r="5" class="fill-indigo-400" />
                <circle cx="225" cy="182" r="4.5" class="fill-amber-400" />
              </g>

              <g class="animate-slow-spin">
                <circle
                  cx="130"
                  cy="130"
                  r="78"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-dasharray="65 45"
                  class="text-emerald-400/60"
                />
                <circle cx="208" cy="130" r="5.5" class="fill-emerald-400" />
                <circle cx="52" cy="130" r="4.5" class="fill-emerald-300" />
              </g>

              <circle
                cx="130"
                cy="130"
                r="42"
                class="fill-[var(--bg-elevated)] stroke-emerald-500/40"
                stroke-width="1.5"
              />
              <text
                x="130"
                y="126"
                text-anchor="middle"
                class="fill-[var(--text-primary)] font-mono text-[11px] font-semibold"
              >
                IANA
              </text>
              <text
                x="130"
                y="142"
                text-anchor="middle"
                class="fill-emerald-400 font-mono text-[9px]"
              >
                UTC SYNC
              </text>
            </svg>

            <div class="absolute bottom-3 inset-x-4 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
              <span>● 09:00–17:00 Overlap</span>
              <span class="text-emerald-400">DST Verified</span>
            </div>
          </div>
        </div>

        <div class="lg:col-span-7 space-y-6">
          <div class="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-300">
            <AlertCircle class="h-3.5 w-3.5" />
            <span>Why mental timezone math breaks</span>
          </div>

          <h2 class="text-2xl sm:text-3xl font-semibold tracking-tight">
            Work went borderless, but clocks still shift unevenly twice a year.
          </h2>

          <p class="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
            Memorizing <span class="font-mono text-[var(--text-primary)]">"London is 3 hours behind Nairobi"</span> works in January—and silently fails by an hour in July when British Summer Time kicks in. Most world clock sites drown you in ads, force sign-ups, or forget your team's cities the moment you close the tab.
          </p>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="clock-card-surface rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
              <p class="font-mono text-xs uppercase tracking-wider text-rose-400">
                The Old Friction
              </p>
              <ul class="space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>• Guessing whether DST has started in Europe or the US</li>
                <li>• Missing midnight day rollovers ("Wait, is that Tomorrow?")</li>
                <li>• Generic city names instead of teammate or client labels</li>
              </ul>
            </div>

            <div class="clock-card-surface rounded-2xl border border-emerald-500/30 bg-[var(--bg-surface)] p-4 space-y-2">
              <p class="font-mono text-xs uppercase tracking-wider text-emerald-400">
                How taim Solves It
              </p>
              <ul class="space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>• Date-specific IANA timezone rules calculate exact offsets</li>
                <li>• Custom human labels ("UK Client", "Prod On-Call", "Sister")</li>
                <li>• Instant local persistence—no login, no cloud tracking</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- Who It's For -->
      <section class="space-y-6 border-t border-[var(--border-subtle)] pt-16">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-2">
            <span class="font-mono text-xs uppercase tracking-wider text-emerald-400">
              Built for real workflows
            </span>
            <h2 class="text-2xl sm:text-3xl font-semibold tracking-tight">
              Who is <span class="font-mono">taim</span> made for?
            </h2>
          </div>

          <div class="flex flex-wrap gap-2">
            <button
              v-for="persona in personaScenarios"
              :key="persona.id"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer"
              :class="
                activePersonaId === persona.id
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              "
              @click="activePersonaId = persona.id"
            >
              <Code2 v-if="persona.id === 'eng'" class="h-3.5 w-3.5" />
              <Briefcase v-else-if="persona.id === 'agency'" class="h-3.5 w-3.5" />
              <HeartHandshake v-else class="h-3.5 w-3.5" />
              <span>{{ persona.tabLabel }}</span>
            </button>
          </div>
        </div>

        <div
          :key="activePersona.id"
          class="animate-result-pop grid gap-6 lg:grid-cols-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7 shadow-lg"
        >
          <div class="lg:col-span-6 flex flex-col justify-between space-y-4">
            <div class="space-y-3">
              <span class="inline-block rounded-md bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
                {{ activePersona.audience }}
              </span>
              <h3 class="text-xl font-semibold text-[var(--text-primary)]">
                {{ activePersona.title }}
              </h3>
              <p class="text-sm leading-relaxed text-[var(--text-secondary)]">
                {{ activePersona.summary }}
              </p>
            </div>

            <div class="space-y-3 pt-2">
              <div class="rounded-xl border border-emerald-500/25 bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-xs text-emerald-400">
                {{ activePersona.highlightPrompt }}
              </div>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                @click="emit('open-dashboard')"
              >
                <span>Set up these clocks in your dashboard</span>
                <ArrowRight class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div class="lg:col-span-6 grid gap-3">
            <div
              v-for="clock in activePersonaClocks"
              :key="clock.label"
              class="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 px-4 py-3"
            >
              <div>
                <div class="flex items-center gap-2">
                  <p class="text-sm font-semibold text-[var(--text-primary)]">
                    {{ clock.label }}
                  </p>
                  <span
                    class="h-2 w-2 rounded-full"
                    :class="
                      clock.snap.isBusinessHours
                        ? 'bg-emerald-400'
                        : clock.snap.period === 'daytime'
                          ? 'bg-amber-400'
                          : 'bg-indigo-400'
                    "
                  />
                </div>
                <p class="font-mono text-[11px] text-[var(--text-muted)]">
                  {{ clock.sub }} · {{ clock.snap.relativeOffsetLabel }}
                </p>
              </div>

              <div class="text-right">
                <p class="font-mono text-base font-semibold text-[var(--text-primary)]">
                  {{ clock.snap.timeFormatted }}
                </p>
                <p class="font-mono text-[11px] text-[var(--text-secondary)]">
                  {{ clock.snap.abbreviation }} · {{ clock.snap.relativeDay }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Developer Micro-Break -->
      <section class="grid gap-6 lg:grid-cols-12 lg:items-center border-t border-[var(--border-subtle)] pt-16">
        <div class="lg:col-span-5 space-y-3">
          <div class="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-400">
            <Sparkles class="h-3.5 w-3.5" />
            <span>Developer Micro-Break</span>
          </div>
          <h2 class="text-2xl font-semibold tracking-tight">
            Did you know? Timezones are every engineer's favorite edge case.
          </h2>
          <p class="text-sm leading-relaxed text-[var(--text-secondary)]">
            Shuffle through real-world calendar anomalies from the IANA <span class="font-mono">tzdata</span> archive—zero external API calls, instant inspiration for your next standup icebreaker.
          </p>
        </div>

        <div class="lg:col-span-7">
          <div class="clock-card-surface rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-lg space-y-4">
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-400">
                <Terminal class="h-3 w-3" />
                {{ currentFact.tag }}
              </span>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  @click="copyFact"
                >
                  <Check v-if="factCopied" class="h-3.5 w-3.5 text-emerald-400" />
                  <Copy v-else class="h-3.5 w-3.5" />
                  <span>{{ factCopied ? 'Copied' : 'Copy' }}</span>
                </button>

                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                  @click="nextFact"
                >
                  <RefreshCw class="h-3.5 w-3.5" />
                  <span>Shuffle Fact</span>
                </button>
              </div>
            </div>

            <div :key="currentFact.tag" class="animate-result-pop space-y-2.5">
              <h3 class="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                {{ currentFact.title }}
              </h3>
              <p class="text-sm leading-relaxed text-[var(--text-secondary)]">
                {{ currentFact.body }}
              </p>
              <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-amber-300">
                {{ currentFact.codeHint }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Bottom CTA Banner -->
      <section class="rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-[var(--bg-surface)] to-indigo-500/10 p-7 sm:p-10 text-center space-y-4">
        <h2 class="text-2xl sm:text-3xl font-semibold tracking-tight">
          Ready to retire mental timezone arithmetic?
        </h2>
        <p class="mx-auto max-w-xl text-sm sm:text-base text-[var(--text-secondary)]">
          Open your personal world clock workspace—your detected timezone and starter clocks are already waiting.
        </p>
        <div class="pt-1">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
            @click="emit('open-dashboard')"
          >
            <span>Open World Clock</span>
            <ArrowRight class="h-4 w-4" />
          </button>
        </div>
      </section>
    </main>

    <footer class="relative z-10 border-t border-[var(--border-subtle)] py-5">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 space-y-3">
        <FooterQuickLinks
          :links="quickLinks"
          @add-link="emit('add-quick-link', $event)"
          @remove-link="emit('remove-quick-link', $event)"
        />
        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
          <span class="font-mono font-medium text-[var(--text-secondary)]">taim · world clock & meeting converter</span>
          <span>IANA tzdata compliant · 100% browser-local persistence</span>
        </div>
      </div>
    </footer>
  </div>
</template>