export type ChatErrorCode =
  | 'API_KEY_MISSING'
  | 'API_KEY_INVALID'
  | 'MODEL_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'UNSUPPORTED_MODEL'
  | 'NETWORK_ERROR'
  | 'INVALID_REQUEST'
  | 'API_ERROR';

export interface ChatProviderStatus {
  configured: boolean;
  keyValid: boolean;
  ready: boolean;
  errorCode?: ChatErrorCode;
  statusMessage?: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'pdf' | 'text' | 'unsupported';
  data?: string;
  previewUrl?: string;
  unsupportedReason?: string;
}

export interface ChatErrorInfo {
  message: string;
  code?: ChatErrorCode;
  allModelsFailed?: boolean;
  retryAfterSeconds?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  attachments?: ChatAttachment[];
  status?: 'streaming' | 'complete' | 'error' | 'stopped';
  error?: string;
  errorCode?: ChatErrorCode;
  allModelsFailed?: boolean;
  retryAfterSeconds?: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}
