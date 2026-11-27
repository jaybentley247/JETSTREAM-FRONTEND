/**
 * Live chat: a website visitor talks to staff in real time. The visitor uses
 * the chat bubble on the public site; staff answer from /admin/chat.
 *
 * No Zod here (see schemas.ts), so the public website can use these without
 * downloading the validation library.
 */

/** Must match the ChatStatus enum in Backend/prisma/schema.prisma. */
export const CHAT_STATUSES = ['OPEN', 'CLOSED'] as const;
export type ChatStatus = (typeof CHAT_STATUSES)[number];

/** Must match the ChatSender enum in the Prisma schema. */
export const CHAT_SENDERS = ['VISITOR', 'STAFF', 'SYSTEM'] as const;
export type ChatSender = (typeof CHAT_SENDERS)[number];

export const CHAT_VIEWS = ['open', 'closed', 'all'] as const;
export type ChatView = (typeof CHAT_VIEWS)[number];

export const CHAT_VIEW_LABELS: Record<ChatView, string> = {
  open: 'Open',
  closed: 'Closed',
  all: 'All',
};

/**
 * The visitor proves a conversation is theirs with a random token, sent in
 * this header. The API stores only its SHA-256 hash.
 */
export const CHAT_TOKEN_HEADER = 'X-Chat-Token';

export const CHAT_MESSAGE_MAX_LENGTH = 2000;

/** How often the open chat window and the admin thread ask for new messages. */
export const CHAT_POLL_MS = 3000;

/** A visitor seen within this window counts as "on the site now". */
export const CHAT_ONLINE_WINDOW_MS = 45_000;

/** Text of the automatic messages, so the website can translate them by code. */
export const CHAT_SYSTEM_CODES = ['CLOSED_BY_STAFF', 'REOPENED_BY_STAFF'] as const;
export type ChatSystemCode = (typeof CHAT_SYSTEM_CODES)[number];

export interface ChatMessage {
  id: string;
  sender: ChatSender;
  /** For SYSTEM messages: one of CHAT_SYSTEM_CODES. */
  body: string;
  /** Staff messages: the staff member's first name. Otherwise null. */
  staffName: string | null;
  createdAt: string;
}

/** What the visitor's browser sees. Never staff-only details. */
export interface PublicChatConversation {
  id: string;
  status: ChatStatus;
  /** Oldest first. With ?after=, only messages from that time on. */
  messages: ChatMessage[];
}

export interface ChatStartResult {
  conversation: PublicChatConversation;
  /** Keep it: it's the only way back into this conversation. Shown once. */
  token: string;
}

/** One row in the admin chat inbox. */
export interface AdminChatSummary {
  id: string;
  visitorName: string;
  visitorEmail: string | null;
  status: ChatStatus;
  /** The website page the visitor started from. */
  pagePath: string | null;
  lastMessagePreview: string;
  lastMessageAt: string;
  /** Visitor messages no staff member has opened yet. */
  unread: number;
  visitorLastSeenAt: string;
  createdAt: string;
}

export interface AdminChatList {
  items: AdminChatSummary[];
}

export interface AdminChatDetail extends AdminChatSummary {
  /** Oldest first. With ?after=, only messages from that time on. */
  messages: ChatMessage[];
}

export interface AdminChatUnread {
  /** Open conversations with at least one unread visitor message. */
  conversations: number;
}
