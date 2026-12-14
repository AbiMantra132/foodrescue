import api from './axios';

export type ChatbotRole = 'penyedia' | 'pengelola' | 'admin';

export interface ChatbotAssistantMeta {
  role: ChatbotRole;
  assistant_type: string;
  assistant_label: string;
  configured_model: string;
  quick_prompts: string[];
  allowed_tools: string[];
  ai_provider: string;
  ai_ready: boolean;
  mongodb_extension_loaded: boolean;
  mongodb_package_installed: boolean;
  active_memory_driver: 'mongodb' | 'mysql_fallback';
}

export interface SupportChatMessage {
  id?: string | number;
  sender: 'user' | 'assistant' | 'system';
  message: string;
  tool_called?: string | null;
  model_used?: string | null;
  role?: string;
  assistant_type?: string;
  created_at?: string;
}

export interface ChatHistoryResponse {
  assistant?: ChatbotAssistantMeta;
  messages: SupportChatMessage[];
}

export interface SendChatResponse {
  assistant?: ChatbotAssistantMeta;
  reply?: string;
  tool_called?: string | null;
  model_used?: string | null;
  user_message?: SupportChatMessage;
  assistant_message?: SupportChatMessage;
}

export const chatService = {
  getStatus: async (): Promise<ChatbotAssistantMeta> => {
    const response = await api.get<{ data: ChatbotAssistantMeta }>('/chat/status');
    return response.data.data;
  },

  getChatHistory: async (): Promise<ChatHistoryResponse> => {
    const response = await api.get<{ data: ChatHistoryResponse }>('/chat/history');
    return {
      assistant: response.data?.data?.assistant,
      messages: response.data?.data?.messages ?? [],
    };
  },

  sendChatMessage: async (message: string): Promise<SendChatResponse> => {
    const response = await api.post<{ data: SendChatResponse }>(
      '/chat/send',
      { message },
      { timeout: 65000 }
    );
    return response.data?.data ?? {};
  },

  resetChat: async (): Promise<void> => {
    await api.post('/chat/reset');
  },
};
