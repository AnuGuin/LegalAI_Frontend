"use client";

import { toast } from 'sonner';
import { useUser } from '@/context/user-context';
import { apiService } from '@/lib/api.service';
import { ChatInterface } from "@/components/citizen/chat/chat-interface";
import { motion, AnimatePresence } from "framer-motion";
import { LoaderOne } from "@/components/ui/loader";
import { usePageTransition } from "@/hooks/use-page-transition";

export default function AIPage() {
  const { isNavigating } = usePageTransition();
  const { user, logout } = useUser();
  const handleLogout = async (allDevices = false, accountDeleted = false) => {
    try {
      if (!accountDeleted) await apiService.logoutCitizen(allDevices);
    } catch {
      if (allDevices) {
        toast.error('Could not log out all devices. Please retry.');
        return;
      }
      toast.error('Signed out locally. Server session revocation could not be confirmed.');
    }
    logout();
  };

  if (isNavigating || !user) {
    return (
      <AnimatePresence mode="wait">
        <motion.div
          key="loader"
          className="fixed inset-0 flex items-center justify-center bg-background z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <LoaderOne />
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <ChatInterface user={user} onLogout={handleLogout} initialConversationId={undefined} />
    </motion.div>
  );
}
