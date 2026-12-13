import { DateTime, IANAZone } from 'luxon'
import type {
  ClockSnapshot,
  DayPeriod,
  DstNotice,
  MeetingConversionInput,
  MeetingConversionResult,
  RelativeDayLabel,
} from '../types/clock'

const BUSINESS_START_HOUR = 9
const BUSINESS_END_HOUR = 17
const DAYTIME_START_HOUR = 6
const DAYTIME_END_HOUR = 20

export function isValidIanaZone(zone: string): boolean {
  if (!zone || typeof zone !== 'string') return false
  return IANAZone.isValidZone(zone) && new IANAZone(zone).isValid
}

export function detectBrowserTimeZone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (detected && isValidIanaZone(detected)) {
      return DateTime.local().setZone(detected).zoneName ?? detected
    }
  } catch {
    // Fall back safely when Intl resolution is restricted
  }

  const fallback = DateTime.local().zoneName
  return fallback && isValidIanaZone(fallback) ? fallback : 'UTC'
}

export function resolveSafeZone(zone: string): string {
  return isValidIanaZone(zone) ? zone : detectBrowserTimeZone()
}

export function classifyHour(hour: number): {
  period: DayPeriod
  isBusinessHours: boolean
} {
  if (hour >= BUSINESS_START_HOUR && hour < BUSINESS_END_HOUR) {
    return { period: 'business', isBusinessHours: true }
  }
  if (hour >= DAYTIME_START_HOUR && hour < DAYTIME_END_HOUR) {
    return { period: 'daytime', isBusinessHours: false }
  }
  return { period: 'night', isBusinessHours: false }
}

export function computeRelativeDay(
  targetDt: DateTime,
  referenceDt: DateTime,
): RelativeDayLabel {
  const targetIso = targetDt.toISODate()
  const refIso = referenceDt.toISODate()

  if (targetIso && refIso) {
    const targetDay = DateTime.fromISO(targetIso, { zone: 'utc' })
    const refDay = DateTime.fromISO(refIso, { zone: 'utc' })
    const diffDays = Math.round(targetDay.diff(refDay, 'days').days)

    if (diffDays <= -1) return 'Yesterday'
    if (diffDays >= 1) return 'Tomorrow'
    return 'Today'
  }

  return 'Today'
}

export function formatOffsetMinutes(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '-'
  const absMinutes = Math.abs(minutes)
  const hours = Math.floor(absMinutes / 60)
  const mins = absMinutes % 60

  if (mins === 0) {
    return `UTC${sign}${hours}`
  }
  return `UTC${sign}${hours}:${String(mins).padStart(2, '0')}`
}

export function formatRelativeDiff(diffMinutes: number): string {
  if (diffMinutes === 0) return 'Same time'
  const sign = diffMinutes > 0 ? '+' : '-'
  const absMinutes = Math.abs(diffMinutes)
  const hours = Math.floor(absMinutes / 60)
  const mins = absMinutes % 60

  if (mins === 0) {
    return `${sign}${hours}h`
  }
  return `${sign}${hours}h ${mins}m`
}

export function buildClockSnapshot(
  targetZone: string,
  primaryZone: string,
  nowMillis: number,
  options: { use24Hour?: boolean; showSeconds?: boolean } = {},
): ClockSnapshot {
  const safeTargetZone = resolveSafeZone(targetZone)
  const safePrimaryZone = resolveSafeZone(primaryZone)
  const use24Hour = options.use24Hour ?? false
  const showSeconds = options.showSeconds ?? true

  const targetDt = DateTime.fromMillis(nowMillis, { zone: safeTargetZone })
  const primaryDt = DateTime.fromMillis(nowMillis, { zone: safePrimaryZone })

  const timePattern = use24Hour
    ? showSeconds
      ? 'HH:mm:ss'
      : 'HH:mm'
    : showSeconds
      ? 'h:mm:ss a'
      : 'h:mm a'

  const { period, isBusinessHours } = classifyHour(targetDt.hour)
  const offsetMinutesDiff = targetDt.offset - primaryDt.offset

  return {
    ianaZone: safeTargetZone,
    timeFormatted: targetDt.toFormat(timePattern),
    dateFormatted: targetDt.toFormat('ccc, MMM d'),
    abbreviation: targetDt.offsetNameShort || formatOffsetMinutes(targetDt.offset),
    offsetLabel: formatOffsetMinutes(targetDt.offset),
    offsetMinutesDiff,
    relativeOffsetLabel: formatRelativeDiff(offsetMinutesDiff),
    relativeDay: computeRelativeDay(targetDt, primaryDt),
    period,
    isBusinessHours,
    isoDate: targetDt.toISODate() ?? '',
  }
}

function parseDateAndTime(dateIso: string, time24: string): {
  year: number
  month: number
  day: number
  hour: number
  minute: number
} | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim())
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(time24.trim())
  if (!dateMatch || !timeMatch) return null

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const hour = Number(timeMatch[1])
  const minute = Number(timeMatch[2])

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null
  }

  return { year, month, day, hour, minute }
}

function inspectDstTransition(
  zone: string,
  parts: { year: number; month: number; day: number; hour: number; minute: number },
  resolvedDt: DateTime,
): DstNotice | undefined {
  const sameWallClock =
    resolvedDt.year === parts.year &&
    resolvedDt.month === parts.month &&
    resolvedDt.day === parts.day &&
    resolvedDt.hour === parts.hour &&
    resolvedDt.minute === parts.minute

  // Spring-forward gap: requested wall time did not exist and shifted forward
  if (!sameWallClock && resolvedDt.isValid) {
    return {
      type: 'gap',
      message: `${formatSimpleTime(parts.hour, parts.minute)} does not exist in ${zone} on this date due to a Daylight Saving jump; adjusted to ${resolvedDt.toFormat('h:mm a')}.`,
    }
  }

  // Fall-back ambiguity check: test 1 minute before and 1 minute after at same wall clock
  const probeBefore = DateTime.fromObject(
    { ...parts, second: 0 },
    { zone },
  ).minus({ minutes: 1 })
  const probeAfter = DateTime.fromObject(
    { ...parts, second: 0 },
    { zone },
  ).plus({ minutes: 1 })

  if (
    resolvedDt.offset !== probeBefore.offset ||
    resolvedDt.offset !== probeAfter.offset
  ) {
    return {
      type: 'ambiguous',
      message: `${resolvedDt.toFormat('h:mm a')} occurs twice in ${zone} during a Daylight Saving fall-back transition; showing the earlier occurrence.`,
    }
  }

  return undefined
}

function formatSimpleTime(hour: number, minute: number): string {
  const sample = DateTime.fromObject({ hour, minute }, { zone: 'UTC' })
  return sample.toFormat('h:mm a')
}

export function convertMeetingTime(
  input: MeetingConversionInput,
): MeetingConversionResult | null {
  const parsed = parseDateAndTime(input.dateIso, input.time24)
  if (!parsed) return null

  const sourceZone = resolveSafeZone(input.sourceZone)
  const destinationZone = resolveSafeZone(input.destinationZone)
  const use24Hour = input.use24Hour ?? false

  const sourceDt = DateTime.fromObject(
    {
      year: parsed.year,
      month: parsed.month,
      day: parsed.day,
      hour: parsed.hour,
      minute: parsed.minute,
      second: 0,
      millisecond: 0,
    },
    { zone: sourceZone },
  )

  if (!sourceDt.isValid) return null

  const destinationDt = sourceDt.setZone(destinationZone)
  const dstNotice = inspectDstTransition(sourceZone, parsed, sourceDt)

  const timePattern = use24Hour ? 'HH:mm' : 'h:mm a'
  const datePattern = 'ccc, MMM d, yyyy'

  const sourceTimeFormatted = sourceDt.toFormat(timePattern)
  const sourceDateFormatted = sourceDt.toFormat(datePattern)
  const sourceAbbreviation =
    sourceDt.offsetNameShort || formatOffsetMinutes(sourceDt.offset)

  const destinationTimeFormatted = destinationDt.toFormat(timePattern)
  const destinationDateFormatted = destinationDt.toFormat(datePattern)
  const destinationAbbreviation =
    destinationDt.offsetNameShort || formatOffsetMinutes(destinationDt.offset)

  const relativeDay = computeRelativeDay(destinationDt, sourceDt)
  const diffMinutes = destinationDt.offset - sourceDt.offset
  const offsetDifferenceSummary =
    diffMinutes === 0
      ? 'Same local time (0h difference)'
      : `${destinationLabelWithZone(input.destinationLabel, destinationAbbreviation)} is ${formatRelativeDiff(diffMinutes)} vs ${input.sourceLabel}`

  const dayNote =
    relativeDay === 'Today' ? '' : ` (${relativeDay} in ${input.destinationLabel})`

  const shareText = [
    `Meeting: ${input.sourceLabel} ${sourceTimeFormatted} (${sourceDateFormatted})`,
    `→ ${input.destinationLabel}: ${destinationTimeFormatted} (${destinationDateFormatted})${dayNote}`,
  ].join('\n')

  return {
    sourceZone,
    sourceLabel: input.sourceLabel,
    sourceTimeFormatted,
    sourceDateFormatted,
    sourceAbbreviation,
    destinationZone,
    destinationLabel: input.destinationLabel,
    destinationTimeFormatted,
    destinationDateFormatted,
    destinationAbbreviation,
    relativeDay,
    offsetDifferenceSummary,
    shareText,
    dstNotice,
  }
}

function destinationLabelWithZone(label: string, abbr: string): string {
  return abbr ? `${label} (${abbr})` : label
}