'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { truncateText } from '@/lib/utils';
import {
  PlusIcon,
  MessageIcon,
  BrainIcon,
  SettingsIcon,
  TrashIcon,
  ChevronLeftIcon,
  UserIcon,
  LogOutIcon,
  SparklesIcon,
} from './Icons';

export default function Sidebar() {
  const { state, dispatch, createNewChat, selectChat } = useApp();
  const { chats, activeChat, sidebarOpen, memories } = state;

  const handleNewChat = () => {
    createNewChat();
  };

  const handleDeleteChat = (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    dispatch({ type: 'DELETE_CHAT', payload: chatId });
  };

  const groupedChats = React.useMemo(() => {
    const today: typeof chats = [];
    const yesterday: typeof chats = [];
    const thisWeek: typeof chats = [];
    const older: typeof chats = [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
    const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

    chats.forEach((chat) => {
      const chatDate = new Date(chat.updatedAt);
      if (chatDate >= todayStart) {
        today.push(chat);
      } else if (chatDate >= yesterdayStart) {
        yesterday.push(chat);
      } else if (chatDate >= weekStart) {
        thisWeek.push(chat);
      } else {
        older.push(chat);
      }
    });

    return { today, yesterday, thisWeek, older };
  }, [chats]);

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => dispatch({ type: 'SET_SIDEBAR_OPEN', payload: false })}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:relative inset-y-0 left-0 z-50
          w-72 glass flex flex-col
          transform transition-transform duration-300 ease-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-0 lg:opacity-0'}
        `}
      >
        {/* Header */}
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center justify-between mb-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-cyan-500 rounded-lg blur opacity-50 group-hover:opacity-75 transition-opacity" />
                <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
                  <SparklesIcon size={16} className="text-white" />
                </div>
              </div>
              <span className="text-lg font-semibold tracking-tight">OwnGPT</span>
            </Link>
            <button
              onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
              className="p-2 rounded-lg glass-hover lg:hidden"
              aria-label="Close sidebar"
            >
              <ChevronLeftIcon size={18} />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl liquid-glass text-sm font-medium"
          >
            <PlusIcon size={18} />
            New Chat
          </button>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {groupedChats.today.length > 0 && (
            <ChatGroup
              title="Today"
              chats={groupedChats.today}
              activeChat={activeChat}
              onSelect={selectChat}
              onDelete={handleDeleteChat}
            />
          )}
          {groupedChats.yesterday.length > 0 && (
            <ChatGroup
              title="Yesterday"
              chats={groupedChats.yesterday}
              activeChat={activeChat}
              onSelect={selectChat}
              onDelete={handleDeleteChat}
            />
          )}
          {groupedChats.thisWeek.length > 0 && (
            <ChatGroup
              title="This Week"
              chats={groupedChats.thisWeek}
              activeChat={activeChat}
              onSelect={selectChat}
              onDelete={handleDeleteChat}
            />
          )}
          {groupedChats.older.length > 0 && (
            <ChatGroup
              title="Older"
              chats={groupedChats.older}
              activeChat={activeChat}
              onSelect={selectChat}
              onDelete={handleDeleteChat}
            />
          )}

          {chats.length === 0 && (
            <div className="text-center text-muted py-8">
              <MessageIcon className="mx-auto mb-3 opacity-50" size={32} />
              <p className="text-sm">No conversations yet</p>
              <p className="text-xs mt-1 opacity-70">Start a new chat to begin</p>
            </div>
          )}
        </div>

        {/* Memory Indicator */}
        <div className="p-3 border-t border-white/5">
          <button
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg glass-hover text-sm"
            onClick={() => dispatch({ type: 'TOGGLE_SETTINGS' })}
          >
            <BrainIcon size={18} className="text-accent" />
            <div className="flex-1 text-left">
              <span className="text-xs text-muted">Memory</span>
              <p className="text-sm">{memories.length} items stored</p>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-white/5 space-y-1">
          <Link
            href="/"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg glass-hover text-sm"
          >
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Home
          </Link>
          <button
            onClick={() => dispatch({ type: 'TOGGLE_SETTINGS' })}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg glass-hover text-sm"
          >
            <SettingsIcon size={18} />
            Settings
          </button>
          <Link
            href="/about"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg glass-hover text-sm"
          >
            <UserIcon size={18} />
            About
          </Link>
          <Link
            href="/contact"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg glass-hover text-sm"
          >
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Contact
          </Link>
        </div>
      </aside>
    </>
  );
}

interface ChatGroupProps {
  title: string;
  chats: {
    id: string;
    title: string;
    messages: { content: string }[];
    updatedAt: Date;
  }[];
  activeChat: { id: string } | null;
  onSelect: (id: string) => void;
  onDelete: (e: React.MouseEvent, id: string) => void;
}

function ChatGroup({ title, chats, activeChat, onSelect, onDelete }: ChatGroupProps) {
  return (
    <div>
      <h3 className="text-xs font-medium text-muted px-2 mb-2 uppercase tracking-wider">
        {title}
      </h3>
      <div className="space-y-1">
        {chats.map((chat) => (
          <button
            key={chat.id}
            onClick={() => onSelect(chat.id)}
            className={`
              w-full group flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm
              transition-all duration-200
              ${activeChat?.id === chat.id
                ? 'bg-white/10 border border-white/10'
                : 'glass-hover'
              }
            `}
          >
            <MessageIcon size={16} className="shrink-0 text-muted" />
            <div className="flex-1 min-w-0">
              <p className="truncate font-medium">{truncateText(chat.title, 24)}</p>
              {chat.messages.length > 0 && (
                <p className="truncate text-xs text-muted mt-0.5">
                  {truncateText(chat.messages[chat.messages.length - 1]?.content || '', 30)}
                </p>
              )}
            </div>
            <button
              onClick={(e) => onDelete(e, chat.id)}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 text-muted hover:text-error transition-all"
              aria-label="Delete chat"
            >
              <TrashIcon size={14} />
            </button>
          </button>
        ))}
      </div>
    </div>
  );
}
