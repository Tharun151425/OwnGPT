'use client';

import React, { useState, useEffect } from 'react';
import { FileIcon, TrashIcon, CheckIcon, XIcon, DocumentIcon, RefreshIcon } from './Icons';

interface Document {
  id: string;
  filename: string;
  type: string;
  has_text: boolean;
  text_preview: string | null;
  created_at: string;
}

interface DocumentPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  selectedDocIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onFetchDocuments: () => Promise<Document[]>;
  onDeleteDocument: (id: string) => Promise<void>;
}

export default function DocumentPanel({
  isOpen,
  onClose,
  userId,
  selectedDocIds,
  onSelectionChange,
  onFetchDocuments,
  onDeleteDocument
}: DocumentPanelProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const docs = await onFetchDocuments();
      setDocuments(docs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDocuments();
    }
  }, [isOpen]);

  const toggleDocument = (id: string) => {
    if (selectedDocIds.includes(id)) {
      onSelectionChange(selectedDocIds.filter(d => d !== id));
    } else {
      onSelectionChange([...selectedDocIds, id]);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await onDeleteDocument(id);
      setDocuments(docs => docs.filter(d => d.id !== id));
      onSelectionChange(selectedDocIds.filter(d => d !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 bottom-0 w-80 glass border-l border-white/10 z-40 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <DocumentIcon size={20} className="text-accent" />
          <h2 className="font-semibold">Document Context</h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={loadDocuments}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            title="Refresh"
          >
            <RefreshIcon size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <XIcon size={16} />
          </button>
        </div>
      </div>

      {/* Selection Info */}
      <div className="px-4 py-2 bg-accent/10 border-b border-white/5">
        <p className="text-xs text-accent">
          {selectedDocIds.length} document(s) selected as context
        </p>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {isLoading && documents.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <RefreshIcon size={24} className="animate-spin text-muted" />
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-8">
            <FileIcon size={32} className="mx-auto text-muted mb-2" />
            <p className="text-sm text-muted">No documents uploaded</p>
            <p className="text-xs text-muted mt-1">Upload PDFs or images to use as context</p>
          </div>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.id}
              className={`
                p-3 rounded-lg border transition-all
                ${selectedDocIds.includes(doc.id)
                  ? 'border-accent bg-accent/10'
                  : 'border-white/10 bg-white/5'
                }
              `}
            >
              <div className="flex items-start gap-2">
                {/* Selection Checkbox */}
                <button
                  onClick={() => toggleDocument(doc.id)}
                  className={`
                    mt-0.5 w-5 h-5 rounded border flex items-center justify-center flex-shrink-0
                    ${selectedDocIds.includes(doc.id)
                      ? 'bg-accent border-accent'
                      : 'border-white/30 hover:border-white/50'
                    }
                  `}
                >
                  {selectedDocIds.includes(doc.id) && (
                    <CheckIcon size={12} className="text-white" />
                  )}
                </button>

                {/* Document Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <FileIcon size={14} className="text-accent flex-shrink-0" />
                    <span className="text-sm font-medium truncate">{doc.filename}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs px-1.5 py-0.5 rounded bg-white/10 uppercase">
                      {doc.type}
                    </span>
                    <span className="text-xs text-muted">{formatDate(doc.created_at)}</span>
                  </div>

                  {doc.text_preview && (
                    <p className="text-xs text-muted mt-2 line-clamp-2">
                      {doc.text_preview}
                    </p>
                  )}

                  {!doc.has_text && (
                    <p className="text-xs text-yellow-400 mt-2">
                      ⚠ No text extracted
                    </p>
                  )}
                </div>

                {/* Delete Button */}
                <button
                  onClick={() => handleDelete(doc.id)}
                  className="p-1.5 rounded hover:bg-red-500/20 text-muted hover:text-red-400 transition-colors"
                  title="Delete document"
                >
                  <TrashIcon size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-500/20 border-t border-red-500/30">
          <p className="text-sm text-red-200">{error}</p>
        </div>
      )}

      {/* Footer */}
      <div className="p-4 border-t border-white/10 bg-white/5">
        <p className="text-xs text-muted text-center">
          Selected documents will be included as context in your conversations.
        </p>
      </div>
    </div>
  );
}
