import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import type { OutlookMessage } from '../../data/campusData';
import {
  FACULTY_GROUPS,
  FacultyGroupCode,
  TOTAL_FACULTY_STUDENTS,
} from '../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';
import { AppSelect } from '../ui/AppSelect';
import { sanitizePlainText } from '../../utils/safeValidation';

interface FacultyMessagesViewProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  onSendStudentMessage: (msg: Omit<OutlookMessage, 'id' | 'time' | 'unread'>) => void;
  sentMessages: OutlookMessage[];
}

export const FacultyMessagesView = memo(function FacultyMessagesView({
  member,
  selectedGroup,
  onSendStudentMessage,
  sentMessages,
}: FacultyMessagesViewProps) {
  const isDoctor = member.role === 'Doctor';
  const [audience, setAudience] = useState<string>(`Group ${selectedGroup}`);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);
  const sendCooldownRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (sendCooldownRef.current !== null) window.clearTimeout(sendCooldownRef.current);
    };
  }, []);

  const audienceOptions = useMemo(
    () => [
      {
        value: `All Groups (${TOTAL_FACULTY_STUDENTS} Students)`,
        label: `All Groups (${TOTAL_FACULTY_STUDENTS} Students)`,
      },
      {
        value: 'Shady Walid Taha Ahmed (ID 26100477)',
        label: 'Shady Walid Taha Ahmed (ID 26100477 • Group C2)',
      },
      ...FACULTY_GROUPS.map((g) => ({
        value: `Group ${g}`,
        label: `Group ${g}`,
      })),
    ],
    []
  );

  const templates = isDoctor
    ? [
        {
          label: 'Lecture Slides Posted',
          subject: `${member.courseCode} — New Lecture Slides Available`,
          body: `Dear students, Week 8 lecture slides and worked examples for ${member.courseTitle} are now uploaded on UEC Life. Please review them before our upcoming session.`,
        },
        {
          label: 'Midterm Scope',
          subject: `${member.courseCode} — Midterm Exam Coverage & Format`,
          body: `Reminder: The ${member.courseTitle} midterm covers Chapters 1–4. Bring your University ID card and scientific calculator. Office hours: ${member.officeHours}.`,
        },
      ]
    : [
        {
          label: 'Lab Sheet Reminder',
          subject: `${member.courseCode} Lab — Weekly Sheet & Pre-Lab Prep`,
          body: `Hi everyone, please bring your completed lab sheet for ${member.courseTitle} to ${member.office}. Submissions close on UEC Life at 11:59 PM.`,
        },
        {
          label: 'Section Office Hours',
          subject: `${member.courseCode} — Extra Section Support & Q&A`,
          body: `I will be available at ${member.office} (${member.officeHours}) to help with assignments, code debugging, and problem-set questions.`,
        },
      ];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = sanitizePlainText(subject, 160);
    const cleanBody = sanitizePlainText(body, 2000);
    if (!cleanSubject || !cleanBody || isSending) return;

    setIsSending(true);
    onSendStudentMessage({
      sender: member.name,
      senderEmail: member.email,
      subject: `[${audience}] ${cleanSubject}`,
      preview: cleanBody.slice(0, 96),
      body: cleanBody,
      category: 'Academic',
    });

    setSubject('');
    setBody('');
    setSentNotice(`Delivered live to ${audience} Gmail inbox`);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setSentNotice(null);
      noticeTimerRef.current = null;
    }, 3200);
    sendCooldownRef.current = window.setTimeout(() => {
      setIsSending(false);
      sendCooldownRef.current = null;
    }, 450);
  };

  return (
    <div className="space-y-4">
      {sentNotice && (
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
          <span>{sentNotice}</span>
        </div>
      )}

      {/* Compose Broadcast Form */}
      <form
        onSubmit={handleSend}
        className="rounded-[20px] p-4 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#EA4335]" />
          <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
            Send Student Gmail Notice
          </h2>
        </div>

        {/* Quick Template Chips */}
        <div className="flex flex-wrap gap-1.5">
          {templates.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => {
                setSubject(tpl.subject);
                setBody(tpl.body);
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-card-secondary)',
                color: 'var(--text-primary)',
              }}
            >
              + {tpl.label}
            </button>
          ))}
        </div>

        {/* Target Audience */}
        <div>
          <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
            Recipients
          </label>
          <AppSelect
            ariaLabel="Select Gmail recipients"
            value={audience}
            options={audienceOptions}
            onChange={setAudience}
          />
        </div>

        {/* Subject */}
        <div>
          <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
            Subject
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={`${member.courseCode} — Announcement title...`}
            className="w-full h-10 rounded-[12px] px-3 text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          />
        </div>

        {/* Body */}
        <div>
          <label className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1">
            Message
          </label>
          <textarea
            rows={4}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your announcement or feedback — it syncs directly into Student Gmail..."
            className="w-full rounded-[12px] p-3 text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[#DFD0B8] resize-none"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={isSending || !subject.trim() || !body.trim()}
          className="w-full h-11 rounded-[12px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-55 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-text)',
          }}
        >
          <Send className="w-4 h-4" />
          {isSending ? 'Broadcasting...' : 'Broadcast to Student Gmail'}
        </button>
      </form>

      {/* Sent Announcements Log */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
            Recent Faculty Broadcasts
          </h3>
        </div>

        {sentMessages.slice(0, 5).map((m) => (
          <div
            key={m.id}
            className="rounded-[16px] p-3.5 space-y-1"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                {m.subject}
              </p>
              <span className="text-[10.5px] font-sans text-[var(--text-secondary)] shrink-0">
                {m.time}
              </span>
            </div>
            <p className="text-[11.5px] font-sans text-[var(--text-secondary)] line-clamp-2">
              {m.body}
            </p>
            <p className="text-[10.5px] font-sans font-semibold text-[var(--text-accent)] pt-0.5">
              From: {m.sender}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
});
