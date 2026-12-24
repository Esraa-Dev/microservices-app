
"use client";

import React, { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { WebSocketProvider } from "@/context/websocket-context";
import { useSeller } from "@/hooks/useSeller";

const ProvidersWithWebSocket = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { seller } = useSeller();

  return (
    <WebSocketProvider sellerId={seller?.id}>
      {children}
    </WebSocketProvider>
  );
};

const Providers = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ProvidersWithWebSocket>
        {children}
      </ProvidersWithWebSocket>
    </QueryClientProvider>
  );
};

export default Providers;
