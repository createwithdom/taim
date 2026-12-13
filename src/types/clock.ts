export type DayPeriod = 'night' | 'business' | 'daytime'

export type RelativeDayLabel = 'Yesterday' | 'Today' | 'Tomorrow'

export type ThemeMode = 'dark' | 'light'

export interface LocationCatalogItem {
  id: string
  city: string
  country: string
  ianaZone: string
  aliases?: string[]
  region?: string
}

export interface SavedLocation {
  id: string
  ianaZone: string
  city: string
  country: string
  customLabel?: string
}

export interface UserPreferences {
  version: number
  hasVisitedDashboard: boolean
  primaryZone: string
  primaryLabel?: string
  savedLocations: SavedLocation[]
  theme: ThemeMode
  showSeconds: boolean
  use24Hour: boolean
  quickLinks: QuickLink[];
}

export interface ClockSnapshot {
  ianaZone: string
  timeFormatted: string
  dateFormatted: string
  abbreviation: string
  offsetLabel: string
  offsetMinutesDiff: number
  relativeOffsetLabel: string
  relativeDay: RelativeDayLabel
  period: DayPeriod
  isBusinessHours: boolean
  isoDate: string
}

export interface DstNotice {
  type: 'gap' | 'ambiguous'
  message: string
}

export interface MeetingConversionInput {
  sourceZone: string
  sourceLabel: string
  destinationZone: string
  destinationLabel: string
  /** ISO date string in YYYY-MM-DD format */
  dateIso: string
  /** 24-hour time string in HH:mm format */
  time24: string
  use24Hour?: boolean
}

export interface MeetingConversionResult {
  sourceZone: string
  sourceLabel: string
  sourceTimeFormatted: string
  sourceDateFormatted: string
  sourceAbbreviation: string
  destinationZone: string
  destinationLabel: string
  destinationTimeFormatted: string
  destinationDateFormatted: string
  destinationAbbreviation: string
  relativeDay: RelativeDayLabel
  offsetDifferenceSummary: string
  shareText: string
  dstNotice?: DstNotice
}
export interface QuickLink {
  id: string;
  label: string;
  url: string;
}
