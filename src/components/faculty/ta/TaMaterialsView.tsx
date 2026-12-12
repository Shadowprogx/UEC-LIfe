import { memo, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  FolderPlus,
  Trash2,
} from 'lucide-react';
import type { CourseExtras, CourseSectionMaterial } from '../../../data/campusData';
import type { FacultyGroupCode } from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';

interface TaMaterialsViewProps {
  member: FacultyMemberProfile;
  courseExtras?: CourseExtras;
  selectedGroup: FacultyGroupCode;
  onAddSectionMaterial: (courseCode: string, material: CourseSectionMaterial) => void;
  onDeleteSectionMaterial: (courseCode: string, materialId: string) => void;
}

export const TaMaterialsView = memo(function TaMaterialsView({
  member,
  courseExtras,
  selectedGroup,
  onAddSectionMaterial,
  onDeleteSectionMaterial,
}: TaMaterialsViewProps) {
  const [toast, setToast] = useState<string | null>(null);
  const toastRef = useRef<number | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matGroup, setMatGroup] = useState(`Group ${selectedGroup}`);
  const [matSummary, setMatSummary] = useState('');
  const [matFileName, setMatFileName] = useState('');
  const [matFileSize, setMatFileSize] = useState('1.2 MB');

  useEffect(() => {
    setMatGroup(`Group ${selectedGroup}`);
  }, [selectedGroup]);

  useEffect(() => {
    return () => {
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    };
  }, []);

  const sections = courseExtras?.sections ?? [];

  const triggerToast = (msg: string) => {
    setToast(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => {
      setToast(null);
      toastRef.current = null;
    }, 3200);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMatFileName(file.name);
    const kb = Math.max(1, Math.round(file.size / 1024));
    setMatFileSize(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
  };

  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim()) return;

    const cleanSlug = matTitle
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .slice(0, 28);

    const newMat: CourseSectionMaterial = {
      id: `sec-${Date.now()}`,
      title: matTitle.trim(),
      sectionLabel: `Section ${sections.length + 1} · ${matGroup}`,
      taName: member.name,
      schedule: member.officeHours,
      room: member.office,
      fileName: matFileName.trim() || `${member.courseCode}_${cleanSlug}.pdf`,
      fileSize: matFileSize,
      summary:
        matSummary.trim() ||
        `Worked section sheet and practical exercises uploaded by ${member.name}.`,
      keyPoints: [
        'Guided lab walkthrough & solved problems',
        'Practice tasks aligned with upcoming quiz',
        'Synced live to UEC Student Courses tab',
      ],
    };

    onAddSectionMaterial(member.courseCode, newMat);
    setMatTitle('');
    setMatSummary('');
    setMatFileName('');
    setShowForm(false);
    triggerToast(`Published "${newMat.title}"`);
  };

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

      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)]">
            {member.courseCode} Lab Sheets
          </h2>
          <p className="text-[11.5px] font-sans text-[var(--text-secondary)] tabular-nums">
            {sections.length} uploaded files
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="h-9 px-3.5 rounded-[11px] inline-flex items-center gap-1.5 text-[11.5px] font-sans font-semibold cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--btn-primary-bg)',
            color: 'var(--btn-primary-text)',
          }}
        >
          <FolderPlus className="w-3.5 h-3.5" />
          {showForm ? 'Close' : 'Upload PDF'}
        </button>
      </div>

      {/* Upload Form */}
      {showForm && (
        <form
          onSubmit={handleCreateMaterial}
          className="rounded-[18px] p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-tan)',
          }}
        >
          <input
            type="text"
            required
            value={matTitle}
            onChange={(e) => setMatTitle(e.target.value)}
            placeholder="Sheet title (e.g. Lab 7 — Pointers & Matrices)"
            className="w-full h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={matGroup}
              onChange={(e) => setMatGroup(e.target.value)}
              placeholder="Group C2"
              className="h-10 rounded-[11px] px-3 text-[12.5px] font-sans text-[var(--text-primary)] focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
              }}
            />
            <label
              className="h-10 rounded-[11px] px-3 flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-semibold cursor-pointer truncate"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{matFileName || 'Attach File'}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={handleFilePick}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            rows={2}
            value={matSummary}
            onChange={(e) => setMatSummary(e.target.value)}
            placeholder="Short notes (optional)..."
            className="w-full rounded-[11px] p-2.5 text-[12.5px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none resize-none"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          />

          <button
            type="submit"
            className="w-full h-10 rounded-[11px] text-[12.5px] font-sans font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
            }}
          >
            Publish Sheet
          </button>
        </form>
      )}

      {/* Sheets List */}
      {sections.length === 0 ? (
        <div
          className="rounded-[18px] p-6 text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
          }}
        >
          <BookOpen className="w-7 h-7 mx-auto mb-2 text-[var(--text-secondary)] opacity-60" />
          <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
            No sheets uploaded yet for {member.courseCode}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sections.map((sec) => (
            <article
              key={sec.id}
              className="rounded-[16px] p-4 space-y-2"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                    {sec.sectionLabel} · {sec.room}
                  </p>
                  <h3 className="text-[14px] font-sans font-bold text-[var(--text-primary)] mt-0.5">
                    {sec.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSectionMaterial(member.courseCode, sec.id);
                    triggerToast(`Removed "${sec.fileName}"`);
                  }}
                  aria-label={`Remove ${sec.title}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between text-[11px] font-sans text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)] truncate">
                  <FileText className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                  {sec.fileName}
                </span>
                <span className="tabular-nums shrink-0">{sec.fileSize}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
});
