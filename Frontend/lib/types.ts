// Chat Types
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  attachments?: Attachment[];
  webSources?: WebSource[];  // Sources used from web search
}

export interface Attachment {
  id: string;
  type: 'image' | 'pdf' | 'doc';
  name: string;
  url: string;
  size: number;
}

export interface WebSource {
  url: string;
  title: string;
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
  category?: 'preferences' | 'writing_style' | 'rules' | 'general';
  createdAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Document Types
export interface UserDocument {
  id: string;
  filename: string;
  type: string;
  has_text: boolean;
  text_preview: string | null;
  created_at: string;
}
