import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AssignmentItem } from '../../data/campusData';
import { AssignmentCard } from './AssignmentCard';
import { useAssignmentSubmission } from './useAssignmentSubmission';

export interface AssignmentsViewProps {
  assignments: AssignmentItem[];
  onSubmitAssignment: (
    id: string,
    fileInfo: { fileName: string; fileSize: string }
  ) => void;
  onBack: () => void;
}

export function AssignmentsView({
  assignments,
  onSubmitAssignment,
  onBack,
}: AssignmentsViewProps) {
  const [filter, setFilter] = useState<'Pending' | 'Submitted'>('Pending');

  const {
    downloadedId,
    selectedFiles,
    uploadErrors,
    editingSubmittedId,
    setEditingSubmittedId,
    handleDownloadBrief,
    handleFilePick,
    handleRemoveSelectedFile,
    handleCancelEditSubmitted,
    handleSubmit,
  } = useAssignmentSubmission({
    onSubmitAssignment,
    onSubmitted: () => setFilter('Submitted'),
    briefFooterText:
      'Submission Format: Upload your completed solution file directly via UEC Life Assignments.',
  });

  const filtered = useMemo(
    () => assignments.filter((a) => a.status === filter),
    [assignments, filter]
  );

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="px-5 pt-5 pb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
          Assignments
        </h1>
      </div>

      {/* Filter Tabs: Pending & Submitted Only */}
      <div className="px-5 pb-4 grid grid-cols-2 gap-2.5">
        {(['Pending', 'Submitted'] as const).map((tab) => {
          const isActive = tab === filter;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className="min-h-[38px] px-4 py-2 rounded-full text-[12.5px] font-sans font-semibold whitespace-nowrap transition-all cursor-pointer"
              style={
                isActive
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
              {tab}
            </button>
          );
        })}
      </div>

      {/* Assignments List */}
      <div className="px-5 space-y-4">
        {filtered.length === 0 ? (
          <div
            className="rounded-[20px] p-5 text-center text-[13px] font-sans text-[var(--text-secondary)]"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
            }}
          >
            {filter === 'Pending'
              ? 'No pending assignments right now.'
              : 'No submitted assignments yet.'}
          </div>
        ) : (
          filtered.map((item, idx) => (
            <AssignmentCard
              key={item.id}
              item={item}
              cardVariant={idx % 2 === 1 ? 'accent' : 'default'}
              isDownloaded={downloadedId === item.id}
              onDownloadBrief={handleDownloadBrief}
              pickedFile={selectedFiles[item.id]}
              uploadError={uploadErrors[item.id]}
              isEditingSubmitted={editingSubmittedId === item.id}
              onStartEditSubmitted={setEditingSubmittedId}
              onCancelEditSubmitted={handleCancelEditSubmitted}
              onFilePick={handleFilePick}
              onRemoveSelectedFile={handleRemoveSelectedFile}
              onSubmit={handleSubmit}
              inputIdPrefix="all"
            />
          ))
        )}
      </div>
    </div>
  );
}
