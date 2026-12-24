"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/utils/axiosInstance";
import ChatInput from "@/shared/components/chats/chatinput";
import { useWebSocket } from "@/context/websocket-context";
import { useUser } from "@/hooks/useUser";

interface ChatItem {
  conversationId: string;
  sellerId?: string;
  name?: string;
  isOnline?: boolean;
  avatar?: {
    url?: string;
  } | null;
  seller?: {
    name?: string;
    online?: boolean;
    avatar?: {
      url?: string;
    } | null;
  };
  lastMessage?: {
    id?: string;
    content?: string | null;
    attachments?: string[];
    createdAt?: string;
  } | null;
  lastMessageAt?: string | null;
  unreadCount?: number;
}

interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  senderType: string;
  content?: string | null;
  text?: string | null;
  attachments?: string[];
  status?: string;
  createdAt?: string;
}

interface MessagesResponse {
  messages: MessageItem[];
  sellerId?: string;
  name?: string;
  avatar?: {
    url?: string;
  } | null;
  isOnline?: boolean;
  currentPage?: number;
  hasMore?: boolean;
}

const getLastMessage = (lastMessage?: ChatItem["lastMessage"]) => {
  if (!lastMessage) return "No messages yet";
  if (lastMessage.content) return lastMessage.content;
  if (lastMessage.attachments?.length) return "Attachment";
  return "No messages yet";
};

const formatMessageHour = (createdAt?: string) => {
  if (!createdAt) return "";
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const mergeMessagesWithoutDuplicates = (
  existing: MessageItem[],
  incoming: MessageItem
): MessageItem[] => {
  if (existing.some((item) => item.id === incoming.id)) {
    return existing;
  }

  const incomingText = (incoming.content ?? incoming.text ?? "").trim();
  const incomingTime = incoming.createdAt
    ? new Date(incoming.createdAt).getTime()
    : Date.now();

  const tempIndex = existing.findIndex((item) => {
    if (!item.id.startsWith("local-")) return false;
    const itemText = (item.content ?? item.text ?? "").trim();
    const itemTime = item.createdAt
      ? new Date(item.createdAt).getTime()
      : Date.now();
    return (
      item.senderId === incoming.senderId &&
      itemText === incomingText &&
      Math.abs(incomingTime - itemTime) < 15000
    );
  });

  if (tempIndex !== -1) {
    const next = [...existing];
    next[tempIndex] = incoming;
    return next;
  }

  return [...existing, incoming];
};

const AvatarBadge = ({
  name,
  url,
  isOnline,
  size = "md",
}: {
  name: string;
  url?: string;
  isOnline?: boolean;
  size?: "sm" | "md";
}) => {
  const initials = (name || "S").slice(0, 1).toUpperCase();
  const dimensions =
    size === "sm" ? "h-10 w-10 text-sm" : "h-11 w-11 text-base";

  return (
    <div className="relative shrink-0">
      {url ? (
        <img
          src={url}
          alt={name}
          className={`${dimensions} rounded-full border border-border bg-surface object-cover`}
        />
      ) : (
        <div
          className={`${dimensions} flex items-center justify-center rounded-full border border-primary/25 bg-primary/15 font-semibold text-primary`}
        >
          {initials}
        </div>
      )}

      {isOnline && (
        <span
          title="Online"
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white"
        />
      )}
    </div>
  );
};

const InboxSkeleton = ({ embedded = false }: { embedded?: boolean }) => (
  <div className={embedded ? "w-full" : "page-container py-6"}>
    <div className="grid h-[76vh] min-h-[540px] grid-cols-1 overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:grid-cols-[320px_1fr]">
      <div className="flex flex-col border-b border-border bg-surface md:border-b-0 md:border-r">
        <div className="space-y-3 border-b border-border bg-white p-4">
          <div className="h-5 w-24 animate-pulse rounded bg-border/70" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-border/60" />
        </div>
        <div className="space-y-3 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-border/70" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-border/70" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-border/50" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col bg-white">
        <div className="flex items-center gap-3 border-b border-border px-5 py-3.5">
          <div className="h-10 w-10 animate-pulse rounded-full bg-border/70" />
          <div className="space-y-1.5">
            <div className="h-4 w-32 animate-pulse rounded bg-border/70" />
            <div className="h-3 w-16 animate-pulse rounded bg-border/50" />
          </div>
        </div>
        <div className="flex-1 space-y-4 bg-surface/60 px-5 py-5">
          <div className="h-11 w-56 animate-pulse rounded-2xl rounded-bl-sm bg-border/60" />
          <div className="ml-auto h-12 w-64 animate-pulse rounded-2xl rounded-br-sm bg-primary/20" />
          <div className="h-14 w-72 animate-pulse rounded-2xl rounded-bl-sm bg-border/60" />
        </div>
        <div className="border-t border-border p-3">
          <div className="h-12 w-full animate-pulse rounded-2xl bg-border/60" />
        </div>
      </div>
    </div>
  </div>
);

interface InboxPageProps {
  initialConversationId?: string;
  embedded?: boolean;
}

function InboxContent({
  initialConversationId,
  embedded: embeddedProp = false,
}: InboxPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const { ws } = useWebSocket();
  const userHook = useUser() as {
    user?: { id?: string } | null;
    isLoading?: boolean;
  };
  const user = userHook?.user;
  const isUserLoading = Boolean(userHook?.isLoading);

  const urlConversationId = searchParams.get("conversationId");
  const shopId = searchParams.get("shopId");
  const embedded = embeddedProp || searchParams.get("embedded") === "true";

  const [chats, setChats] = useState<ChatItem[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatItem | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);

  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);

  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [conversationError, setConversationError] = useState("");

  const messageContainerRef = useRef<HTMLDivElement | null>(null);
  const creatingShopRef = useRef<string | null>(null);

  const isAuthenticated = Boolean(user?.id);

  useEffect(() => {
    if (isUserLoading) return;
    if (!isAuthenticated) {
      const params = new URLSearchParams();
      if (urlConversationId) params.set("conversationId", urlConversationId);
      if (shopId) params.set("shopId", shopId);
      if (embedded) params.set("embedded", "true");

      const queryString = params.toString();
      const target = queryString ? `/inbox?${queryString}` : "/inbox";
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [
    isAuthenticated,
    isUserLoading,
    router,
    urlConversationId,
    shopId,
    embedded,
  ]);

  const activeConversationId =
    urlConversationId ||
    selectedChat?.conversationId ||
    initialConversationId ||
    chats[0]?.conversationId ||
    null;

  const scrollToBottom = useCallback(() => {
    const container = messageContainerRef.current;
    if (!container) return;

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }, []);

  const markConversationSeen = useCallback(
    (targetConversationId: string) => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "MARK_AS_SEEN",
            conversationId: targetConversationId,
          })
        );
      }

      setChats((previous) =>
        previous.map((chat) =>
          chat.conversationId === targetConversationId
            ? { ...chat, unreadCount: 0 }
            : chat
        )
      );

      queryClient.setQueryData(
        ["user-conversations"],
        (previous: ChatItem[] | undefined) =>
          previous?.map((chat) =>
            chat.conversationId === targetConversationId
              ? { ...chat, unreadCount: 0 }
              : chat
          ) ?? []
      );
    },
    [ws, queryClient]
  );

  const {
    data: conversations = [],
    isLoading: isChatsLoading,
    isError: isChatsError,
    refetch: refetchChats,
  } = useQuery<ChatItem[]>({
    queryKey: ["user-conversations"],
    enabled: isAuthenticated,
    queryFn: async () => {
      const response = await axiosInstance.get(
        "/chatting/get-user-conversations"
      );
      return response.data.conversations ?? [];
    },
  });

  useEffect(() => {
    setChats(conversations);
  }, [conversations]);

  useEffect(() => {
    if (!isAuthenticated || !shopId) {
      creatingShopRef.current = null;
      setIsCreatingConversation(false);
      setConversationError("");
      return;
    }

    if (creatingShopRef.current === shopId) return;
    creatingShopRef.current = shopId;

    const createOrGetConversation = async () => {
      try {
        setIsCreatingConversation(true);
        setConversationError("");

        const response = await axiosInstance.post(
          "/chatting/create-user-conversation-group",
          { shopId }
        );

        const newConversationId = response.data?.conversation?.id;
        if (!newConversationId) {
          throw new Error("Conversation ID was not returned");
        }

        await queryClient.invalidateQueries({
          queryKey: ["user-conversations"],
        });

        creatingShopRef.current = null;

        router.replace(
          `/inbox?conversationId=${encodeURIComponent(
            newConversationId
          )}${embedded ? "&embedded=true" : ""}`
        );
      } catch (error) {
        console.error("Error creating conversation:", error);
        creatingShopRef.current = null;
        setConversationError(
          "Unable to open this conversation. Please try again."
        );
      } finally {
        setIsCreatingConversation(false);
      }
    };

    createOrGetConversation();
  }, [isAuthenticated, shopId, queryClient, router, embedded]);

  const {
    data: messagesResponse,
    isLoading: isMessagesLoading,
    isError: isMessagesError,
  } = useQuery<MessagesResponse>({
    queryKey: ["messages", activeConversationId],
    enabled: isAuthenticated && Boolean(activeConversationId) && !shopId,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const response = await axiosInstance.get(
        `/chatting/get-message/${activeConversationId}?page=1`
      );

      const rawMessages: MessageItem[] =
        response.data.messages ?? response.data.message ?? [];

      setPage(1);
      setHasMore(Boolean(response.data.hasMore));

      return {
        ...response.data,
        messages: [...rawMessages].reverse(),
      };
    },
  });

  useEffect(() => {
    setMessages(messagesResponse?.messages ?? []);
  }, [messagesResponse]);

  useEffect(() => {
    if (!activeConversationId) {
      setSelectedChat(null);
      return;
    }

    const matched = chats.find(
      (chat) => chat.conversationId === activeConversationId
    );
    if (matched) {
      setSelectedChat(matched);
      return;
    }

    if (messagesResponse) {
      setSelectedChat((current) =>
        current?.conversationId === activeConversationId
          ? current
          : {
              conversationId: activeConversationId,
              sellerId: messagesResponse.sellerId,
              name: messagesResponse.name,
              avatar: messagesResponse.avatar,
              isOnline: messagesResponse.isOnline,
              unreadCount: 0,
            }
      );
    }
  }, [activeConversationId, chats, messagesResponse]);

  useEffect(() => {
    if (activeConversationId && messagesResponse && !isMessagesLoading) {
      markConversationSeen(activeConversationId);
    }
  }, [
    activeConversationId,
    messagesResponse,
    isMessagesLoading,
    markConversationSeen,
  ]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages.length, scrollToBottom]);

  useEffect(() => {
    if (!ws || !isAuthenticated) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "new_message") {
          const incoming = data.payload ?? {};
          const targetConvId =
            incoming.conversationId ?? data.conversationId ?? "";

          if (!targetConvId) return;

          const incomingMessage: MessageItem = {
            id: incoming.id ?? `message-${Date.now()}`,
            conversationId: targetConvId,
            senderId: incoming.senderId ?? incoming.fromUserId ?? "",
            senderType: incoming.senderType ?? "seller",
            content: incoming.content ?? incoming.messageBody ?? "",
            text: incoming.content ?? incoming.messageBody ?? "",
            attachments: incoming.attachments ?? [],
            createdAt: incoming.createdAt ?? new Date().toISOString(),
          };

          const isCurrentConversation = activeConversationId === targetConvId;

          queryClient.setQueryData(
            ["messages", targetConvId],
            (old: MessagesResponse | undefined) => {
              const previous = old?.messages ?? [];
              return {
                ...(old ?? { messages: [] }),
                messages: mergeMessagesWithoutDuplicates(
                  previous,
                  incomingMessage
                ),
              };
            }
          );

          if (isCurrentConversation) {
            setMessages((previous) =>
              mergeMessagesWithoutDuplicates(previous, incomingMessage)
            );
            markConversationSeen(targetConvId);
            scrollToBottom();
          }

          setChats((previous) =>
            previous.map((chat) =>
              chat.conversationId === targetConvId
                ? {
                    ...chat,
                    lastMessage: {
                      id: incomingMessage.id,
                      content: incomingMessage.content,
                      attachments: incomingMessage.attachments,
                      createdAt: incomingMessage.createdAt,
                    },
                    lastMessageAt: incomingMessage.createdAt,
                    unreadCount: isCurrentConversation
                      ? 0
                      : (chat.unreadCount ?? 0) + 1,
                  }
                : chat
            )
          );
        }

        if (data.type === "unseen_count_update") {
          const payload = data.payload ?? data;
          const targetConvId = payload.conversationId;
          if (!targetConvId) return;

          const nextCount =
            activeConversationId === targetConvId
              ? 0
              : payload.count ?? payload.unreadCount ?? 0;

          setChats((previous) =>
            previous.map((chat) =>
              chat.conversationId === targetConvId
                ? { ...chat, unreadCount: nextCount }
                : chat
            )
          );

          queryClient.setQueryData(
            ["user-conversations"],
            (previous: ChatItem[] | undefined) =>
              previous?.map((chat) =>
                chat.conversationId === targetConvId
                  ? { ...chat, unreadCount: nextCount }
                  : chat
              ) ?? []
          );
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    };

    ws.addEventListener("message", handleMessage);
    return () => {
      ws.removeEventListener("message", handleMessage);
    };
  }, [
    ws,
    isAuthenticated,
    activeConversationId,
    queryClient,
    markConversationSeen,
    scrollToBottom,
  ]);

  const handleSelectChat = (chat: ChatItem) => {
    setSelectedChat(chat);
    markConversationSeen(chat.conversationId);

    if (!embedded) {
      router.push(
        `/inbox?conversationId=${encodeURIComponent(chat.conversationId)}`
      );
    }
  };

  const handleSendMessage = (event?: React.FormEvent) => {
    event?.preventDefault();

    if ((!message.trim() && attachments.length === 0) || !selectedChat) {
      return;
    }

    if (!user?.id || !selectedChat.sellerId) {
      console.error("Missing user or seller ID");
      return;
    }

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.error("WebSocket is not connected");
      return;
    }

    const messageText = message.trim();
    const messageAttachments = [...attachments];
    const targetConversationId = selectedChat.conversationId;

    ws.send(
      JSON.stringify({
        fromUserId: user.id,
        toUserId: selectedChat.sellerId,
        conversationId: targetConversationId,
        messageBody: messageText,
        attachments: messageAttachments,
        senderType: "user",
      })
    );

    const newMessage: MessageItem = {
      id: `local-${Date.now()}`,
      conversationId: targetConversationId,
      senderId: user.id,
      senderType: "user",
      content: messageText,
      text: messageText,
      attachments: messageAttachments,
      createdAt: new Date().toISOString(),
    };

    queryClient.setQueryData(
      ["messages", targetConversationId],
      (previous: MessagesResponse | undefined) => {
        const currentMessages = previous?.messages ?? [];
        return {
          ...(previous ?? { messages: [] }),
          messages: [...currentMessages, newMessage],
        };
      }
    );

    setMessages((previous) => [...previous, newMessage]);

    setChats((previous) =>
      previous.map((chat) =>
        chat.conversationId === targetConversationId
          ? {
              ...chat,
              lastMessage: {
                id: newMessage.id,
                content: newMessage.content,
                attachments: newMessage.attachments,
                createdAt: newMessage.createdAt,
              },
              lastMessageAt: newMessage.createdAt,
            }
          : chat
      )
    );

    setMessage("");
    setAttachments([]);
    scrollToBottom();
  };

  const loadMoreMessages = async () => {
    if (!activeConversationId || !hasMore) return;

    const nextPage = page + 1;
    try {
      const response = await axiosInstance.get(
        `/chatting/get-message/${activeConversationId}?page=${nextPage}`
      );

      const incomingMessages: MessageItem[] =
        response.data.messages ?? response.data.message ?? [];
      const reversedMessages = [...incomingMessages].reverse();

      queryClient.setQueryData(
        ["messages", activeConversationId],
        (previous: MessagesResponse | undefined) => {
          const currentMessages = previous?.messages ?? [];
          return {
            ...(previous ?? { messages: [] }),
            messages: [...reversedMessages, ...currentMessages],
          };
        }
      );

      setMessages((previous) => [...reversedMessages, ...previous]);
      setPage(nextPage);
      setHasMore(Boolean(response.data.hasMore));
    } catch (error) {
      console.error("Error loading previous messages:", error);
    }
  };

  if (
    isUserLoading ||
    !isAuthenticated ||
    isCreatingConversation ||
    isChatsLoading
  ) {
    return <InboxSkeleton embedded={embedded} />;
  }

  const filteredChats = chats.filter((chat) => {
    const name = (chat.seller?.name ?? chat.name ?? "").toLowerCase();
    return name.includes(search.trim().toLowerCase());
  });

  const activeAvatarUrl =
    selectedChat?.seller?.avatar?.url ?? selectedChat?.avatar?.url ?? "";
  const activeName =
    selectedChat?.seller?.name ?? selectedChat?.name ?? "Seller";
  const activeOnline = Boolean(
    selectedChat?.seller?.online ?? selectedChat?.isOnline
  );

  if (conversationError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="text-sm text-red-500">{conversationError}</p>
        <button
          type="button"
          onClick={() => router.push("/products")}
          className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm text-white"
        >
          Back to Products
        </button>
      </div>
    );
  }

  if (isChatsError) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-sm text-red-500">
          Could not load your conversations.
        </p>
        <button
          type="button"
          onClick={() => refetchChats()}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (chats.length === 0 && !activeConversationId) {
    return (
      <div className={embedded ? "py-10" : "page-container py-16"}>
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-xs">
          <h2 className="text-lg font-semibold text-primary-text">
            No conversations yet
          </h2>
          <p className="mt-2 text-sm text-secondary-text">
            Start chatting with a seller from any product page.
          </p>
          <button
            type="button"
            onClick={() => router.push("/products")}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:opacity-95"
          >
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "w-full" : "page-container py-6"}>
      <div className="grid h-[76vh] min-h-[540px] grid-cols-1 overflow-hidden rounded-2xl border border-border bg-white shadow-sm md:grid-cols-[320px_1fr]">
        <aside className="flex min-h-0 flex-col border-b border-border bg-surface md:border-b-0 md:border-r">
          <div className="border-b border-border bg-white p-4">
            <h1 className="text-base font-semibold text-primary-text">
              Messages
            </h1>
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search sellers..."
              className="mt-3 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex-1 divide-y divide-border/60 overflow-y-auto">
            {filteredChats.map((chat) => {
              const isActive =
                selectedChat?.conversationId === chat.conversationId;
              const sellerName = chat.seller?.name ?? chat.name ?? "Seller";
              const sellerAvatar =
                chat.seller?.avatar?.url ?? chat.avatar?.url ?? "";
              const isOnline = Boolean(chat.seller?.online ?? chat.isOnline);
              const unread = chat.unreadCount ?? 0;

              return (
                <button
                  key={chat.conversationId}
                  type="button"
                  onClick={() => handleSelectChat(chat)}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                    isActive
                      ? "border-l-4 border-l-primary bg-primary/10"
                      : "hover:bg-white"
                  }`}
                >
                  <AvatarBadge
                    name={sellerName}
                    url={sellerAvatar}
                    isOnline={isOnline}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-primary-text">
                        {sellerName}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-text">
                        {formatMessageHour(
                          chat.lastMessage?.createdAt ??
                            chat.lastMessageAt ??
                            ""
                        )}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-secondary-text">
                        {getLastMessage(chat.lastMessage)}
                      </p>
                      {unread > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-white">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredChats.length === 0 && (
              <p className="p-5 text-center text-sm text-secondary-text">
                No matching conversations.
              </p>
            )}
          </div>
        </aside>

        {selectedChat ? (
          <section className="flex min-h-0 flex-col bg-white">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="flex items-center gap-3">
                <AvatarBadge
                  name={activeName}
                  url={activeAvatarUrl}
                  isOnline={activeOnline}
                />
                <div>
                  <h2 className="text-sm font-semibold text-primary-text">
                    {activeName}
                  </h2>
                  <p className="text-xs text-secondary-text">
                    {activeOnline ? "Online" : "Offline"}
                  </p>
                </div>
              </div>
            </div>

            <div
              ref={messageContainerRef}
              style={{ overflowAnchor: "none" }}
              className="flex-1 space-y-3 overflow-y-auto bg-surface/60 px-5 py-4"
            >
              {hasMore && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={loadMoreMessages}
                    className="rounded-full border border-border bg-white px-4 py-1.5 text-xs font-medium text-primary-text shadow-2xs hover:border-primary hover:text-primary"
                  >
                    Load Previous Messages
                  </button>
                </div>
              )}

              {isMessagesLoading ? (
                <div className="space-y-3 py-2">
                  <div className="h-10 w-48 animate-pulse rounded-2xl rounded-bl-sm bg-border/60" />
                  <div className="ml-auto h-11 w-56 animate-pulse rounded-2xl rounded-br-sm bg-primary/20" />
                  <div className="h-10 w-60 animate-pulse rounded-2xl rounded-bl-sm bg-border/60" />
                </div>
              ) : isMessagesError ? (
                <div className="py-8 text-center text-sm text-red-500">
                  Could not load messages.
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-sm text-secondary-text">
                  No messages yet. Say hello to start the conversation.
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isUser = msg.senderType === "user";
                  const textContent = msg.content ?? msg.text ?? "";

                  return (
                    <div
                      key={msg.id ?? index}
                      className={`flex ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                          isUser
                            ? "rounded-br-sm bg-primary text-white"
                            : "rounded-bl-sm border border-border bg-white text-primary-text"
                        }`}
                      >
                        {msg.attachments?.length ? (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {msg.attachments.map((url, attachmentIndex) => (
                              <img
                                key={`${url}-${attachmentIndex}`}
                                src={url}
                                alt={`Attachment ${attachmentIndex + 1}`}
                                className="max-h-52 rounded-lg object-cover"
                              />
                            ))}
                          </div>
                        ) : null}

                        {textContent && (
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {textContent}
                          </p>
                        )}

                        <div
                          className={`mt-1 text-right text-[10px] ${
                            isUser ? "text-white/80" : "text-muted-text"
                          }`}
                        >
                          {formatMessageHour(msg.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-border bg-white p-3">
              <ChatInput
                message={message}
                setMessage={setMessage}
                attachments={attachments}
                setAttachments={setAttachments}
                onSendMessage={handleSendMessage}
              />
            </div>
          </section>
        ) : (
          <div className="flex items-center justify-center bg-surface/40 p-6 text-sm text-secondary-text">
            {activeConversationId
              ? null
              : "Select a conversation to start chatting"}
          </div>
        )}
      </div>
    </div>
  );
}

export default function InboxPage({
  initialConversationId,
  embedded,
}: InboxPageProps) {
  return (
    <Suspense fallback={<InboxSkeleton embedded={embedded} />}>
      <InboxContent
        initialConversationId={initialConversationId}
        embedded={embedded}
      />
    </Suspense>
  );
}