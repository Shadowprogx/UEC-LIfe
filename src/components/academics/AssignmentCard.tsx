import { ChangeEvent, memo } from 'react';
import {
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Paperclip,
  Trash2,
  Upload,
} from 'lucide-react';
import { AssignmentItem } from '../../data/campusData';
import { useTheme } from '../../context/ThemeContext';

export interface AssignmentCardProps {
  item: AssignmentItem;
  isDownloaded: boolean;
  onDownloadBrief: (item: AssignmentItem) => void;
  pickedFile?: { fileName: string; fileSize: string };
  uploadError?: string;
  isEditingSubmitted: boolean;
  onStartEditSubmitted: (id: string) => void;
  onCancelEditSubmitted: (id: string) => void;
  onFilePick: (id: string, e: ChangeEvent<HTMLInputElement>) => void;
  onRemoveSelectedFile: (id: string) => void;
  onSubmit: (id: string) => void;
  inputIdPrefix: string;
  cardVariant?: 'default' | 'accent';
}

export const AssignmentCard = memo(function AssignmentCard({
  item,
  isDownloaded,
  onDownloadBrief,
  pickedFile,
  uploadError,
  isEditingSubmitted,
  onStartEditSubmitted,
  onCancelEditSubmitted,
  onFilePick,
  onRemoveSelectedFile,
  onSubmit,
  inputIdPrefix,
  cardVariant = 'default',
}: AssignmentCardProps) {
  const { isDark } = useTheme();
  const isAccent = cardVariant === 'accent';
  const isUpdatingSubmitted = item.status === 'Submitted' && isEditingSubmitted;
  const showUploadArea = item.status === 'Pending' || isUpdatingSubmitted;
  const inputId = `${inputIdPrefix}-assignment-upload-${item.id}`;
  const cardBorder = isAccent ? 'var(--border-accent-card)' : 'var(--border-color)';

  return (
    <div
      className="rounded-[20px] p-4 space-y-3.5"
      style={{
        backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
        border: `1px solid ${cardBorder}`,
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Course + Status Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
            {item.courseCode}
          </p>
          <h3 className="mt-0.5 text-[14px] font-sans font-bold text-[var(--text-primary)] leading-snug">
            {item.title}
          </h3>
        </div>

        <span
          className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold shrink-0 flex items-center gap-1 tabular-nums"
          style={
            item.status === 'Pending'
              ? {
                  backgroundColor: 'var(--status-pending-bg)',
                  color: 'var(--status-pending-text)',
                }
              : {
                  backgroundColor: 'var(--status-bg)',
                  border: '1px solid var(--status-border)',
                  color: 'var(--status-text)',
                }
          }
        >
          {item.status === 'Pending' ? (
            <Clock className="w-3 h-3" />
          ) : (
            <CheckCircle2 className="w-3 h-3" />
          )}
          <span>{item.status}</span>
        </span>
      </div>

      {/* Explicit Deadline Bar */}
      <div
        className="rounded-[12px] px-3 py-2 flex items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--bg-subcard)',
          border: `1px solid ${cardBorder}`,
        }}
      >
        <div className="flex items-center gap-2 text-[var(--text-accent)]">
          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[11px] font-sans font-semibold">Deadline</span>
        </div>
        <span className="text-[11.5px] font-sans font-semibold text-[var(--text-primary)] tabular-nums">
          {item.deadline}
        </span>
      </div>

      {/* Assignment PDF Download */}
      <button
        type="button"
        onClick={() => onDownloadBrief(item)}
        className="w-full min-h-[46px] rounded-[12px] px-3.5 py-2 flex items-center justify-between gap-3 transition-opacity hover:opacity-90 cursor-pointer text-left"
        style={{
          backgroundColor: 'var(--bg-subcard)',
          border: `1px solid ${cardBorder}`,
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: isDark ? 'rgba(243, 227, 178, 0.14)' : 'var(--bg-card)',
              border: `1px solid ${cardBorder}`,
              color: 'var(--text-accent)',
            }}
          >
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
              {item.fileName}
            </p>
            <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
              {item.fileSize}
            </p>
          </div>
        </div>
        <span
          className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-sans font-semibold"
          style={{ color: isDownloaded ? 'var(--status-text)' : 'var(--text-accent)' }}
        >
          {isDownloaded ? (
            <>
              <Check className="w-4 h-4" />
              <span>Downloaded</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Download</span>
            </>
          )}
        </span>
      </button>

      {/* Submitted Answer File & Grade Box */}
      {item.status === 'Submitted' && !isUpdatingSubmitted && (
        <div className="space-y-2.5">
          {item.submittedFileName && (
            <div
              className="rounded-[12px] px-3.5 py-2.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--status-bg)',
                border: '1px solid var(--status-border)',
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Paperclip className="w-4 h-4 shrink-0" style={{ color: 'var(--status-text)' }} />
                <div className="min-w-0">
                  <p
                    className="text-[10.5px] font-sans font-semibold"
                    style={{ color: 'var(--status-text)' }}
                  >
                    Uploaded Answer
                  </p>
                  <p className="text-[12px] font-sans font-medium text-[var(--text-primary)] truncate">
                    {item.submittedFileName}{' '}
                    {item.submittedFileSize && (
                      <span className="text-[var(--text-secondary)] tabular-nums">
                        ({item.submittedFileSize})
                      </span>
                    )}
                  </p>
                </div>
              </div>
              {!item.score && (
                <button
                  type="button"
                  onClick={() => onStartEditSubmitted(item.id)}
                  className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-sans font-semibold shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-accent)',
                  }}
                >
                  Replace
                </button>
              )}
            </div>
          )}

          {/* Grade Received / Pending Grading inside Submitted */}
          <div
            className="rounded-[12px] px-3.5 py-2.5 space-y-1.5"
            style={
              item.score
                ? {
                    backgroundColor: isDark
                      ? 'rgba(243, 227, 178, 0.12)'
                      : 'rgba(29, 30, 68, 0.06)',
                    border: `1px solid ${
                      isDark ? 'rgba(243, 227, 178, 0.32)' : 'rgba(29, 30, 68, 0.18)'
                    }`,
                  }
                : {
                    backgroundColor: 'var(--bg-subcard)',
                    border: `1px solid ${cardBorder}`,
                  }
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award
                  className="w-4 h-4 shrink-0"
                  style={{
                    color: item.score ? 'var(--text-accent)' : 'var(--text-secondary)',
                  }}
                />
                <span className="text-[11.5px] font-sans font-bold text-[var(--text-primary)]">
                  Assignment Grade
                </span>
              </div>
              {item.score ? (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[12px] font-sans font-extrabold tabular-nums"
                  style={{
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                  }}
                >
                  {item.score}
                </span>
              ) : (
                <span className="text-[11px] font-sans font-medium text-[var(--text-secondary)]">
                  Awaiting TA / Doctor grade
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Answer Upload Area + Submit */}
      {showUploadArea && (
        <div className="pt-1 space-y-2.5">
          <input
            id={inputId}
            type="file"
            accept=".pdf,.zip,.rar,.doc,.docx,.py,.ipynb,.txt,.png,.jpg,.jpeg"
            onChange={(e) => onFilePick(item.id, e)}
            className="sr-only"
          />

          {!pickedFile ? (
            <label
              htmlFor={inputId}
              className="w-full min-h-[64px] rounded-[12px] border border-dashed px-3.5 py-3 flex items-center justify-center gap-2.5 text-center cursor-pointer transition-opacity hover:opacity-90"
              style={{
                borderColor: 'var(--pill-inactive-border)',
                backgroundColor: 'var(--bg-subcard)',
              }}
            >
              <Upload className="w-4 h-4 shrink-0" style={{ color: 'var(--text-accent)' }} />
              <p className="text-[12px] font-sans font-semibold text-[var(--text-accent)]">
                Upload Your Answer File
              </p>
            </label>
          ) : (
            <div
              className="rounded-[12px] px-3 py-2.5 flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: `1px solid ${cardBorder}`,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Paperclip className="w-4 h-4 shrink-0" style={{ color: 'var(--text-accent)' }} />
                <div className="min-w-0">
                  <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] truncate">
                    {pickedFile.fileName}
                  </p>
                  <p className="text-[10.5px] font-sans text-[var(--text-secondary)] tabular-nums">
                    Ready to submit • {pickedFile.fileSize}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <label
                  htmlFor={inputId}
                  className="min-h-[34px] px-2.5 flex items-center rounded-lg text-[11px] font-sans font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pill-inactive-bg)',
                    border: '1px solid var(--pill-inactive-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Change
                </label>
                <button
                  type="button"
                  onClick={() => onRemoveSelectedFile(item.id)}
                  aria-label="Remove selected answer file"
                  className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: 'var(--status-danger-bg)',
                    border: '1px solid var(--status-danger-border)',
                    color: 'var(--status-danger-text)',
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {uploadError && (
            <p
              className="text-[11px] font-sans font-medium"
              style={{ color: 'var(--status-danger-text)' }}
            >
              {uploadError}
            </p>
          )}

          <div className="flex items-center gap-2">
            {isUpdatingSubmitted && (
              <button
                type="button"
                onClick={() => onCancelEditSubmitted(item.id)}
                className="h-[42px] px-4 rounded-[10px] font-sans font-semibold text-[12.5px] cursor-pointer"
                style={{
                  backgroundColor: 'var(--pill-inactive-bg)',
                  border: '1px solid var(--pill-inactive-border)',
                  color: 'var(--text-primary)',
                }}
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => onSubmit(item.id)}
              className="flex-1 h-[42px] rounded-[10px] font-sans font-semibold text-[12.5px] flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUpdatingSubmitted ? 'Update Answer' : 'Submit Answer'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
