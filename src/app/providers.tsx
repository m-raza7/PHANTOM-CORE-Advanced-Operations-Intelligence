import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

import { queryClient } from "../lib/query-client";

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#102735",
            color: "#EAF5FA",
            border: "1px solid #1C3A4A",
            borderRadius: "10px",
            fontSize: "12px",
          },
          success: {
            iconTheme: {
              primary: "#18E6A0",
              secondary: "#06121B",
            },
          },
          error: {
            iconTheme: {
              primary: "#FF4655",
              secondary: "#06121B",
            },
          },
        }}
      />
    </QueryClientProvider>
  );
}
