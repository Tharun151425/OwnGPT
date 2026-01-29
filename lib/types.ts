// Chat Types
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  type: 'image' | 'pdf' | 'doc';
  name: string;
  url: string;
  size: number;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

// User Types
export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  createdAt: Date;
}

// Settings Types
export interface Settings {
  offlineMode: boolean;
  allowWebLookup: boolean;
  systemPrompt: string;
  model: string;
}

// Status Types
export interface ConnectionStatus {
  ollama: 'connected' | 'disconnected' | 'checking';
  backend: 'connected' | 'disconnected' | 'checking';
}

// Memory Types
export interface Memory {
  id: string;
  key: string;
  value: string;
  createdAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
