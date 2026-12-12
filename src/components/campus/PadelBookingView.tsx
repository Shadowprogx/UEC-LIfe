import { Dispatch, SetStateAction, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  IdCard,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import {
  PADEL_COURTS,
  PADEL_SLOTS,
  PadelReservation,
  PadelTimeSlot,
} from '../../data/campusData';
import { useTheme } from '../../context/ThemeContext';
import { isCurrentPadelSlot } from '../../hooks/useLiveClock';

export interface PadelBookingViewProps {
  studentId: string;
  reservations: Record<string, PadelReservation>;
  activeBookingKey: string | null;
  onChangeReservations: Dispatch<SetStateAction<Record<string, PadelReservation>>>;
  onChangeActiveBookingKey: Dispatch<SetStateAction<string | null>>;
  onBack: () => void;
}

const SESSION_DURATION_SECONDS = 15 * 60; // 15-minute sessions

const PERIOD_TABS = [
  { id: 'All', label: 'All Times' },
  { id: 'Morning', label: '9 AM – 12 PM' },
  { id: 'Afternoon', label: '12 PM – 3 PM' },
  { id: 'Late', label: '3 PM – 5 PM' },
] as const;

function getCurrentQuarterClockSeconds(): number {
  const now = new Date();
  const elapsedInQuarter = (now.getMinutes() % 15) * 60 + now.getSeconds();
  const remaining = SESSION_DURATION_SECONDS - elapsedInQuarter;
  return remaining > 0 ? remaining : SESSION_DURATION_SECONDS;
}

function getEffectiveRemaining(res: PadelReservation, nowMs: number): number {
  if (res.status === 'Completed') return 0;
  if (res.status === 'Active' && res.timerEndsAt) {
    return Math.max(0, Math.ceil((res.timerEndsAt - nowMs) / 1000));
  }
  return res.remainingSeconds;
}

function formatTimerMMSS(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PadelBookingView({
  studentId,
  reservations,
  activeBookingKey,
  onChangeReservations,
  onChangeActiveBookingKey,
  onBack,
}: PadelBookingViewProps) {
  const { isDark } = useTheme();
  const [slotTab, setSlotTab] = useState<'available' | 'booked'>('available');
  const [periodFilter, setPeriodFilter] = useState<'All' | 'Morning' | 'Afternoon' | 'Late'>('All');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [liveNotice, setLiveNotice] = useState<string | null>(null);

  // Full-screen booking / detail page state
  const [selectedSlot, setSelectedSlot] = useState<PadelTimeSlot | null>(null);
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(4);
  const [playerIds, setPlayerIds] = useState<string[]>([studentId, '', '', '']);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});

  const courtObj = PADEL_COURTS[0];
  const minIdLength = studentId && studentId.length < 6 ? Math.max(3, studentId.length) : 6;

  // Live 1s tick driving both the court clock and active timestamp-based session countdown
  useEffect(() => {
    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      if (activeBookingKey) {
        onChangeReservations((prev) => {
          const target = prev[activeBookingKey];
          if (!target || target.status !== 'Active' || !target.timerEndsAt) {
            return prev;
          }
          const left = Math.max(0, Math.ceil((target.timerEndsAt - currentNow) / 1000));
          if (left === 0) {
            return {
              ...prev,
              [activeBookingKey]: {
                ...target,
                status: 'Completed',
                remainingSeconds: 0,
                timerEndsAt: undefined,
              },
            };
          }
          return prev;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeBookingKey, onChangeReservations]);

  const showNotice = (msg: string) => {
    setLiveNotice(msg);
    window.setTimeout(() => {
      setLiveNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const activeReservation = activeBookingKey ? reservations[activeBookingKey] : undefined;

  const availableSlotsAll = useMemo(
    () => PADEL_SLOTS.filter((slot) => !reservations[slot.id]),
    [reservations]
  );

  const bookedSessionsAll = useMemo(
    () =>
      PADEL_SLOTS.map((slot) => reservations[slot.id]).filter(
        (res): res is PadelReservation => Boolean(res)
      ),
    [reservations]
  );

  const filteredAvailableSlots = useMemo(
    () =>
      periodFilter === 'All'
        ? availableSlotsAll
        : availableSlotsAll.filter((slot) => slot.period === periodFilter),
    [availableSlotsAll, periodFilter]
  );

  const remainingSeconds = activeReservation
    ? getEffectiveRemaining(activeReservation, nowMs)
    : getCurrentQuarterClockSeconds();

  // Circular SVG geometry
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  const progress = remainingSeconds / SESSION_DURATION_SECONDS;
  const strokeDashoffset = circumference * (1 - progress);

  const ringStrokeColor =
    activeReservation?.status === 'Completed'
      ? 'var(--status-border)'
      : activeReservation && remainingSeconds > 0 && remainingSeconds <= 120
        ? '#D97706'
        : 'var(--timer-ring)';

  const openSlotPage = (slot: PadelTimeSlot) => {
    const existing = reservations[slot.id];
    setSelectedSlot(slot);
    setFormError(null);
    setFieldErrors({});
    if (existing && !existing.isOtherGroup) {
      setIsEditingExisting(false);
      setPlayerCount(existing.playerCount);
      setPlayerIds([...existing.playerIds, '', '', '', ''].slice(0, 4));
    } else {
      setIsEditingExisting(false);
      setPlayerCount(4);
      setPlayerIds([studentId || '', '', '', '']);
    }
  };

  const handlePlayerCountChange = (count: 2 | 3 | 4) => {
    setPlayerCount(count);
    setFormError(null);
    setFieldErrors({});
  };

  const handlePlayerIdChange = (index: number, rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 10);
    setPlayerIds((prev) => {
      const next = prev.map((val, i) => (i === index ? digitsOnly : val));
      const nextErrors: Record<number, string> = {};
      const seen = new Map<string, number>();
      next.slice(0, playerCount).forEach((val, idx) => {
        if (!val) return;
        if (seen.has(val)) {
          nextErrors[idx] = 'Duplicate ID — each player must have a unique ID';
          nextErrors[seen.get(val)!] = 'Duplicate ID — each player must have a unique ID';
        } else {
          seen.set(val, idx);
        }
      });
      setFieldErrors(nextErrors);
      return next;
    });
    setFormError(null);
  };

  const validateAndBuildIds = (): string[] | null => {
    const activeIds = playerIds.slice(0, playerCount).map((id) => id.trim());
    const errors: Record<number, string> = {};

    activeIds.forEach((id, idx) => {
      if (!id) {
        errors[idx] = `Enter Player ${idx + 1} University ID`;
      } else if (id.length < minIdLength) {
        errors[idx] = `ID must be at least ${minIdLength} digits`;
      }
    });

    const seen = new Map<string, number>();
    activeIds.forEach((id, idx) => {
      if (!id) return;
      if (seen.has(id)) {
        errors[idx] = 'Duplicate ID — each player must have a unique ID';
        errors[seen.get(id)!] = 'Duplicate ID — each player must have a unique ID';
      } else {
        seen.set(id, idx);
      }
    });

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(`Please enter ${playerCount} valid unique University IDs.`);
      return null;
    }

    return activeIds;
  };

  const handleSaveBooking = (startTimerImmediately: boolean) => {
    if (!selectedSlot) return;
    const validIds = validateAndBuildIds();
    if (!validIds) return;

    const key = selectedSlot.id;
    const prevExisting = reservations[key];
    const now = Date.now();

    onChangeReservations((prev) => {
      const updated = { ...prev };

      if (startTimerImmediately) {
        Object.keys(updated).forEach((k) => {
          const item = updated[k];
          if (k !== key && item.status === 'Active') {
            updated[k] = {
              ...item,
              status: 'Paused',
              remainingSeconds: getEffectiveRemaining(item, now),
              timerEndsAt: undefined,
            };
          }
        });
      }

      const initialRemaining =
        prevExisting && isEditingExisting
          ? getEffectiveRemaining(prevExisting, now) || SESSION_DURATION_SECONDS
          : SESSION_DURATION_SECONDS;

      updated[key] = {
        key,
        courtName: courtObj.name,
        slot: selectedSlot,
        playerCount,
        playerIds: validIds,
        status: startTimerImmediately
          ? 'Active'
          : isEditingExisting && prevExisting
            ? prevExisting.status
            : 'Booked',
        remainingSeconds: initialRemaining,
        timerEndsAt: startTimerImmediately ? now + initialRemaining * 1000 : undefined,
      };
      return updated;
    });

    if (startTimerImmediately) {
      onChangeActiveBookingKey(key);
    }

    showNotice(
      isEditingExisting
        ? `${selectedSlot.startLabel} player list updated`
        : `${selectedSlot.startLabel} booked (${playerCount} players)`
    );
    setIsEditingExisting(false);
    setSelectedSlot(null);
  };

  const handleStartOrResumeSession = (key: string) => {
    const now = Date.now();
    onChangeReservations((prev) => {
      const target = prev[key];
      if (!target || target.isOtherGroup) return prev;

      const updated = { ...prev };
      Object.keys(updated).forEach((k) => {
        if (k !== key && updated[k].status === 'Active') {
          updated[k] = {
            ...updated[k],
            status: 'Paused',
            remainingSeconds: getEffectiveRemaining(updated[k], now),
            timerEndsAt: undefined,
          };
        }
      });

      const baseSeconds =
        target.status === 'Completed' || target.remainingSeconds <= 0
          ? SESSION_DURATION_SECONDS
          : target.remainingSeconds;

      updated[key] = {
        ...target,
        status: 'Active',
        remainingSeconds: baseSeconds,
        timerEndsAt: now + baseSeconds * 1000,
      };
      return updated;
    });
    onChangeActiveBookingKey(key);
  };

  const handlePauseSession = (key: string) => {
    const now = Date.now();
    onChangeReservations((prev) => {
      const target = prev[key];
      if (!target || target.status !== 'Active') return prev;
      return {
        ...prev,
        [key]: {
          ...target,
          status: 'Paused',
          remainingSeconds: getEffectiveRemaining(target, now),
          timerEndsAt: undefined,
        },
      };
    });
  };

  const handleResetSessionTimer = (key: string) => {
    onChangeReservations((prev) => {
      const target = prev[key];
      if (!target) return prev;
      return {
        ...prev,
        [key]: {
          ...target,
          status: 'Booked',
          remainingSeconds: SESSION_DURATION_SECONDS,
          timerEndsAt: undefined,
        },
      };
    });
  };

  const handleCancelBooking = (key: string) => {
    const cancelledSlot = reservations[key]?.slot;
    onChangeReservations((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (activeBookingKey === key) {
      onChangeActiveBookingKey(null);
    }
    if (cancelledSlot) {
      showNotice(`${cancelledSlot.startLabel} is now back in Available Slots`);
    }
    setIsEditingExisting(false);
    setSelectedSlot(null);
  };

  const selectedBooking = selectedSlot ? reservations[selectedSlot.id] : undefined;
  const studentIdAlreadyUsed = playerIds.slice(0, playerCount).includes(studentId);
  const validEnteredCount = playerIds
    .slice(0, playerCount)
    .filter((id, idx) => id.trim().length >= minIdLength && !fieldErrors[idx]).length;
  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);

  return selectedSlot ? (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Full-Page Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsEditingExisting(false);
              setSelectedSlot(null);
            }}
            aria-label="Back to Padel Slots"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-serif font-bold text-[19.5px] text-[var(--text-primary)] leading-tight">
              {selectedBooking?.isOtherGroup
                ? 'Booked by Players'
                : selectedBooking && !isEditingExisting
                  ? 'Session Details'
                  : isEditingExisting
                    ? 'Edit Players'
                    : 'Register Players'}
            </h1>
          </div>
        </div>
      </div>

      <div className="px-5 space-y-5">
        {/* Selected Session Summary Banner */}
        <div
          className="rounded-[20px] p-4 flex items-center justify-between gap-3"
          style={{
            backgroundColor: isDark ? '#3A3E4A' : '#E2E4E9',
            border: isDark
              ? '1px solid rgba(255, 255, 255, 0.16)'
              : '1px solid #C6CAD3',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <h2 className="font-serif font-bold text-[19px] text-[var(--text-primary)] tabular-nums">
              {selectedSlot.startLabel} – {selectedSlot.endLabel}
            </h2>
          </div>
          <div
            className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-accent)',
            }}
          >
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {selectedBooking?.isOtherGroup ? (
          /* Booked by another group */
          <div className="space-y-4">
            <div
              className="rounded-[20px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[var(--text-accent)] font-sans font-bold text-[13.5px]">
                  <Lock className="w-4 h-4" />
                  <span>Booked ({selectedBooking.playerCount} Players)</span>
                </div>
                <span className="text-[11px] font-sans text-[var(--text-secondary)]">
                  Occupied
                </span>
              </div>

              <div className="space-y-2">
                {selectedBooking.playerIds.map((pid, idx) => (
                  <div
                    key={`${pid}-${idx}`}
                    className="rounded-[12px] px-4 py-2.5 flex items-center justify-between"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-[12px] font-sans text-[var(--text-secondary)]">
                      Player {idx + 1}
                    </span>
                    <span className="text-[13px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                      ID: {pid}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedSlot(null)}
              className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              Back to Slots
            </button>
          </div>
        ) : selectedBooking && !isEditingExisting ? (
          /* User's Booked Session Full-Page Summary */
          <div className="space-y-4">
            <div
              className="rounded-[20px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--status-bg)',
                border: '1px solid var(--status-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="flex items-center gap-2 font-sans font-bold text-[13.5px]"
                  style={{ color: 'var(--status-text)' }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {selectedBooking.status} ({selectedBooking.playerCount} Players)
                  </span>
                </div>
                <span className="text-[12px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                  {formatTimerMMSS(getEffectiveRemaining(selectedBooking, nowMs))}
                </span>
              </div>

              <div className="space-y-2.5">
                {selectedBooking.playerIds.map((pid, idx) => (
                  <div
                    key={`${pid}-${idx}`}
                    className="rounded-[14px] px-4 py-3 flex items-center justify-between"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <span className="text-[12px] font-sans font-medium text-[var(--text-secondary)]">
                      Player {idx + 1}
                      {pid === studentId ? ' (You)' : ''}
                    </span>
                    <span className="text-[13px] font-sans font-bold text-[var(--text-accent)] tabular-nums">
                      ID: {pid}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Timer + Edit + Cancel actions */}
            <div className="space-y-2.5">
              {selectedBooking.status === 'Active' ? (
                <button
                  type="button"
                  onClick={() => {
                    handlePauseSession(selectedBooking.key);
                    setSelectedSlot(null);
                  }}
                  className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause Session Timer</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    handleStartOrResumeSession(selectedBooking.key);
                    setSelectedSlot(null);
                  }}
                  className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <Play className="w-4 h-4" />
                  <span>
                    {selectedBooking.status === 'Paused'
                      ? 'Resume Timer'
                      : selectedBooking.status === 'Completed'
                        ? 'Restart 15:00 Timer'
                        : 'Start 15:00 Timer'}
                  </span>
                </button>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPlayerCount(selectedBooking.playerCount);
                    setPlayerIds(
                      [...selectedBooking.playerIds, '', '', '', ''].slice(0, 4)
                    );
                    setIsEditingExisting(true);
                  }}
                  className="flex-1 h-[44px] rounded-[12px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Edit3 className="w-4 h-4 text-[var(--text-accent)]" />
                  <span>Edit Players</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCancelBooking(selectedBooking.key)}
                  className="h-[44px] px-4 rounded-[12px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                    color: 'var(--status-danger-text)',
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Step 1: Player Count (2, 3, 4) + Step 2: Required University IDs */
          <div className="space-y-5">
            {/* Select 2, 3, or 4 Players */}
            <div className="space-y-2.5">
              <label className="block text-[11px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
                How many players? (2, 3, or 4)
              </label>
              <div className="grid grid-cols-3 gap-3">
                {([2, 3, 4] as const).map((count) => {
                  const selected = playerCount === count;
                  const label =
                    count === 2 ? 'Singles' : count === 3 ? '3-Player' : 'Doubles';
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handlePlayerCountChange(count)}
                      className="rounded-[16px] py-3 px-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                      style={
                        selected
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                              boxShadow: 'var(--shadow-card)',
                            }
                          : {
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                            }
                      }
                    >
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        <span className="font-serif font-bold text-[18px] tabular-nums">
                          {count}
                        </span>
                      </div>
                      <span className="text-[10.5px] font-sans font-semibold opacity-80">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Required University ID for each player */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
                  Required University IDs
                </label>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                  {validEnteredCount} / {playerCount} Ready
                </span>
              </div>

              <div className="space-y-3">
                {Array.from({ length: playerCount }, (_, idx) => {
                  const val = (playerIds[idx] ?? '').trim();
                  const error = fieldErrors[idx];
                  const isRowValid = val.length >= minIdLength && !error;
                  const canFillMyId = Boolean(studentId && !val && !studentIdAlreadyUsed);

                  return (
                    <div key={idx} className="space-y-1">
                      <div
                        className="h-[48px] rounded-[14px] px-4 flex items-center gap-3 border transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-input)',
                          borderColor: error
                            ? 'var(--status-danger-border)'
                            : isRowValid
                              ? 'var(--status-border)'
                              : 'var(--border-color)',
                        }}
                      >
                        <IdCard className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                        <span className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)] shrink-0">
                          P{idx + 1}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={playerIds[idx] ?? ''}
                          onChange={(e) => handlePlayerIdChange(idx, e.target.value)}
                          placeholder={`Player ${idx + 1} ID (min ${minIdLength} digits)`}
                          aria-label={`Player ${idx + 1} University ID`}
                          className="flex-1 min-w-0 bg-transparent text-[13px] font-sans font-medium text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none tabular-nums"
                        />
                        {canFillMyId && (
                          <button
                            type="button"
                            onClick={() => handlePlayerIdChange(idx, studentId)}
                            className="text-[11px] font-sans font-semibold px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              color: 'var(--text-accent)',
                            }}
                          >
                            My ID
                          </button>
                        )}
                        {isRowValid && (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            style={{ color: 'var(--status-text)' }}
                          />
                        )}
                      </div>
                      {error && (
                        <p
                          className="text-[11px] font-sans pl-1"
                          style={{ color: 'var(--status-danger-text)' }}
                        >
                          {error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {formError && (
              <p
                className="text-[12px] font-sans font-medium rounded-[12px] px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  border: '1px solid var(--status-danger-border)',
                  color: 'var(--status-danger-text)',
                }}
              >
                {formError}
              </p>
            )}

            {isEditingExisting ? (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditingExisting(false)}
                  className="h-[46px] px-5 rounded-[14px] font-sans font-semibold text-[13px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveBooking(false)}
                  className="flex-1 h-[46px] rounded-[14px] font-sans font-bold text-[13.5px] hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  Save Players ({playerCount})
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleSaveBooking(false)}
                className="w-full h-[46px] rounded-[14px] font-sans font-bold text-[13.5px] flex items-center justify-center hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <span>Book</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  ) : (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
              Padel Court
            </h1>
          </div>
        </div>
      </div>

      <div className="px-5 space-y-5">
        {/* LIVE CIRCULAR SESSION TIMER */}
        <section
          aria-label="Live Session Circular Timer"
          className="rounded-[24px] p-5 flex flex-col items-center text-center relative overflow-hidden"
          style={{
            background: isDark
              ? 'linear-gradient(160deg, rgba(33, 41, 98, 0.90) 0%, rgba(48, 32, 88, 0.92) 100%)'
              : 'var(--bg-card)',
            border: isDark
              ? '1px solid rgba(245, 226, 172, 0.22)'
              : '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="w-full flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent)]">
              <span
                className={`w-2 h-2 rounded-full ${
                  activeReservation?.status === 'Completed'
                    ? 'bg-emerald-500'
                    : activeReservation?.status === 'Paused'
                      ? 'bg-amber-400'
                      : 'bg-emerald-500 animate-pulse'
                }`}
              />
              {activeReservation
                ? activeReservation.status === 'Active'
                  ? 'Active Session'
                  : activeReservation.status === 'Paused'
                    ? 'Session Paused'
                    : activeReservation.status === 'Completed'
                      ? 'Session Completed'
                      : 'Session Ready'
                : 'Live Court Clock'}
            </span>
            <span className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
              {activeReservation
                ? `${activeReservation.slot.startLabel} – ${activeReservation.slot.endLabel}`
                : '09:00 AM – 05:00 PM'}
            </span>
          </div>

          {/* Circular Progress Ring */}
          <div className="relative w-[172px] h-[172px] flex items-center justify-center my-1">
            <svg
              viewBox="0 0 180 180"
              className="w-full h-full -rotate-90"
              style={{
                filter: isDark ? 'drop-shadow(0 0 14px rgba(245, 226, 172, 0.22))' : undefined,
              }}
            >
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="var(--timer-bg)"
                stroke="var(--timer-track)"
                strokeWidth="10"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={ringStrokeColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 0.45s linear, stroke 0.25s ease' }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
              <span className="text-[10px] font-sans font-semibold tracking-[0.12em] uppercase text-[var(--text-accent-muted)]">
                {activeReservation
                  ? `${activeReservation.playerCount} Players`
                  : 'Quarter Slot'}
              </span>
              <span className="mt-0.5 font-serif font-bold text-[32px] leading-none text-[var(--text-primary)] tabular-nums tracking-tight">
                {formatTimerMMSS(remainingSeconds)}
              </span>
              <span className="mt-1.5 text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                {activeReservation?.status === 'Completed' ? 'Time up' : '15:00 min cycle'}
              </span>
            </div>
          </div>

          {activeReservation ? (
            <div
              className="w-full mt-3 pt-3 space-y-3"
              style={{ borderTop: '1px solid var(--border-color)' }}
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {activeReservation.playerIds.map((pid, idx) => (
                  <span
                    key={`${pid}-${idx}`}
                    className="px-2.5 py-1 rounded-lg text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    P{idx + 1}: {pid}
                  </span>
                ))}
              </div>

              {/* Interactive Timer Controls */}
              <div className="flex items-center justify-center gap-2">
                {activeReservation.status === 'Active' ? (
                  <button
                    type="button"
                    onClick={() => handlePauseSession(activeReservation.key)}
                    className="h-[38px] px-4 rounded-full text-[12.5px] font-sans font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pill-inactive-bg)',
                      border: '1px solid var(--pill-inactive-border)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStartOrResumeSession(activeReservation.key)}
                    className="h-[38px] px-4 rounded-full text-[12.5px] font-sans font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {activeReservation.status === 'Completed'
                        ? 'Restart'
                        : activeReservation.status === 'Paused'
                          ? 'Resume'
                          : 'Start Timer'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleResetSessionTimer(activeReservation.key)}
                  aria-label="Reset session timer"
                  className="h-[38px] px-3 rounded-full text-[12px] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* Instant Live Transition Feedback Banner */}
        <AnimatePresence>
          {liveNotice && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="rounded-[14px] px-4 py-2.5 flex items-center justify-between gap-2 text-[11.5px] font-sans font-semibold"
              style={{
                backgroundColor: 'var(--status-bg)',
                border: '1px solid var(--status-border)',
                color: 'var(--status-text)',
              }}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{liveNotice}</span>
              </span>
              {slotTab === 'available' && (
                <button
                  type="button"
                  onClick={() => setSlotTab('booked')}
                  className="underline underline-offset-2 shrink-0 cursor-pointer text-[var(--text-accent)]"
                >
                  View Booked
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* TWO DEDICATED SECTIONS: AVAILABLE SLOTS vs BOOKED BY PEOPLE */}
        <div
          className="grid grid-cols-2 gap-2.5 p-1.5 rounded-[16px]"
          style={{
            backgroundColor: isDark ? 'var(--bg-card)' : 'var(--bg-card-secondary)',
            border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
          }}
        >
          <button
            type="button"
            onClick={() => setSlotTab('available')}
            className="min-h-[42px] px-3 rounded-[12px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            style={
              slotTab === 'available'
                ? {
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                    boxShadow: 'var(--shadow-card)',
                  }
                : {
                    backgroundColor: 'transparent',
                    color: 'var(--text-primary)',
                  }
            }
          >
            <span>Available Slots</span>
          </button>

          <button
            type="button"
            onClick={() => setSlotTab('booked')}
            className="min-h-[42px] px-3 rounded-[12px] text-[12px] font-sans font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            style={
              slotTab === 'booked'
                ? {
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                    boxShadow: 'var(--shadow-card)',
                  }
                : {
                    backgroundColor: 'transparent',
                    color: 'var(--text-primary)',
                  }
            }
          >
            <span>Booked by People</span>
          </button>
        </div>

        {slotTab === 'available' ? (
          /* SECTION 1: AVAILABLE (OPEN) FLASHCARDS */
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12.5px] font-sans font-bold tracking-[0.04em] uppercase text-[var(--text-primary)]">
                Open Flashcards
              </h2>
            </div>

            {/* Period Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {PERIOD_TABS.map((tab) => {
                const active = periodFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPeriodFilter(tab.id)}
                    className="min-h-[36px] px-3 py-1.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                            boxShadow: 'var(--shadow-card)',
                          }
                        : {
                            backgroundColor: 'var(--pill-inactive-bg)',
                            border: '1px solid var(--pill-inactive-border)',
                            color: 'var(--pill-inactive-text)',
                          }
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Live Available Flashcard Grid */}
            {filteredAvailableSlots.length === 0 ? (
              <div
                className="rounded-[18px] p-6 text-center space-y-2"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p className="font-sans font-semibold text-[13.5px] text-[var(--text-primary)]">
                  No open slots left in this period
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredAvailableSlots.map((slot) => {
                  const isLiveSlot = isCurrentPadelSlot(slot, nowDate);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => openSlotPage(slot)}
                      className="group relative text-left rounded-[18px] p-3.5 flex flex-col justify-between min-h-[114px] transition-transform active:scale-[0.97] cursor-pointer"
                      style={{
                        backgroundColor: isDark ? '#3A3E4A' : '#E2E4E9',
                        border: isLiveSlot
                          ? '1.5px solid #22C55E'
                          : isDark
                            ? '1px solid rgba(255, 255, 255, 0.16)'
                            : '1px solid #C6CAD3',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <span className="text-[10px] font-sans font-semibold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
                          15 Min
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold inline-flex items-center gap-1"
                          style={
                            isLiveSlot
                              ? {
                                  backgroundColor: isDark
                                    ? 'rgba(16, 185, 129, 0.26)'
                                    : '#DCFCE7',
                                  border: '1px solid #22C55E',
                                  color: isDark ? '#6EE7B7' : '#15803D',
                                }
                              : {
                                  backgroundColor: 'var(--status-bg)',
                                  border: '1px solid var(--status-border)',
                                  color: 'var(--status-text)',
                                }
                          }
                        >
                          {isLiveSlot && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                          )}
                          {isLiveSlot ? 'Now' : 'Open'}
                        </span>
                      </div>

                      <div className="my-2">
                        <p className="font-serif font-bold text-[16.5px] text-[var(--text-primary)] leading-tight tabular-nums">
                          {slot.startLabel}
                        </p>
                        <p className="mt-0.5 text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                          until {slot.endLabel}
                        </p>
                      </div>

                      <div
                        className="pt-2 w-full flex items-center justify-between text-[11px] font-sans font-semibold"
                        style={{ borderTop: '1px solid var(--border-color)' }}
                      >
                        <span className="text-[var(--text-accent)]">Book Session</span>
                        <span className="text-[var(--text-secondary)] group-hover:translate-x-0.5 transition-transform">
                          →
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* SECTION 2: BOOKED BY PEOPLE */
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12.5px] font-sans font-bold tracking-[0.04em] uppercase text-[var(--text-primary)]">
                Booked by People
              </h2>
            </div>

            {bookedSessionsAll.length === 0 ? (
              <div
                className="rounded-[18px] p-6 text-center space-y-2"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <p className="font-sans font-semibold text-[13.5px] text-[var(--text-primary)]">
                  No booked sessions right now
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookedSessionsAll.map((res) => {
                  const isMine = !res.isOtherGroup;
                  const isTimerTarget = activeBookingKey === res.key;
                  const liveLeft = getEffectiveRemaining(res, nowMs);

                  return (
                    <div
                      key={res.key}
                      className="rounded-[18px] p-4 space-y-3"
                      style={{
                        backgroundColor: isDark ? '#3A3E4A' : '#E2E4E9',
                        border: isMine
                          ? '1.5px solid var(--status-border)'
                          : isDark
                            ? '1px solid rgba(255, 255, 255, 0.16)'
                            : '1px solid #C6CAD3',
                        boxShadow: isTimerTarget
                          ? '0 0 0 2px var(--btn-primary-bg)'
                          : 'var(--shadow-card)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-serif font-bold text-[15.5px] text-[var(--text-primary)] tabular-nums">
                              {res.slot.startLabel} – {res.slot.endLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-0.5">
                            {isMine ? 'Your Group' : 'Students Group'} • {res.playerCount} Players
                          </p>
                        </div>

                        <span
                          className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold tabular-nums"
                          style={
                            res.status === 'Active' || res.status === 'Completed'
                              ? {
                                  backgroundColor: 'var(--status-bg)',
                                  border: '1px solid var(--status-border)',
                                  color: 'var(--status-text)',
                                }
                              : isMine
                                ? {
                                    backgroundColor: 'var(--btn-primary-bg)',
                                    color: 'var(--btn-primary-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-subcard)',
                                    color: 'var(--text-primary)',
                                  }
                          }
                        >
                          {res.status === 'Active'
                            ? `Live · ${formatTimerMMSS(liveLeft)}`
                            : res.status}
                        </span>
                      </div>

                      {/* Player IDs */}
                      <div className="flex flex-wrap gap-1.5">
                        {res.playerIds.map((pid, idx) => (
                          <span
                            key={`${res.key}-${pid}-${idx}`}
                            className="px-2.5 py-1 rounded-lg text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            P{idx + 1}: {pid}
                          </span>
                        ))}
                      </div>

                      {/* Instant Controls for user's own booked sessions */}
                      {isMine && (
                        <div
                          className="pt-2 flex items-center gap-2"
                          style={{ borderTop: '1px solid var(--border-color)' }}
                        >
                          <button
                            type="button"
                            onClick={() => openSlotPage(res.slot)}
                            className="flex-1 h-[38px] rounded-[10px] text-[12.5px] font-sans font-semibold cursor-pointer"
                            style={{
                              backgroundColor: 'var(--pill-inactive-bg)',
                              border: '1px solid var(--pill-inactive-border)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            Manage / Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(res.key)}
                            className="h-[38px] px-3.5 rounded-[10px] text-[12.5px] font-sans font-semibold inline-flex items-center gap-1 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--status-danger-bg)',
                              border: '1px solid var(--status-danger-border)',
                              color: 'var(--status-danger-text)',
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
