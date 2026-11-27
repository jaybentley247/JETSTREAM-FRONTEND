import {
  CHAT_TOKEN_HEADER,
  type ChatMessage,
  type ChatStartResult,
  type PublicChatConversation,
} from '@jetstream-express/shared';

/** Same origin in development (Vite proxies /api). Set VITE_API_BASE_URL if the API lives elsewhere. */
const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? '';

const STORAGE_KEY = 'jetstream-express.chat';

/** The visitor's way back into their chat after a reload. */
export interface StoredChat {
  id: string;
  token: string;
  /** Id of the newest message the visitor has seen with the window open. */
  seenId?: string;
}

export function readStoredChat(): StoredChat | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StoredChat>;
    return typeof value.id === 'string' && typeof value.token === 'string'
      ? { id: value.id, token: value.token, seenId: value.seenId }
      : null;
  } catch {
    return null;
  }
}

export function writeStoredChat(chat: StoredChat | null) {
  try {
    if (chat) localStorage.setItem(STORAGE_KEY, JSON.stringify(chat));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or blocked storage: the chat still works until the page is reloaded.
  }
}

/** Every way a chat request can end; the widget shows one translated message for each. */
export type ChatProblem =
  'invalid' | 'invalid-email' | 'rate-limited' | 'ended' | 'gone' | 'unavailable';

export type ChatResult<T> = { ok: true; data: T } | { ok: false; problem: ChatProblem };

async function request<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<ChatResult<T>> {
  const { token, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/chat${path}`, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { [CHAT_TOKEN_HEADER]: token } : {}),
      },
    });
  } catch {
    return { ok: false, problem: 'unavailable' };
  }
  const body = (await res.json().catch(() => null)) as
    (T & { error?: { code?: string; details?: { issues?: { field: string }[] } } }) | null;
  if (res.ok && body) return { ok: true, data: body };
  if (res.status === 400 && body?.error?.code === 'VALIDATION_ERROR') {
    const emailOnly = body.error.details?.issues?.every((i) => i.field === 'email');
    return { ok: false, problem: emailOnly ? 'invalid-email' : 'invalid' };
  }
  if (res.status === 429) return { ok: false, problem: 'rate-limited' };
  if (res.status === 409) return { ok: false, problem: 'ended' };
  // 404 with a JSON error from our API: the chat no longer exists (or the token is wrong).
  if (res.status === 404 && body?.error) return { ok: false, problem: 'gone' };
  return { ok: false, problem: 'unavailable' };
}

export const startChat = (input: {
  name: string;
  email: string;
  message: string;
  pagePath: string;
}) => request<ChatStartResult>('/conversations', { method: 'POST', body: JSON.stringify(input) });

export const fetchChat = (chat: StoredChat, after?: string, signal?: AbortSignal) =>
  request<PublicChatConversation>(
    `/conversations/${chat.id}${after ? `?after=${encodeURIComponent(after)}` : ''}`,
    { token: chat.token, signal },
  );

export const sendChatMessage = (chat: StoredChat, body: string) =>
  request<{ message: ChatMessage }>(`/conversations/${chat.id}/messages`, {
    method: 'POST',
    token: chat.token,
    body: JSON.stringify({ body }),
  });

/** Add new messages, dropping ones already shown, oldest first. */
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  if (incoming.length === 0) return current;
  const known = new Set(current.map((m) => m.id));
  const fresh = incoming.filter((m) => !known.has(m.id));
  if (fresh.length === 0) return current;
  return [...current, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
