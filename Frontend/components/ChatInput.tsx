'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { SendIcon, ImageIcon, FileIcon, XIcon, SparklesIcon, GlobeIcon, DocumentIcon } from './Icons';
import { formatFileSize, getFileType } from '@/lib/utils';

export default function ChatInput() {
  const { state, sendMessage, createNewChat } = useApp();
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Web search and document context (lifted from parent)
  const [webSearchOpen, setWebSearchOpen] = useState(false);
  const [documentPanelOpen, setDocumentPanelOpen] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && attachments.length === 0) return;
    if (state.isStreaming) return;

    // Create new chat if none active
    if (!state.activeChat) {
      createNewChat();
    }

    await sendMessage(input.trim(), attachments.length > 0 ? attachments : undefined);
    setInput('');
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'file') => {
    const files = Array.from(e.target.files || []);
    setAttachments((prev) => [...prev, ...files]);
    e.target.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    setAttachments((prev) => [...prev, ...files]);
  };

  const isDisabled = state.connectionStatus.ollama !== 'connected';

  return (
    <div className="p-4 border-t border-white/5">
      <form
        onSubmit={handleSubmit}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative glass rounded-2xl transition-all duration-200
          ${isDragging ? 'border-accent ring-2 ring-accent/20' : ''}
          ${isDisabled ? 'opacity-50' : ''}
        `}
      >
        {/* Attachments Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 pb-0">
            {attachments.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 text-sm"
              >
                {getFileType(file.name) === 'image' ? (
                  <ImageIcon size={14} className="text-accent" />
                ) : (
                  <FileIcon size={14} className="text-accent" />
                )}
                <span className="max-w-[120px] truncate">{file.name}</span>
                <span className="text-xs text-muted">{formatFileSize(file.size)}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(index)}
                  className="p-1 rounded hover:bg-white/10 text-muted hover:text-foreground"
                >
                  <XIcon size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div className="flex items-end gap-2 p-3">
          {/* Attachment Buttons */}
          <div className="flex items-center gap-1">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFileSelect(e, 'image')}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt,.md"
              multiple
              className="hidden"
              onChange={(e) => handleFileSelect(e, 'file')}
            />

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="p-2 rounded-lg glass-hover text-muted hover:text-foreground transition-colors"
              title="Upload image"
              disabled={isDisabled}
            >
              <ImageIcon size={18} />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-lg glass-hover text-muted hover:text-foreground transition-colors"
              title="Upload document"
              disabled={isDisabled}
            >
              <FileIcon size={18} />
            </button>

            {/* Web Search Button */}
            <button
              type="button"
              onClick={() => {
                // Dispatch custom event to open web search modal
                window.dispatchEvent(new CustomEvent('openWebSearch'));
              }}
              className={`p-2 rounded-lg glass-hover transition-colors ${
                state.settings.offlineMode 
                  ? 'text-muted/50 cursor-not-allowed' 
                  : 'text-muted hover:text-accent'
              }`}
              title={state.settings.offlineMode ? 'Offline mode active' : 'Search web'}
              disabled={isDisabled || state.settings.offlineMode}
            >
              <GlobeIcon size={18} />
            </button>

            {/* Document Context Button */}
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('openDocumentPanel'));
              }}
              className="p-2 rounded-lg glass-hover text-muted hover:text-foreground transition-colors"
              title="Manage document context"
              disabled={isDisabled}
            >
              <DocumentIcon size={18} />
            </button>
          </div>

          {/* Text Input */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isDisabled ? 'Ollama not connected...' : 'Message OwnGPT...'}
            disabled={isDisabled}
            rows={1}
            className="
              flex-1 bg-transparent resize-none outline-none
              placeholder:text-muted text-sm leading-relaxed
              min-h-[24px] max-h-[200px] py-2
            "
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!input.trim() && attachments.length === 0) || state.isStreaming || isDisabled}
            className={`
              p-2.5 rounded-xl transition-all duration-200
              ${input.trim() || attachments.length > 0
                ? 'liquid-glass text-foreground'
                : 'text-muted cursor-not-allowed'
              }
            `}
          >
            {state.isStreaming ? (
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-current typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-current typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-current typing-dot" />
              </div>
            ) : (
              <SendIcon size={18} />
            )}
          </button>
        </div>

        {/* Drag Overlay */}
        {isDragging && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-accent/10 border-2 border-dashed border-accent">
            <p className="text-sm font-medium text-accent">Drop files here</p>
          </div>
        )}
      </form>

      {/* Helper Text */}
      <p className="text-xs text-muted text-center mt-3">
        <SparklesIcon size={12} className="inline mr-1" />
        AI runs locally on your machine. Your data never leaves your computer.
      </p>
    </div>
  );
}
