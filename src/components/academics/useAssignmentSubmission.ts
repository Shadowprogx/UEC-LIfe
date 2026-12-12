import { ChangeEvent, useCallback, useState } from 'react';
import { AssignmentItem } from '../../data/campusData';
import { formatFileSize, triggerClientFileDownload } from './fileUtils';

interface UseAssignmentSubmissionOptions {
  onSubmitAssignment: (
    id: string,
    fileInfo: { fileName: string; fileSize: string }
  ) => void;
  onSubmitted?: () => void;
  briefFooterText?: string;
}

export function useAssignmentSubmission({
  onSubmitAssignment,
  onSubmitted,
  briefFooterText = 'Submission Format: Upload your completed solution file directly via UEC Life.',
}: UseAssignmentSubmissionOptions) {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<
    Record<string, { fileName: string; fileSize: string }>
  >({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [editingSubmittedId, setEditingSubmittedId] = useState<string | null>(null);

  const markDownloaded = useCallback((id: string) => {
    setDownloadedId(id);
    window.setTimeout(() => {
      setDownloadedId((current) => (current === id ? null : current));
    }, 2200);
  }, []);

  const handleDownloadBrief = useCallback(
    (item: AssignmentItem) => {
      const briefContent = [
        `UNIVERSITY OF EAST CAPITAL — FACULTY OF CS & IT`,
        `Course: ${item.courseCode}`,
        `Assignment: ${item.title}`,
        `Deadline: ${item.deadline}`,
        `Status: ${item.status}`,
        ``,
        `Instructions:`,
        item.description,
        ``,
        briefFooterText,
      ].join('\n');

      triggerClientFileDownload(item.fileName, briefContent);
      markDownloaded(item.id);
    },
    [briefFooterText, markDownloaded]
  );

  const handleFilePick = useCallback((itemId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFiles((prev) => ({
      ...prev,
      [itemId]: {
        fileName: file.name,
        fileSize: formatFileSize(file.size),
      },
    }));
    setUploadErrors((prev) => {
      if (!prev[itemId]) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    e.target.value = '';
  }, []);

  const handleRemoveSelectedFile = useCallback((itemId: string) => {
    setSelectedFiles((prev) => {
      if (!prev[itemId]) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const handleCancelEditSubmitted = useCallback(
    (id: string) => {
      handleRemoveSelectedFile(id);
      setEditingSubmittedId(null);
    },
    [handleRemoveSelectedFile]
  );

  const handleSubmit = useCallback(
    (itemId: string) => {
      const picked = selectedFiles[itemId];
      if (!picked) {
        setUploadErrors((prev) => ({
          ...prev,
          [itemId]: 'Please attach your answer file before submitting.',
        }));
        return;
      }

      onSubmitAssignment(itemId, picked);
      handleRemoveSelectedFile(itemId);
      setEditingSubmittedId((current) => (current === itemId ? null : current));
      onSubmitted?.();
    },
    [handleRemoveSelectedFile, onSubmitAssignment, onSubmitted, selectedFiles]
  );

  return {
    downloadedId,
    selectedFiles,
    uploadErrors,
    editingSubmittedId,
    setEditingSubmittedId,
    markDownloaded,
    handleDownloadBrief,
    handleFilePick,
    handleRemoveSelectedFile,
    handleCancelEditSubmitted,
    handleSubmit,
  };
}
