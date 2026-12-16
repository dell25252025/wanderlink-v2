
'use client';

import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const SubscriptionCard = () => {
    const [currentUser] = useAuthState(auth);
    const { toast } = useToast();
    const [isPremium, setIsPremium] = useState<boolean | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);

    // Fonction pour récupérer le statut de l'utilisateur à partir des Custom Claims
    const fetchUserStatus = async () => {
        if (!currentUser) return;

        try {
            const idTokenResult = await currentUser.getIdTokenResult();
            // Les anciens comptes sans claim sont considérés Première Classe
            const premiumStatus = idTokenResult.claims.isPremium !== false;
            setIsPremium(premiumStatus);
        } catch (error) {
            console.error("Erreur lors de la récupération du statut de l'utilisateur:", error);
            setIsPremium(false); // En cas d'erreur, on assume le statut le plus restrictif
            toast({ variant: 'destructive', title: 'Erreur', description: 'Impossible de vérifier votre statut.' });
        }
    };

    useEffect(() => {
        if(currentUser) {
            fetchUserStatus();
        }
    }, [currentUser]);

    const handleSetClass = async (newStatus: boolean) => {
        if (!currentUser) {
             toast({ variant: 'destructive', title: 'Erreur', description: 'Vous devez être connecté.' });
             return;
        }

        setIsLoading(true);
        const functions = getFunctions(undefined, 'europe-west1');
        const setUserClass = httpsCallable(functions, 'setUserClass');

        try {
            await setUserClass({ isPremium: newStatus });
            // Forcer le rafraîchissement du token pour obtenir les nouveaux claims
            await currentUser.getIdToken(true);
            await fetchUserStatus(); // Mettre à jour l'état local pour refléter le changement
            toast({ title: 'Succès', description: 'Votre statut a été mis à jour.' });
        } catch (error: any) {
            console.error("Erreur lors du changement de statut:", error);
            toast({ variant: 'destructive', title: 'Erreur', description: error.message || 'Une erreur est survenue.' });
        } finally {
            setIsLoading(false);
        }
    };

    if (isPremium === undefined) {
        return <p>Chargement de votre statut d'abonnement...</p>;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Gestion de l'abonnement</CardTitle>
                <CardDescription>
                    Vous êtes actuellement en mode : <strong>{isPremium ? 'Première Classe' : 'Gratuit'}</strong>.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 <p className="text-sm text-muted-foreground mb-4">
                    {isPremium
                        ? 'Profitez d\'un accès illimité à toutes les fonctionnalités.'
                        : 'Passez en Première Classe pour une expérience sans limites.'}
                 </p>
                <Button
                    onClick={() => handleSetClass(!isPremium)}
                    disabled={isLoading}
                    className="w-full"
                >
                    {isLoading ? 'Mise à jour...' : (isPremium ? 'Passer en Mode Gratuit' : 'Passer en Première Classe')}
                </Button>
            </CardContent>
        </Card>
    );
};

export default SubscriptionCard;
