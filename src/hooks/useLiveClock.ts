import { useEffect, useMemo, useState } from 'react';
import { DayName, PadelTimeSlot, ScheduleSession } from '../data/campusData';

const FULL_DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type WeekDayName = (typeof FULL_DAY_NAMES)[number];

const DAY_INDEX: Record<WeekDayName, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

export function parseTimeToMinutes(timeLabel: string): number {
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatLiveTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatLiveSubmissionStamp(date: Date = new Date()): string {
  const shortDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `Submitted · ${shortDate}, ${formatLiveTime(date)}`;
}

export interface LiveClockState {
  now: Date;
  dayName: WeekDayName;
  shortDate: string;
  fullDate: string;
  timeLabel: string;
  dateTimeLabel: string;
}

export function useLiveClock(): LiveClockState {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    // Sync to the next exact minute boundary, then tick every 60s
    let intervalId: number | undefined;
    const current = new Date();
    const msUntilNextMinute = (60 - current.getSeconds()) * 1000 - current.getMilliseconds() + 50;

    const timeoutId = window.setTimeout(() => {
      setNow(new Date());
      intervalId = window.setInterval(() => {
        setNow(new Date());
      }, 60_000);
    }, Math.max(250, msUntilNextMinute));

    const handleVisibility = () => {
      if (!document.hidden) {
        setNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return useMemo(() => {
    const dayName = FULL_DAY_NAMES[now.getDay()];
    const shortDate = formatShortDate(now);
    const fullDate = formatFullDate(now);
    const timeLabel = formatLiveTime(now);
    return {
      now,
      dayName,
      shortDate,
      fullDate,
      timeLabel,
      dateTimeLabel: `${shortDate} • ${timeLabel}`,
    };
  }, [now]);
}

export interface NextLectureInfo {
  session: ScheduleSession;
  isLive: boolean;
  dayBadge: string;
}

export function getNextUpcomingLecture(
  sessions: ScheduleSession[],
  now: Date
): NextLectureInfo | null {
  if (sessions.length === 0) return null;

  const todayIdx = now.getDay();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const sortedByDay = (dayIdx: number) =>
    sessions
      .filter((s) => DAY_INDEX[s.day as WeekDayName] === dayIdx)
      .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));

  // 1. Check if a session is happening right now today
  const todaySessions = sortedByDay(todayIdx);
  const liveSession = todaySessions.find((s) => {
    const start = parseTimeToMinutes(s.startTime);
    const end = parseTimeToMinutes(s.endTime);
    return nowMinutes >= start && nowMinutes < end;
  });

  if (liveSession) {
    return {
      session: liveSession,
      isLive: true,
      dayBadge: 'Now',
    };
  }

  // 2. Check for the next upcoming session later today
  const laterToday = todaySessions.find((s) => parseTimeToMinutes(s.startTime) > nowMinutes);
  if (laterToday) {
    return {
      session: laterToday,
      isLive: false,
      dayBadge: 'Today',
    };
  }

  // 3. Walk forward day-by-day for the next scheduled academic day
  for (let offset = 1; offset <= 7; offset += 1) {
    const targetIdx = (todayIdx + offset) % 7;
    const daySessions = sortedByDay(targetIdx);
    if (daySessions.length > 0) {
      return {
        session: daySessions[0],
        isLive: false,
        dayBadge: offset === 1 ? 'Tomorrow' : daySessions[0].day,
      };
    }
  }

  return {
    session: sessions[0],
    isLive: false,
    dayBadge: sessions[0].day,
  };
}

export function isSessionLiveNow(session: ScheduleSession, now: Date): boolean {
  const todayName = FULL_DAY_NAMES[now.getDay()];
  if (session.day !== (todayName as DayName)) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const start = parseTimeToMinutes(session.startTime);
  const end = parseTimeToMinutes(session.endTime);
  return nowMinutes >= start && nowMinutes < end;
}

export function isCurrentPadelSlot(slot: PadelTimeSlot, now: Date): boolean {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const slotStart = slot.hour24 * 60 + slot.minute;
  return nowMinutes >= slotStart && nowMinutes < slotStart + 15;
}
