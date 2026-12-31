import { QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "../components/ui/Toast.jsx";
import { queryClient } from "../lib/queryClient.js";

export function Providers({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
