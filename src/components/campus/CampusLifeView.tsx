import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { CAMPUS_EVENTS, CampusEvent } from '../../data/campusData';

export interface CampusLifeViewProps {
  onBack: () => void;
}

interface EventDriveSubmission {
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  group: string;
  notes: string;
  submittedAt: string;
}

export function CampusLifeView({ onBack }: CampusLifeViewProps) {
  const [activeEvent, setActiveEvent] = useState<CampusEvent | null>(null);
  const [submittedForms, setSubmittedForms] = useState<Record<string, EventDriveSubmission>>({});
  const [formFullName, setFormFullName] = useState('Shady Walid Taha Ahmed');
  const [formStudentId, setFormStudentId] = useState('26100477');
  const [formEmail, setFormEmail] = useState('shady.walid.477@gmail.com');
  const [formPhone, setFormPhone] = useState('+20 100 458 2910');
  const [formGroup, setFormGroup] = useState('Computer Science & AI — Group C2');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  const openDriveForm = (evt: CampusEvent) => {
    const existing = submittedForms[evt.id];
    setFormFullName(existing?.fullName ?? 'Shady Walid Taha Ahmed');
    setFormStudentId(existing?.studentId ?? '26100477');
    setFormEmail(existing?.email ?? 'shady.walid.477@gmail.com');
    setFormPhone(existing?.phone ?? '+20 100 458 2910');
    setFormGroup(existing?.group ?? 'Computer Science & AI — Group C2');
    setFormNotes(existing?.notes ?? '');
    setFormError(null);
    setActiveEvent(evt);
  };

  const handleCopyDriveLink = (evt: CampusEvent) => {
    navigator.clipboard?.writeText(evt.driveFormUrl);
    setCopiedLinkId(evt.id);
    window.setTimeout(() => {
      setCopiedLinkId((curr) => (curr === evt.id ? null : curr));
    }, 1800);
  };

  const handleSubmitDriveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    if (!formFullName.trim() || !formStudentId.trim() || !formEmail.trim()) {
      setFormError('Please fill in your full name, university ID, and email.');
      return;
    }

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setSubmittedForms((prev) => ({
      ...prev,
      [activeEvent.id]: {
        fullName: formFullName.trim(),
        studentId: formStudentId.trim(),
        email: formEmail.trim(),
        phone: formPhone.trim(),
        group: formGroup.trim(),
        notes: formNotes.trim(),
        submittedAt: nowLabel,
      },
    }));
    setFormError(null);
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="px-5 pt-5 pb-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
          Campus Life
        </h1>
      </div>

      <div className="px-5 space-y-4">
        <div
          className="relative rounded-[18px] overflow-hidden h-[132px]"
          style={{
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <img
            src="/assets/images/campus_concert.jpg"
            alt="UEC Autumn Concert"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {CAMPUS_EVENTS.map((evt, idx) => {
          const submitted = submittedForms[evt.id];
          const isAccent = idx % 2 === 1;
          return (
            <div
              key={evt.id}
              className="rounded-[18px] p-4 space-y-2.5"
              style={{
                backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                border: isAccent
                  ? '1px solid var(--border-accent-card)'
                  : '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                  {evt.category} • {evt.date} at {evt.time}
                </p>
                <h2 className="mt-0.5 text-[14px] font-sans font-bold text-[var(--text-primary)]">
                  {evt.title}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
                <MapPin className="w-3.5 h-3.5 text-[#D9554C] shrink-0" />
                <span>{evt.location}</span>
              </div>

              <button
                type="button"
                onClick={() => openDriveForm(evt)}
                className="w-full h-[42px] rounded-[10px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer"
                style={
                  submitted
                    ? {
                        backgroundColor: 'var(--status-bg)',
                        border: '1px solid var(--status-border)',
                        color: 'var(--status-text)',
                      }
                    : {
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }
                }
              >
                {submitted ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Drive Form Submitted • View Details</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Open Drive Form &amp; Details</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Google Drive Event Form & Full Details Sheet */}
      <AnimatePresence>
        {activeEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setActiveEvent(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[88dvh] overflow-y-auto rounded-t-[26px] p-5 pb-8 space-y-4"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderTop: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              {/* Top Drive Form Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent)]">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>Google Drive Form • {activeEvent.category}</span>
                  </div>
                  <h2 className="mt-1 font-serif font-bold text-[18px] leading-snug text-[var(--text-primary)]">
                    {activeEvent.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveEvent(null)}
                  aria-label="Close Drive form"
                  className="min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Event Full Details Card */}
              <div
                className="rounded-[16px] p-3.5 space-y-2.5 text-[12px] font-sans"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                  <span>
                    {activeEvent.date} • {activeEvent.time}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <MapPin className="w-3.5 h-3.5 text-[#D9554C] shrink-0" />
                  <span>{activeEvent.location}</span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Users className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                  <span>{activeEvent.organizer}</span>
                </div>

                <div className="pt-1 space-y-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.05em] text-[var(--text-accent-muted)]">
                    Event Details
                  </p>
                  {activeEvent.highlights.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2 text-[11.5px] text-[var(--text-primary)]"
                    >
                      <Check
                        className="w-3.5 h-3.5 mt-0.5 shrink-0"
                        style={{ color: 'var(--status-text)' }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                {/* Drive Form Link Row */}
                <div
                  className="mt-2 rounded-[10px] px-2.5 py-2 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[var(--text-secondary)]">
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                    <span className="truncate">{activeEvent.driveFormUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyDriveLink(activeEvent)}
                    className="px-2 py-1 rounded-md text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      color: 'var(--text-accent)',
                    }}
                  >
                    {copiedLinkId === activeEvent.id ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Submitted Banner */}
              {submittedForms[activeEvent.id] && (
                <div
                  className="rounded-[14px] p-3 flex items-center gap-2.5 text-[12px] font-sans"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                    color: 'var(--status-text)',
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="font-bold">Drive Form Response Recorded</p>
                    <p className="text-[11px] opacity-90 tabular-nums">
                      Submitted at {submittedForms[activeEvent.id].submittedAt}
                    </p>
                  </div>
                </div>
              )}

              {/* Interactive Google Drive Form Fields */}
              <form onSubmit={handleSubmitDriveForm} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formFullName}
                    onChange={(e) => setFormFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                      University ID *
                    </label>
                    <input
                      type="text"
                      value={formStudentId}
                      onChange={(e) => setFormStudentId(e.target.value)}
                      placeholder="e.g. 26100477"
                      className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans tabular-nums focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="+20 10..."
                      className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans tabular-nums focus:outline-none"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    University Email *
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="name@uec.edu"
                    className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Faculty &amp; Group
                  </label>
                  <input
                    type="text"
                    value={formGroup}
                    onChange={(e) => setFormGroup(e.target.value)}
                    placeholder="Faculty / Group"
                    className="w-full h-[42px] rounded-[11px] px-3 text-[13px] font-sans focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-sans font-semibold text-[var(--text-secondary)]">
                    Notes / Questions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Any questions or track preferences..."
                    className="w-full rounded-[11px] p-3 text-[12.5px] font-sans focus:outline-none resize-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                {formError && (
                  <p
                    className="text-[11.5px] font-sans font-medium"
                    style={{ color: 'var(--status-danger-text)' }}
                  >
                    {formError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 h-[44px] rounded-[12px] font-sans font-semibold text-[13px] flex items-center justify-center gap-2 active:scale-[0.985] transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-text)',
                    }}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {submittedForms[activeEvent.id] ? 'Update Form Response' : 'Submit Drive Form'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEvent(null)}
                    className="h-[44px] px-4 rounded-[12px] font-sans font-semibold text-[13px] cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pill-inactive-bg)',
                      border: '1px solid var(--pill-inactive-border)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Close
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
