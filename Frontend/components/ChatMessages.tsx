'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Message } from '@/lib/types';
import { SparklesIcon, UserIcon, CopyIcon, CheckIcon, RefreshIcon } from './Icons';

export default function ChatMessages() {
  const { state, createNewChat } = useApp();
  const { activeChat, isStreaming } = state;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages]);

  if (!activeChat) {
    return <EmptyState onNewChat={createNewChat} />;
  }

  if (activeChat.messages.length === 0) {
    return <EmptyState onNewChat={() => {}} showWelcome />;
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {activeChat.messages.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            isLast={index === activeChat.messages.length - 1}
            isStreaming={isStreaming && index === activeChat.messages.length - 1}
          />
        ))}

        {/* Streaming indicator */}
        {isStreaming && activeChat.messages[activeChat.messages.length - 1]?.role === 'user' && (
          <div className="flex gap-4 animate-fade-in">
            <div className="shrink-0 w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
              <SparklesIcon size={16} className="text-accent" />
            </div>
            <div className="flex-1 pt-1">
              <div className="flex gap-1.5 py-2">
                <span className="w-2 h-2 rounded-full bg-muted typing-dot" />
                <span className="w-2 h-2 rounded-full bg-muted typing-dot" />
                <span className="w-2 h-2 rounded-full bg-muted typing-dot" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}

interface MessageBubbleProps {
  message: Message;
  isLast: boolean;
  isStreaming: boolean;
}

function MessageBubble({ message, isLast, isStreaming }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex gap-4 animate-fade-in ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div
        className={`
          shrink-0 w-8 h-8 rounded-lg flex items-center justify-center
          ${isUser ? 'bg-white/10' : 'bg-accent/20'}
        `}
      >
        {isUser ? (
          <UserIcon size={16} className="text-foreground" />
        ) : (
          <SparklesIcon size={16} className="text-accent" />
        )}
      </div>

      {/* Content */}
      <div className={`flex-1 min-w-0 ${isUser ? 'text-right' : ''}`}>
        <div
          className={`
            inline-block max-w-full text-left
            ${isUser ? 'glass rounded-2xl rounded-tr-md px-4 py-3' : ''}
          `}
        >
          {/* Attachments */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {message.attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="px-3 py-2 rounded-lg bg-white/5 text-sm"
                >
                  <span className="text-accent">{attachment.type}</span>:{' '}
                  {attachment.name}
                </div>
              ))}
            </div>
          )}

          {/* Message content */}
          <div className="prose prose-invert prose-sm max-w-none">
            <MessageContent content={message.content} />
            {isStreaming && isLast && !isUser && (
              <span className="inline-block w-2 h-4 bg-accent animate-pulse-slow ml-0.5" />
            )}
          </div>
        </div>

        {/* Actions */}
        {!isUser && !isStreaming && (
          <div className="flex items-center gap-2 mt-2 opacity-0 hover:opacity-100 transition-opacity">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg glass-hover text-muted hover:text-foreground text-xs flex items-center gap-1"
            >
              {copied ? (
                <>
                  <CheckIcon size={12} />
                  Copied
                </>
              ) : (
                <>
                  <CopyIcon size={12} />
                  Copy
                </>
              )}
            </button>
            <button className="p-1.5 rounded-lg glass-hover text-muted hover:text-foreground text-xs flex items-center gap-1">
              <RefreshIcon size={12} />
              Regenerate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  // Simple markdown-like rendering
  const paragraphs = content.split('\n\n');

  return (
    <>
      {paragraphs.map((paragraph, i) => {
        // Code blocks
        if (paragraph.startsWith('```')) {
          const lines = paragraph.split('\n');
          const language = lines[0].replace('```', '');
          const code = lines.slice(1, -1).join('\n');
          return (
            <pre
              key={i}
              className="bg-white/5 rounded-lg p-4 overflow-x-auto text-sm font-mono"
            >
              <code>{code || paragraph}</code>
            </pre>
          );
        }

        // Inline code
        const withInlineCode = paragraph.split(/`([^`]+)`/).map((part, j) => {
          if (j % 2 === 1) {
            return (
              <code
                key={j}
                className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-sm"
              >
                {part}
              </code>
            );
          }
          return part;
        });

        return (
          <p key={i} className="mb-3 last:mb-0 leading-relaxed">
            {withInlineCode}
          </p>
        );
      })}
    </>
  );
}

interface EmptyStateProps {
  onNewChat: () => void;
  showWelcome?: boolean;
}

function EmptyState({ onNewChat, showWelcome }: EmptyStateProps) {
  const suggestions = [
    'Explain quantum computing in simple terms',
    'Write a Python function to sort a list',
    'Help me brainstorm ideas for a birthday party',
    'What are the benefits of meditation?',
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center">
        {/* Logo */}
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-accent/20 flex items-center justify-center">
          <SparklesIcon size={32} className="text-accent" />
        </div>

        {/* Welcome text */}
        <h2 className="text-2xl font-semibold mb-2">
          {showWelcome ? 'How can I help you today?' : 'Welcome to OwnGPT'}
        </h2>
        <p className="text-muted mb-8">
          {showWelcome
            ? 'Start a conversation or try one of these suggestions'
            : 'Your private, locally-run AI assistant'}
        </p>

        {/* Suggestion cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={onNewChat}
              className="p-4 rounded-xl glass glass-hover text-left text-sm transition-all duration-200"
            >
              <p className="line-clamp-2">{suggestion}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
