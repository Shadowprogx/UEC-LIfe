import { Suspense, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  User,
  Users,
} from 'lucide-react';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
  isFacultyGroupCode,
} from '../data/facultyGroupsData';
import { DEFAULT_AVATAR_URL, StudentProfile } from '../types/student';
import { AppSelect } from './ui/AppSelect';
import { lazyWithRetry } from '../utils/lazyRetry';

export type { StudentProfile };
export { DEFAULT_AVATAR_URL };

const AvatarCropModal = lazyWithRetry(() =>
  import('./AvatarCropModal').then((m) => ({ default: m.AvatarCropModal }))
);

interface ProfileViewProps {
  studentId: string;
  role: string;
  profile: StudentProfile;
  onUpdateProfile: (next: Partial<StudentProfile>) => void;
  onBack: () => void;
}

export function ProfileView({
  studentId,
  role,
  profile,
  onUpdateProfile,
  onBack,
}: ProfileViewProps) {
  const [phone, setPhone] = useState(profile.phone);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [pendingPhotoSrc, setPendingPhotoSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isCustomAvatar = Boolean(profile.avatarUrl && profile.avatarUrl !== DEFAULT_AVATAR_URL);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingPhotoSrc(reader.result);
        setPhotoError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmCroppedPhoto = (croppedDataUrl: string) => {
    onUpdateProfile({ avatarUrl: croppedDataUrl });
    setPendingPhotoSrc(null);
    setPhotoError(null);
    setSavedMessage('Profile photo updated');
  };

  const handleResetPhoto = () => {
    onUpdateProfile({ avatarUrl: DEFAULT_AVATAR_URL });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setPhotoError(null);
    setSavedMessage('Profile photo removed');
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = phone.trim() || '+20 100 458 2910';
    setPhone(cleanedPhone);
    onUpdateProfile({
      phone: cleanedPhone,
    });
    setSavedMessage('Mobile number saved');
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Bar */}
      <div className="px-5 pt-5 pb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
          My Profile
        </h1>
      </div>

      <div className="px-5 space-y-4">
        {/* Avatar & Identity Card */}
        <div
          className="rounded-[20px] p-5 flex flex-col items-center text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <input
            ref={fileInputRef}
            id="profile-avatar-upload"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="sr-only"
          />

          <div className="relative">
            <div
              className="w-[104px] h-[104px] rounded-full overflow-hidden flex items-center justify-center shadow-xl"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '2.5px solid var(--btn-primary-bg)',
                color: 'var(--text-accent)',
              }}
            >
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-11 h-11" strokeWidth={1.7} />
              )}
            </div>

            <label
              htmlFor="profile-avatar-upload"
              aria-label="Change profile photo"
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full flex items-center justify-center shadow-md hover:brightness-105 active:scale-95 transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
                border: '2px solid var(--bg-card-solid)',
              }}
            >
              <Camera className="w-4 h-4" strokeWidth={2.2} />
            </label>
          </div>

          <h2 className="mt-3 text-[16.5px] font-sans font-bold text-[var(--text-primary)]">
            {profile.name}
          </h2>
          <p className="mt-0.5 text-[11.5px] font-sans text-[var(--text-accent-muted)] tabular-nums">
            {role || 'Student'} • ID: {studentId} • Group {profile.group}
          </p>

          <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
            <label
              htmlFor="profile-avatar-upload"
              className="h-[38px] px-3.5 rounded-[10px] font-sans font-semibold text-[12px] flex items-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isCustomAvatar ? 'Change Profile Photo' : 'Add Profile Photo'}</span>
            </label>

            {isCustomAvatar && (
              <button
                type="button"
                onClick={handleResetPhoto}
                className="h-[38px] px-3 rounded-[10px] font-sans font-medium text-[12px] flex items-center gap-1.5 hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--btn-secondary-bg)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--btn-secondary-text)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          {photoError && (
            <p role="alert" className="mt-2.5 text-[11.5px] font-sans text-[var(--status-danger-text)]">
              {photoError}
            </p>
          )}
        </div>

        {/* Read-Only University Record Card */}
        <div
          className="rounded-[18px] p-4 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10.5px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
              University Record
            </p>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-sans text-[var(--text-secondary)]">
              <Lock className="w-3 h-3" />
              <span>Fixed</span>
            </span>
          </div>

          <div
            className="flex items-center justify-between text-[12.5px] py-1.5"
            style={{ borderBottom: '1px solid var(--border-color)' }}
          >
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <User className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>Full Name</span>
            </span>
            <span className="font-semibold text-[var(--text-primary)] text-right">{profile.name}</span>
          </div>

          <div
            className="flex items-center justify-between text-[12.5px] py-1.5"
            style={{ borderBottom: '1px solid var(--border-color)' }}
          >
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <BadgeCheck className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>University ID</span>
            </span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">{studentId}</span>
          </div>

          <div
            className="py-2 space-y-2 text-[12.5px]"
            style={{ borderBottom: '1px solid var(--border-color)' }}
          >
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Users className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>Academic Group</span>
            </span>
            <AppSelect
              ariaLabel="Select academic group"
              compact
              value={isFacultyGroupCode(profile.group) ? profile.group : 'C2'}
              options={FACULTY_GROUPS.map((grp) => ({
                value: grp,
                label: `Group ${grp} (${FACULTY_STUDENTS_BY_GROUP[grp].length} students)`,
              }))}
              onChange={(nextVal) => {
                const nextGroup = nextVal as FacultyGroupCode;
                onUpdateProfile({ group: nextGroup });
                setSavedMessage(`Switched to Group ${nextGroup} timetable`);
              }}
            />
          </div>

          <div
            className="flex items-center justify-between text-[12.5px] py-1.5 gap-3"
            style={{ borderBottom: '1px solid var(--border-color)' }}
          >
            <span className="flex items-center gap-2 text-[var(--text-secondary)] shrink-0">
              <Mail className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>University Email</span>
            </span>
            <span className="font-medium text-[var(--text-primary)] text-right truncate">{profile.email}</span>
          </div>

          <div className="flex items-center justify-between text-[12.5px] py-1 gap-3">
            <span className="flex items-center gap-2 text-[var(--text-secondary)] shrink-0">
              <Building2 className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>Faculty</span>
            </span>
            <span className="font-medium text-[var(--text-primary)] text-right">
              CS &amp; Information Technology
            </span>
          </div>
        </div>

        {/* Editable Mobile Number Form */}
        <form
          onSubmit={handleSaveDetails}
          className="rounded-[18px] p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <p className="text-[10.5px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
            Editable Contact Number
          </p>

          <div className="space-y-1">
            <label htmlFor="profile-phone" className="text-[11px] text-[var(--text-secondary)] block">
              Mobile Number
            </label>
            <div
              className="h-[42px] px-3.5 rounded-[10px] flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[var(--btn-primary-bg)]"
              style={{
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
              }}
            >
              <Phone className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setSavedMessage(null);
                }}
                className="w-full bg-transparent text-[var(--text-primary)] text-[13px] font-sans tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {savedMessage && (
            <div
              role="status"
              className="flex items-center gap-2 text-[12px] font-sans font-semibold text-[var(--status-text)] pt-1"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedMessage}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full h-[44px] rounded-[12px] font-sans font-bold text-[13.5px] hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
            }}
          >
            Save Changes
          </button>
        </form>
      </div>

      {pendingPhotoSrc && (
        <Suspense fallback={null}>
          <AvatarCropModal
            imageSrc={pendingPhotoSrc}
            onCancel={() => setPendingPhotoSrc(null)}
            onConfirm={handleConfirmCroppedPhoto}
          />
        </Suspense>
      )}
    </div>
  );
}
