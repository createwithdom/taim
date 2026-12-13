import { describe, expect, it } from 'vitest'
import {
  buildClockSnapshot,
  classifyHour,
  convertMeetingTime,
  isValidIanaZone,
  resolveSafeZone,
} from '../services/timeEngine'

describe('timeEngine — DST & timezone conversion accuracy', () => {
  it('converts Nairobi to London differently in summer (BST) vs winter (GMT)', () => {
    // July 10: Nairobi is UTC+3, London is BST (UTC+1) -> 2h difference
    const summer = convertMeetingTime({
      sourceZone: 'Africa/Nairobi',
      sourceLabel: 'Nairobi',
      destinationZone: 'Europe/London',
      destinationLabel: 'London',
      dateIso: '2026-07-10',
      time24: '10:00',
    })

    expect(summer).not.toBeNull()
    expect(summer?.sourceTimeFormatted).toBe('10:00 AM')
    expect(summer?.destinationTimeFormatted).toBe('8:00 AM')
    expect(summer?.relativeDay).toBe('Today')

    // December 10: Nairobi is UTC+3, London is GMT (UTC+0) -> 3h difference
    const winter = convertMeetingTime({
      sourceZone: 'Africa/Nairobi',
      sourceLabel: 'Nairobi',
      destinationZone: 'Europe/London',
      destinationLabel: 'London',
      dateIso: '2026-12-10',
      time24: '10:00',
    })

    expect(winter).not.toBeNull()
    expect(winter?.sourceTimeFormatted).toBe('10:00 AM')
    expect(winter?.destinationTimeFormatted).toBe('7:00 AM')
    expect(winter?.relativeDay).toBe('Today')
  })

  it('handles day rollovers into Tomorrow and Yesterday cleanly', () => {
    // Late evening in Tokyo (UTC+9) -> earlier same day / previous day in Amsterdam
    const nextDay = convertMeetingTime({
      sourceZone: 'Europe/Amsterdam',
      sourceLabel: 'Amsterdam',
      destinationZone: 'Asia/Tokyo',
      destinationLabel: 'Tokyo',
      dateIso: '2026-12-13',
      time24: '20:00',
    })

    expect(nextDay).not.toBeNull()
    expect(nextDay?.relativeDay).toBe('Tomorrow')
    expect(nextDay?.destinationTimeFormatted).toBe('4:00 AM')

    const prevDay = convertMeetingTime({
      sourceZone: 'Asia/Tokyo',
      sourceLabel: 'Tokyo',
      destinationZone: 'America/Los_Angeles',
      destinationLabel: 'Los Angeles',
      dateIso: '2026-12-14',
      time24: '06:00',
    })

    expect(prevDay).not.toBeNull()
    expect(prevDay?.relativeDay).toBe('Yesterday')
    expect(prevDay?.destinationTimeFormatted).toBe('1:00 PM')
  })

  it('handles leap day (Feb 29, 2028) accurately', () => {
    const leapResult = convertMeetingTime({
      sourceZone: 'Africa/Nairobi',
      sourceLabel: 'Nairobi',
      destinationZone: 'America/New_York',
      destinationLabel: 'New York',
      dateIso: '2028-02-29',
      time24: '15:00',
    })

    expect(leapResult).not.toBeNull()
    expect(leapResult?.sourceDateFormatted).toContain('Feb 29, 2028')
    expect(leapResult?.destinationDateFormatted).toContain('Feb 29, 2028')
    expect(leapResult?.destinationTimeFormatted).toBe('7:00 AM')
  })

  it('detects non-existent wall times during DST spring-forward', () => {
    // Europe/London springs forward on last Sunday of March: 2026-03-29 at 01:00 -> 02:00
    const springGap = convertMeetingTime({
      sourceZone: 'Europe/London',
      sourceLabel: 'London',
      destinationZone: 'Africa/Nairobi',
      destinationLabel: 'Nairobi',
      dateIso: '2026-03-29',
      time24: '01:30',
    })

    expect(springGap).not.toBeNull()
    expect(springGap?.dstNotice?.type).toBe('gap')
    expect(springGap?.sourceTimeFormatted).toBe('2:30 AM')
  })

  it('classifies business hours, daytime, and nighttime accurately', () => {
    expect(classifyHour(10)).toEqual({ period: 'business', isBusinessHours: true })
    expect(classifyHour(18)).toEqual({ period: 'daytime', isBusinessHours: false })
    expect(classifyHour(23)).toEqual({ period: 'night', isBusinessHours: false })
  })

  it('validates IANA zones and computes relative clock offset differences', () => {
    expect(isValidIanaZone('Africa/Nairobi')).toBe(true)
    expect(isValidIanaZone('Mars/Olympus_Mons')).toBe(false)
    expect(resolveSafeZone('Invalid/Zone')).toBeTruthy()

    // Fixed timestamp: 2026-06-15T12:00:00Z -> Nairobi is 15:00 (+3h), Lagos is 13:00 (+1h)
    const fixedMillis = Date.UTC(2026, 5, 15, 12, 0, 0)
    const lagosSnap = buildClockSnapshot('Africa/Lagos', 'Africa/Nairobi', fixedMillis, {
      use24Hour: false,
      showSeconds: false,
    })

    expect(lagosSnap.timeFormatted).toBe('1:00 PM')
    expect(lagosSnap.relativeOffsetLabel).toBe('-2h')
    expect(lagosSnap.isBusinessHours).toBe(true)
  })
})