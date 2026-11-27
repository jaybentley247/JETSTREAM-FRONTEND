import type {
  AdminChatDetail,
  AdminChatList,
  AdminChatUnread,
  ChatMessage,
  ChatStatus,
  ChatView,
} from '@jetstream-express/shared';
import { useEffect, useMemo, useState } from 'react';
import { AdminApiError, adminRequest } from '../api';
import { useAuth } from '../auth-context';

/**
 * Live chat API calls, bound to the signed-in session: every change carries
 * the CSRF token, and a 401 (session ended) sends the user back to sign-in.
 */
export function useChatApi() {
  const { state, sessionEnded } = useAuth();
  const csrfToken = state.status === 'authenticated' ? state.info.csrfToken : undefined;

  return useMemo(() => {
    async function send<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal) {
      try {
        return await adminRequest<T>(`/chat${path}`, { method, body, csrfToken, signal });
      } catch (error) {
        if (error instanceof AdminApiError && error.status === 401) sessionEnded();
        throw error;
      }
    }
    return {
      list: (view: ChatView, signal?: AbortSignal) =>
        send<AdminChatList>(`?view=${view}`, 'GET', undefined, signal).then((r) => r.items),
      unread: (signal?: AbortSignal) => send<AdminChatUnread>('/unread', 'GET', undefined, signal),
      get: (id: string, after?: string, signal?: AbortSignal) =>
        send<AdminChatDetail>(
          `/${id}${after ? `?after=${encodeURIComponent(after)}` : ''}`,
          'GET',
          undefined,
          signal,
        ),
      markRead: (id: string) => send<void>(`/${id}/read`, 'POST'),
      reply: (id: string, body: string) =>
        send<{ message: ChatMessage }>(`/${id}/messages`, 'POST', { body }).then((r) => r.message),
      setStatus: (id: string, status: ChatStatus) =>
        send<AdminChatDetail>(`/${id}`, 'PATCH', { status }),
    };
  }, [csrfToken, sessionEnded]);
}

/** How often the admin header checks for chats waiting for an answer. */
const UNREAD_POLL_MS = 10_000;

/**
 * Number of open chats with unread visitor messages, kept fresh for the nav
 * badge. Also shows it in the browser tab title, so a waiting customer is
 * noticed from another tab.
 */
export function useChatUnread(enabled: boolean) {
  const api = useChatApi();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const result = await api.unread(controller.signal);
        setCount(result.conversations);
      } catch {
        // Keep the last known count; try again on the next tick.
      }
      if (!controller.signal.aborted) timer = setTimeout(tick, UNREAD_POLL_MS);
    };
    void tick();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [api, enabled]);

  useEffect(() => {
    if (!enabled || count === 0) return;
    const original = document.title.replace(/^\(\d+\) /, '');
    document.title = `(${count}) ${original}`;
    return () => {
      document.title = original;
    };
  }, [count, enabled]);

  return enabled ? count : 0;
}
