
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { updateUserProfile } from '@/lib/firebase-actions';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';

const OnboardingHeader = () => (
  <div className="text-center">
    <h1 className="text-2xl font-bold tracking-tight">Bienvenue sur WanderLink !</h1>
    <p className="text-muted-foreground">Pour commencer, quelle est votre intention de voyage ?</p>
  </div>
);

const OnboardingFooter = () => (
  <p className="text-xs text-muted-foreground text-center">
    Vous pourrez modifier ce choix et compléter votre profil plus tard.
  </p>
);

export default function GoogleOnboarding() {
  const { user } = useAuth();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const intentions = [
    { id: '50/50', label: '50/50' },
    { id: 'Sponsor', label: 'Sponsor' },
    { id: 'Sponsorisé', label: 'Sponsorisé' },
    { id: 'Groupe', label: 'Groupe' },
  ];

  const handleSelectIntention = async (intention: string) => {
    if (!user || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await updateUserProfile(user.uid, { intention: intention });
      router.push(`/profile/edit?id=${user.uid}&source=onboarding&intention=${intention}`);
    } catch (error) {
      console.error("Failed to update profile with intention:", error);
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (user) {
      setIsLoading(false);
    } else {
      // If no user is found after a delay, redirect to login
      const timer = setTimeout(() => router.push('/login'), 2000);
      return () => clearTimeout(timer);
    }
  }, [user, router]);

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="container mx-auto flex flex-col items-center justify-center min-h-screen p-4"
    >
      <div className="w-full max-w-md space-y-6">
        <OnboardingHeader />
        <div className="grid grid-cols-2 gap-4">
          {intentions.map((intention) => (
            <Card
              key={intention.id}
              className="cursor-pointer hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => handleSelectIntention(intention.id)}
              tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleSelectIntention(intention.id)}
            >
              <CardContent className="p-6 flex items-center justify-center">
                <span className="text-lg font-medium">{intention.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
        <OnboardingFooter />
      </div>
      {isSubmitting && (
        <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )}
    </motion.div>
  );
}
