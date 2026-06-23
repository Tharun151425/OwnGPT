'use client';

import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';
import { Chat, Message, Settings, ConnectionStatus, Memory } from '@/lib/types';
import { generateId } from '@/lib/utils';
import { checkOllamaConnection, checkBackendConnection } from '@/lib/api';

// State interface
interface AppState {
  // Chat state
  chats: Chat[];
  activeChat: Chat | null;
  isLoading: boolean;
  isStreaming: boolean;

  // Settings
  settings: Settings;

  // Connection status
  connectionStatus: ConnectionStatus;

  // Memory
  memories: Memory[];

  // UI state
  sidebarOpen: boolean;
  settingsOpen: boolean;
  personaEditorOpen: boolean;
}

// Action types
type Action =
  | { type: 'SET_CHATS'; payload: Chat[] }
  | { type: 'SET_ACTIVE_CHAT'; payload: Chat | null }
  | { type: 'ADD_CHAT'; payload: Chat }
  | { type: 'UPDATE_CHAT'; payload: { id: string; updates: Partial<Chat> } }
  | { type: 'DELETE_CHAT'; payload: string }
  | { type: 'ADD_MESSAGE'; payload: { chatId: string; message: Message } }
  | { type: 'UPDATE_MESSAGE'; payload: { chatId: string; messageId: string; content: string } }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_STREAMING'; payload: boolean }
  | { type: 'SET_SETTINGS'; payload: Partial<Settings> }
  | { type: 'SET_CONNECTION_STATUS'; payload: Partial<ConnectionStatus> }
  | { type: 'SET_MEMORIES'; payload: Memory[] }
  | { type: 'ADD_MEMORY'; payload: Memory }
  | { type: 'DELETE_MEMORY'; payload: string }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_SIDEBAR_OPEN'; payload: boolean }
  | { type: 'TOGGLE_SETTINGS' }
  | { type: 'TOGGLE_PERSONA_EDITOR' };

// Initial state
const initialState: AppState = {
  chats: [],
  activeChat: null,
  isLoading: false,
  isStreaming: false,
  settings: {
    offlineMode: true,
    allowWebLookup: false,
    systemPrompt: 'You are a helpful AI assistant.',
    model: 'llama2',
  },
  connectionStatus: {
    ollama: 'checking',
    backend: 'checking',
  },
  memories: [],
  sidebarOpen: true,
  settingsOpen: false,
  personaEditorOpen: false,
};

// Reducer
function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_CHATS':
      return { ...state, chats: action.payload };

    case 'SET_ACTIVE_CHAT':
      return { ...state, activeChat: action.payload };

    case 'ADD_CHAT':
      return { ...state, chats: [action.payload, ...state.chats] };

    case 'UPDATE_CHAT':
      return {
        ...state,
        chats: state.chats.map((chat) =>
          chat.id === action.payload.id
            ? { ...chat, ...action.payload.updates }
            : chat
        ),
        activeChat:
          state.activeChat?.id === action.payload.id
            ? { ...state.activeChat, ...action.payload.updates }
            : state.activeChat,
      };

    case 'DELETE_CHAT':
      return {
        ...state,
        chats: state.chats.filter((chat) => chat.id !== action.payload),
        activeChat:
          state.activeChat?.id === action.payload ? null : state.activeChat,
      };

    case 'ADD_MESSAGE':
      return {
        ...state,
        chats: state.chats.map((chat) =>
          chat.id === action.payload.chatId
            ? {
                ...chat,
                messages: [...chat.messages, action.payload.message],
                updatedAt: new Date(),
              }
            : chat
        ),
        activeChat:
          state.activeChat?.id === action.payload.chatId
            ? {
                ...state.activeChat,
                messages: [...state.activeChat.messages, action.payload.message],
                updatedAt: new Date(),
              }
            : state.activeChat,
      };

    case 'UPDATE_MESSAGE':
      return {
        ...state,
        chats: state.chats.map((chat) =>
          chat.id === action.payload.chatId
            ? {
                ...chat,
                messages: chat.messages.map((msg) =>
                  msg.id === action.payload.messageId
                    ? { ...msg, content: action.payload.content }
                    : msg
                ),
              }
            : chat
        ),
        activeChat:
          state.activeChat?.id === action.payload.chatId
            ? {
                ...state.activeChat,
                messages: state.activeChat.messages.map((msg) =>
                  msg.id === action.payload.messageId
                    ? { ...msg, content: action.payload.content }
                    : msg
                ),
              }
            : state.activeChat,
      };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'SET_STREAMING':
      return { ...state, isStreaming: action.payload };

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case 'SET_CONNECTION_STATUS':
      return {
        ...state,
        connectionStatus: { ...state.connectionStatus, ...action.payload },
      };

    case 'SET_MEMORIES':
      return { ...state, memories: action.payload };

    case 'ADD_MEMORY':
      return { ...state, memories: [...state.memories, action.payload] };

    case 'DELETE_MEMORY':
      return {
        ...state,
        memories: state.memories.filter((m) => m.id !== action.payload),
      };

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };

    case 'SET_SIDEBAR_OPEN':
      return { ...state, sidebarOpen: action.payload };

    case 'TOGGLE_SETTINGS':
      return { ...state, settingsOpen: !state.settingsOpen };

    case 'TOGGLE_PERSONA_EDITOR':
      return { ...state, personaEditorOpen: !state.personaEditorOpen };

    default:
      return state;
  }
}

// Context
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  // Convenience methods
  createNewChat: () => Chat;
  selectChat: (chatId: string) => void;
  sendMessage: (content: string, attachments?: File[]) => Promise<void>;
  checkConnections: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Check connections on mount and periodically
  const checkConnections = useCallback(async () => {
    dispatch({ type: 'SET_CONNECTION_STATUS', payload: { ollama: 'checking', backend: 'checking' } });
    
    const [ollamaConnected, backendConnected] = await Promise.all([
      checkOllamaConnection(),
      checkBackendConnection(),
    ]);

    dispatch({
      type: 'SET_CONNECTION_STATUS',
      payload: {
        ollama: ollamaConnected ? 'connected' : 'disconnected',
        backend: backendConnected ? 'connected' : 'disconnected',
      },
    });
  }, []);

  useEffect(() => {
    checkConnections();
    const interval = setInterval(checkConnections, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [checkConnections]);

  // Load chats from localStorage on mount
  useEffect(() => {
    const savedChats = localStorage.getItem('owngpt-chats');
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        dispatch({ type: 'SET_CHATS', payload: parsed });
      } catch (e) {
        console.error('Failed to parse saved chats:', e);
      }
    }

    const savedSettings = localStorage.getItem('owngpt-settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        dispatch({ type: 'SET_SETTINGS', payload: parsed });
      } catch (e) {
        console.error('Failed to parse saved settings:', e);
      }
    }
  }, []);

  // Save chats to localStorage when they change
  useEffect(() => {
    localStorage.setItem('owngpt-chats', JSON.stringify(state.chats));
  }, [state.chats]);

  // Save settings to localStorage when they change
  useEffect(() => {
    localStorage.setItem('owngpt-settings', JSON.stringify(state.settings));
  }, [state.settings]);

  const createNewChat = useCallback(() => {
    const newChat: Chat = {
      id: generateId(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    dispatch({ type: 'ADD_CHAT', payload: newChat });
    dispatch({ type: 'SET_ACTIVE_CHAT', payload: newChat });
    return newChat;
  }, []);

  const selectChat = useCallback((chatId: string) => {
    const chat = state.chats.find((c) => c.id === chatId);
    if (chat) {
      dispatch({ type: 'SET_ACTIVE_CHAT', payload: chat });
    }
  }, [state.chats]);

  const sendMessage = useCallback(async (content: string, attachments?: File[]) => {
    if (!state.activeChat) return;

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content,
      timestamp: new Date(),
      attachments: attachments?.map((file) => ({
        id: generateId(),
        type: file.type.startsWith('image/') ? 'image' : file.type === 'application/pdf' ? 'pdf' : 'doc',
        name: file.name,
        url: URL.createObjectURL(file),
        size: file.size,
      })),
    };

    dispatch({
      type: 'ADD_MESSAGE',
      payload: { chatId: state.activeChat.id, message: userMessage },
    });

    // Update chat title if it's the first message
    if (state.activeChat.messages.length === 0) {
      const title = content.slice(0, 30) + (content.length > 30 ? '...' : '');
      dispatch({
        type: 'UPDATE_CHAT',
        payload: { id: state.activeChat.id, updates: { title } },
      });
    }
  }, [state.activeChat]);

  const value = {
    state,
    dispatch,
    createNewChat,
    selectChat,
    sendMessage,
    checkConnections,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// Hook
export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
