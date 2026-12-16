
'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import SubscriptionCard from '@/components/settings/subscription-card';

const SubscriptionPage = () => {
    const router = useRouter();

    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="fixed top-0 z-20 w-full h-12 flex items-center justify-between border-b bg-background/95 px-2 py-1 backdrop-blur-sm md:px-4">
                <button onClick={() => router.back()} className="p-2 -ml-2">
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <h1 className="text-sm font-semibold">Mon abonnement</h1>
                <div className="w-8"></div>
            </header>

            <main className="pt-16 px-4">
                <SubscriptionCard />
            </main>
        </div>
    );
};

export default SubscriptionPage;
