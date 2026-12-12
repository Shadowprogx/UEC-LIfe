import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import type { OutlookMessage } from '../../../data/campusData';
import { isPrimaryStudentId } from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';

export interface OfficeHourRequest {
  id: string;
  studentName: string;
  studentId: string;
  group: string;
  topic: string;
  requestedTime: string;
  status: 'Pending' | 'Approved' | 'Resolved';
}

interface TaOfficeHoursViewProps {
  member: FacultyMemberProfile;
  requests: OfficeHourRequest[];
  onUpdateRequestStatus: (id: string, status: 'Approved' | 'Resolved') => void;
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
}

export const TaOfficeHoursView = memo(function TaOfficeHoursView({
  member,
  requests,
  onUpdateRequestStatus,
  onSendStudentMessage,
}: TaOfficeHoursViewProps) {
  const [filter, setFilter] = useState<'all' | 'Pending' | 'Approved' | 'Resolved'>('all');
  const [toast, setToast] = useState<string | null>(null);
  const toastRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    };
  }, []);

  const triggerToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => {
      setToast(null);
      toastRef.current = null;
    }, 3200);
  }, []);

  const handleAction = (req: OfficeHourRequest, nextStatus: 'Approved' | 'Resolved') => {
    onUpdateRequestStatus(req.id, nextStatus);

    if (isPrimaryStudentId(req.studentId)) {
      onSendStudentMessage({
        sender: member.name,
        senderEmail: member.email,
        subject:
          nextStatus === 'Approved'
            ? `Office Hours Confirmed — ${member.courseCode}`
            : `Office Hours Completed — ${member.courseCode}`,
        preview:
          nextStatus === 'Approved'
            ? `Your office hour request (${req.requestedTime}) is confirmed at ${member.office}.`
            : `Thanks for attending office hours regarding "${req.topic}".`,
        body:
          nextStatus === 'Approved'
            ? `Hi ${req.studentName}, your office hour slot for "${req.topic}" is confirmed for ${req.requestedTime} at ${member.office}. Please bring your lab sheet.`
            : `Hi ${req.studentName}, your office hour inquiry ("${req.topic}") has been marked resolved.`,
        category: 'Academic',
      });
      triggerToast(`Updated ${req.studentName} & notified Student Gmail`);
    } else {
      triggerToast(`Marked ${req.studentName} as ${nextStatus}`);
    }
  };

  const visibleRequests =
    filter === 'all' ? requests : requests.filter((r) => r.status === filter);

  return (
    <div className="space-y-4">
      {toast && (
        <div
          role="status"
          className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-sans font-semibold"
          style={{
            backgroundColor: 'var(--status-bg)',
            border: '1px solid var(--status-border)',
            color: 'var(--status-text)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Office Hours Info Strip */}
      <div
        className="rounded-[16px] px-4 py-3 flex items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Clock className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
          <div className="min-w-0">
            <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
              {member.office}
            </p>
            <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate">
              {member.officeHours}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-sans font-bold text-[var(--text-accent)] tabular-nums shrink-0">
          {requests.filter((r) => r.status === 'Pending').length} Pending
        </span>
      </div>

      {/* Filter Bar */}
      <div
        className="p-1 rounded-[13px] grid grid-cols-4 gap-1"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
        }}
      >
        {(['all', 'Pending', 'Approved', 'Resolved'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className="py-1.5 px-1.5 rounded-[9px] text-[11px] font-sans font-semibold cursor-pointer capitalize transition-all"
              style={{
                backgroundColor: active ? 'var(--pill-active-bg)' : 'transparent',
                color: active ? 'var(--pill-active-text)' : 'var(--text-secondary)',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Requests List */}
      <div className="space-y-2.5">
        {visibleRequests.length === 0 ? (
          <div
            className="rounded-[16px] p-6 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
              No requests in this filter
            </p>
          </div>
        ) : (
          visibleRequests.map((req) => (
            <article
              key={req.id}
              className="rounded-[16px] p-3.5 space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                    {req.studentName}
                  </h3>
                  <span className="text-[10.5px] font-sans font-semibold text-[var(--text-accent)] shrink-0">
                    {req.status}
                  </span>
                </div>
                <p className="text-[11px] font-sans text-[var(--text-secondary)] tabular-nums">
                  ID {req.studentId} · Group {req.group} · {req.requestedTime}
                </p>
                <p className="text-[12px] font-sans text-[var(--text-primary)] pt-1">
                  {req.topic}
                </p>
              </div>

              {req.status !== 'Resolved' && (
                <div className="flex items-center gap-2 pt-1">
                  {req.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => handleAction(req, 'Approved')}
                      className="flex-1 h-9 rounded-[10px] text-[11.5px] font-sans font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      Confirm Slot
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAction(req, 'Resolved')}
                    className="flex-1 h-9 rounded-[10px] text-[11.5px] font-sans font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    Mark Resolved
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
});
