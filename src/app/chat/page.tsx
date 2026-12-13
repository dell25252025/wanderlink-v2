'use client';

import { Suspense } from 'react';
import ChatClientPage from './chat-client-page';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import ChatPageContent from './chat-page-content';

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-16 w-16 animate-spin text-primary" /></div>}>
        <ChatPageContent />
    </Suspense>
  );
}
