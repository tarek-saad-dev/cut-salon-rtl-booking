"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { localeForPath } from "@/lib/localizedRoutes";
import { BranchProvider } from "@/context/BranchContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { MobileNavProvider } from "@/context/MobileNavContext";
import { BookingControllerProvider } from "@/context/BookingController";
import BookingPrefetchBoot from "@/components/BookingPrefetchBoot";
import { AccountEntryProvider, type AccountEntry } from "@/context/AccountEntryContext";

export function Providers({ children, accountEntry = { single: false, signedIn: false } }: { children: React.ReactNode; accountEntry?: AccountEntry }) {
  const pathname = usePathname();
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          {/* Global language state is ready; pages opt into bilingual direction as they are migrated. */}
          <LanguageProvider routeLanguage={localeForPath(pathname)}>
            <MobileNavProvider>
              <BranchProvider>
                <BookingPrefetchBoot />
                <BookingControllerProvider><AccountEntryProvider value={accountEntry}>{children}</AccountEntryProvider></BookingControllerProvider>
              </BranchProvider>
            </MobileNavProvider>
          </LanguageProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
