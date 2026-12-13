
"use client";

import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useOnboarding } from '@/context/OnboardingContext';

export function NewProfileLoader() {
  const { isNewProfileLoading, setIsNewProfileLoading } = useOnboarding();

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isNewProfileLoading) {
      // Déclenche le timer pour masquer l'overlay après 5 secondes
      timer = setTimeout(() => {
        setIsNewProfileLoading(false);
      }, 5000);
    }

    // Nettoyage du timer si le composant est démonté avant la fin
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [isNewProfileLoading, setIsNewProfileLoading]);

  if (!isNewProfileLoading) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-50">
      <Loader2 className="h-16 w-16 animate-spin text-primary mb-4" />
      <p className="text-lg font-semibold text-foreground">Chargement des profils...</p>
    </div>
  );
}
