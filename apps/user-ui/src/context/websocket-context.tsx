
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

interface WebSocketContextType {
  ws: WebSocket | null;
  unreadCount: number;
  wsReady: boolean;
}

const WebSocketContext = createContext<WebSocketContextType>({
  ws: null,
  unreadCount: 0,
  wsReady: false,
});

interface WebSocketProviderProps {
  children: React.ReactNode;
  userId?: string;
  sellerId?: string;
}

export const WebSocketProvider = ({
  children,
  userId,
  sellerId,
}: WebSocketProviderProps) => {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const isUnmountedRef = useRef(false);

  const [wsInstance, setWsInstance] = useState<WebSocket | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [wsReady, setWsReady] = useState(false);

  const identity = userId
    ? `user_${userId}`
    : sellerId
      ? `seller_${sellerId}`
      : null;

  useEffect(() => {
    isUnmountedRef.current = false;

    if (!identity) {
      setWsReady(false);
      setWsInstance(null);
      return;
    }

    const wsUrl = process.env.NEXT_PUBLIC_CHAT_WEBSOCKET_URL;

    if (!wsUrl) {
      console.error("NEXT_PUBLIC_CHAT_WEBSOCKET_URL is missing");
      return;
    }

    let attempt = 0;

    const connect = () => {
      if (isUnmountedRef.current) return;

      const ws = new WebSocket(wsUrl);

      wsRef.current = ws;
      setWsInstance(ws);

      ws.onopen = () => {
        if (isUnmountedRef.current) {
          ws.close();
          return;
        }

        attempt = 0;

        ws.send(identity);

        setWsReady(true);

        console.log("WebSocket connected:", identity);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "unseen_count_update") {
            const count =
              data.payload?.count ??
              data.payload?.unreadCount ??
              data.count;

            if (typeof count === "number") {
              setUnreadCount(count);
            }
          }
        } catch (error) {
          console.error("WebSocket message error:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket connection error:", error);
      };

      ws.onclose = () => {
        if (isUnmountedRef.current) return;

        setWsReady(false);
        setWsInstance(null);

        attempt += 1;

        const delay = Math.min(
          1000 * 2 ** Math.min(attempt, 4),
          15000
        );

        reconnectTimerRef.current = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      isUnmountedRef.current = true;

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }

      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }

      setWsReady(false);
      setWsInstance(null);
    };
  }, [identity]);

  return (
    <WebSocketContext.Provider
      value={{
        ws: wsInstance,
        unreadCount,
        wsReady,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => useContext(WebSocketContext);
