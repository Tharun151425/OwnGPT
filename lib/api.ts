import { ApiResponse, Chat, Message, Settings, User, Memory, ConnectionStatus } from './types';

// API Configuration
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const OLLAMA_URL = process.env.NEXT_PUBLIC_OLLAMA_URL || 'http://localhost:11434';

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

// Stream chat completion (for Ollama)
export async function* streamChatCompletion(
  messages: { role: string; content: string }[],
  model: string = 'llama2',
  systemPrompt?: string
): AsyncGenerator<string, void, unknown> {
  const payload = {
    model,
    messages: systemPrompt
      ? [{ role: 'system', content: systemPrompt }, ...messages]
      : messages,
    stream: true,
  };

  try {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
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
        try {
          const parsed = JSON.parse(line);
          if (parsed.message?.content) {
            yield parsed.message.content;
          }
        } catch {
          // Skip invalid JSON lines
        }
      }
    }
  } catch (error) {
    console.error('Stream error:', error);
    throw error;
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

// Memory API
export async function getMemories(): Promise<ApiResponse<Memory[]>> {
  return fetchApi<Memory[]>('/api/memories');
}

export async function addMemory(key: string, value: string): Promise<ApiResponse<Memory>> {
  return fetchApi<Memory>('/api/memories', {
    method: 'POST',
    body: JSON.stringify({ key, value }),
  });
}

export async function deleteMemory(id: string): Promise<ApiResponse<void>> {
  return fetchApi<void>(`/api/memories/${id}`, {
    method: 'DELETE',
  });
}

// Ollama Models
export async function getOllamaModels(): Promise<ApiResponse<string[]>> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/tags`);
    if (!response.ok) throw new Error('Failed to fetch models');
    const data = await response.json();
    return {
      success: true,
      data: data.models?.map((m: { name: string }) => m.name) || [],
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch models',
    };
  }
}

// Export API URLs for external use
export const apiConfig = {
  API_URL,
  OLLAMA_URL,
};
