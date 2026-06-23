import { ApiResponse, Chat, Message, Settings, User, Memory, ConnectionStatus } from './types';

// API Configuration
// Backend runs on port 8000, can be overridden with env var (e.g., ngrok URL)
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const OLLAMA_URL = process.env.NEXT_PUBLIC_OLLAMA_URL || 'http://localhost:11434';

// Default user ID for local-first usage (can be changed for multi-user)
const DEFAULT_USER_ID = process.env.NEXT_PUBLIC_USER_ID || 'local-user';

// Generic fetch wrapper with error handling
async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit,
  baseUrl: string = API_URL
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

// Connection Status
export async function checkOllamaConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/tags`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function checkBackendConnection(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  const [ollamaConnected, backendConnected] = await Promise.all([
    checkOllamaConnection(),
    checkBackendConnection(),
  ]);

  return {
    ollama: ollamaConnected ? 'connected' : 'disconnected',
    backend: backendConnected ? 'connected' : 'disconnected',
  };
}

// Chat API
export async function getChats(): Promise<ApiResponse<Chat[]>> {
  return fetchApi<Chat[]>('/api/chats');
}

export async function getChat(id: string): Promise<ApiResponse<Chat>> {
  return fetchApi<Chat>(`/api/chats/${id}`);
}

export async function createChat(title?: string): Promise<ApiResponse<Chat>> {
  return fetchApi<Chat>('/api/chats', {
    method: 'POST',
    body: JSON.stringify({ title: title || 'New Chat' }),
  });
}

export async function updateChat(id: string, data: Partial<Chat>): Promise<ApiResponse<Chat>> {
  return fetchApi<Chat>(`/api/chats/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteChat(id: string): Promise<ApiResponse<void>> {
  return fetchApi<void>(`/api/chats/${id}`, {
    method: 'DELETE',
  });
}

// Message API
export async function sendMessage(
  chatId: string,
  content: string,
  attachments?: File[]
): Promise<ApiResponse<Message>> {
  const formData = new FormData();
  formData.append('content', content);
  formData.append('chatId', chatId);

  if (attachments) {
    attachments.forEach((file) => {
      formData.append('attachments', file);
    });
  }

  try {
    const response = await fetch(`${API_URL}/api/messages`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

// Stream chat completion (via Backend with memory support)
export async function* streamChatCompletion(
  messages: { role: string; content: string }[],
  model: string = 'qwen2.5:14b',
  systemPrompt?: string,
  userId: string = DEFAULT_USER_ID,
  includeMemory: boolean = true
): AsyncGenerator<string, void, unknown> {
  const payload = {
    user_id: userId,
    model,
    messages: systemPrompt
      ? [{ role: 'system', content: systemPrompt }, ...messages]
      : messages,
    stream: true,
    include_memory: includeMemory,
  };

  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No reader available');

    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(Boolean);

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') return;
          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              yield parsed.content;
            }
          } catch {
            // Skip invalid JSON lines
          }
        }
      }
    }
  } catch (error) {
    console.error('Stream error:', error);
    throw error;
  }
}

// Non-streaming chat completion
export async function sendChatMessage(
  messages: { role: string; content: string }[],
  model: string = 'qwen2.5:14b',
  systemPrompt?: string,
  userId: string = DEFAULT_USER_ID,
  includeMemory: boolean = true
): Promise<ApiResponse<{ response: string; model: string }>> {
  const payload = {
    user_id: userId,
    model,
    messages: systemPrompt
      ? [{ role: 'system', content: systemPrompt }, ...messages]
      : messages,
    stream: false,
    include_memory: includeMemory,
  };

  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

// User API
export async function getCurrentUser(): Promise<ApiResponse<User>> {
  return fetchApi<User>('/api/user');
}

export async function login(email: string, password: string): Promise<ApiResponse<User>> {
  return fetchApi<User>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(): Promise<ApiResponse<void>> {
  return fetchApi<void>('/api/auth/logout', {
    method: 'POST',
  });
}

export async function register(
  email: string,
  password: string,
  name?: string
): Promise<ApiResponse<User>> {
  return fetchApi<User>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

// Settings API
export async function getSettings(): Promise<ApiResponse<Settings>> {
  return fetchApi<Settings>('/api/settings');
}

export async function updateSettings(settings: Partial<Settings>): Promise<ApiResponse<Settings>> {
  return fetchApi<Settings>('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify(settings),
  });
}

// Memory API (connects to backend)
export async function getMemories(userId: string = DEFAULT_USER_ID): Promise<ApiResponse<Memory[]>> {
  try {
    const response = await fetch(`${API_URL}/memory/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch memories');
    const data = await response.json();
    return { success: true, data: data.memories || [] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch memories',
    };
  }
}

export async function addMemory(
  key: string,
  value: string,
  category: 'preferences' | 'writing_style' | 'rules' | 'general' = 'general',
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<Memory>> {
  try {
    const response = await fetch(`${API_URL}/memory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, key, value, category }),
    });
    if (!response.ok) throw new Error('Failed to add memory');
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add memory',
    };
  }
}

export async function deleteMemory(
  key: string,
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<void>> {
  try {
    const response = await fetch(`${API_URL}/memory/${userId}/${key}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete memory');
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete memory',
    };
  }
}

// Chat History API
export async function getChatHistory(
  userId: string = DEFAULT_USER_ID,
  limit: number = 50
): Promise<ApiResponse<{ history: Message[]; count: number }>> {
  try {
    const response = await fetch(`${API_URL}/history/${userId}?limit=${limit}`);
    if (!response.ok) throw new Error('Failed to fetch history');
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch history',
    };
  }
}

// File Upload API
export async function uploadPDF(
  file: File,
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<{ file_id: string; extracted_text: string }>> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('user_id', userId);

  try {
    const response = await fetch(`${API_URL}/upload/pdf`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to upload PDF');
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload PDF',
    };
  }
}

export async function uploadImage(
  file: File,
  prompt: string = 'Describe this image in detail.',
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<{ file_id: string; extracted_text: string }>> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('user_id', userId);
  formData.append('prompt', prompt);

  try {
    const response = await fetch(`${API_URL}/upload/image`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to upload image');
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload image',
    };
  }
}

// Ollama Models (via backend)
export async function getOllamaModels(): Promise<ApiResponse<string[]>> {
  try {
    const response = await fetch(`${API_URL}/models`);
    if (!response.ok) throw new Error('Failed to fetch models');
    const data = await response.json();
    return {
      success: true,
      data: data.models || [],
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch models',
    };
  }
}

// =============================================================================
// WEB SEARCH API (Opt-In)
// =============================================================================

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WebScrapeResult {
  context: string;
  sources: { url: string; title: string; word_count: number }[];
}

/**
 * Search the web using DuckDuckGo.
 * Returns results that user can approve before scraping.
 */
export async function webSearch(
  query: string,
  maxResults: number = 5
): Promise<ApiResponse<WebSearchResult[]>> {
  try {
    const response = await fetch(`${API_URL}/web/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, max_results: maxResults }),
    });
    if (!response.ok) throw new Error('Web search failed');
    const data = await response.json();
    return { success: true, data: data.results || [] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Web search failed',
    };
  }
}

/**
 * Scrape user-approved URLs and get RAG context.
 * User must explicitly approve URLs before calling this.
 */
export async function webScrape(
  urls: string[]
): Promise<ApiResponse<WebScrapeResult>> {
  try {
    const response = await fetch(`${API_URL}/web/scrape`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls, user_approved: true }),
    });
    if (!response.ok) throw new Error('Web scraping failed');
    const data = await response.json();
    return {
      success: true,
      data: { context: data.context, sources: data.sources },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Web scraping failed',
    };
  }
}

/**
 * Chat with web context (RAG-enhanced).
 */
export async function webEnhancedChat(
  messages: { role: string; content: string }[],
  webContext: string,
  webSources: { url: string; title: string }[],
  model: string = 'qwen2.5:14b',
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<{ response: string; sources: { url: string; title: string }[] }>> {
  try {
    const response = await fetch(`${API_URL}/web/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: userId,
        messages,
        model,
        web_context: webContext,
        web_sources: webSources,
        stream: false,
        include_memory: true,
      }),
    });
    if (!response.ok) throw new Error('Web-enhanced chat failed');
    const data = await response.json();
    return {
      success: true,
      data: { response: data.response, sources: data.sources || [] },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Web-enhanced chat failed',
    };
  }
}

// =============================================================================
// DOCUMENT MANAGEMENT API
// =============================================================================

export interface UserDocument {
  id: string;
  filename: string;
  type: string;
  has_text: boolean;
  text_preview: string | null;
  created_at: string;
}

/**
 * Get all uploaded documents for a user.
 */
export async function getUserDocuments(
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<UserDocument[]>> {
  try {
    const response = await fetch(`${API_URL}/documents/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch documents');
    const data = await response.json();
    return { success: true, data: data.documents || [] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch documents',
    };
  }
}

/**
 * Delete a document.
 */
export async function deleteDocument(
  documentId: string,
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<void>> {
  try {
    const response = await fetch(`${API_URL}/documents/${userId}/${documentId}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete document');
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete document',
    };
  }
}

/**
 * Chat with specific documents as context.
 */
export async function chatWithDocuments(
  messages: { role: string; content: string }[],
  documentIds: string[],
  model: string = 'qwen2.5:14b',
  userId: string = DEFAULT_USER_ID
): Promise<ApiResponse<{ response: string; documents_used: string[] }>> {
  try {
    const response = await fetch(`${API_URL}/chat/with-docs?${documentIds.map(id => `document_ids=${id}`).join('&')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: userId,
        messages,
        model,
        stream: false,
        include_memory: true,
      }),
    });
    if (!response.ok) throw new Error('Chat with documents failed');
    const data = await response.json();
    return {
      success: true,
      data: { response: data.response, documents_used: data.documents_used || [] },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Chat with documents failed',
    };
  }
}

/**
 * Get image analysis capabilities info.
 */
export async function getImageAnalysisInfo(): Promise<ApiResponse<{
  image_support: boolean;
  available_multimodal_models: string[];
  recommended_models: Record<string, { vram: string; description: string; install: string }>;
}>> {
  try {
    const response = await fetch(`${API_URL}/image/info`);
    if (!response.ok) throw new Error('Failed to get image info');
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get image info',
    };
  }
}

// Export API URLs and user ID for external use
export const apiConfig = {
  API_URL,
  OLLAMA_URL,
  DEFAULT_USER_ID,
};
