'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { ToastProvider } from './ui/Toast';
import { SignInPromptProvider } from './SignInPrompt';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          refetchOnWindowFocus: false,
          retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2,
        },
      },
    }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <SignInPromptProvider>{children}</SignInPromptProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
