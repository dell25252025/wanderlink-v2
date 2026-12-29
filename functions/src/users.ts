
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

// Liste des UID autorisés pour le test.
// Ces UID ne sont pas sensibles car les vérifications sont faites côté serveur.
const authorizedTestUIDs = [
    "K1k3N4n1p3g3P4d3T3j3f2B3e2A3d1c1",
    "U1u2U3u4U5u6U7u8U9u0u1u2u3u4u5u6",
    "VR6lSvaVuVfTFnx9RmIdcFTGRhy1",
    "9i6cN3LNPbcfH4iLcwqIPwSl8A23"
];

export const setUserClass = functions.region("europe-west1").https.onCall(async (data, context) => {
    // 1. Vérifier que l'utilisateur est authentifié.
    if (!context.auth) {
        throw new functions.https.HttpsError(
            "unauthenticated",
            "Vous devez être connecté pour effectuer cette action."
        );
    }

    const uid = context.auth.uid;

    // 2. Vérifier que l'UID fait partie des testeurs autorisés.
    if (!authorizedTestUIDs.includes(uid)) {
        throw new functions.https.HttpsError(
            "permission-denied",
            "Vous n'êtes pas autorisé à modifier le statut de l'abonnement."
        );
    }

    const isPremium = data.isPremium;

    // 3. Valider la donnée d'entrée.
    if (typeof isPremium !== "boolean") {
        throw new functions.https.HttpsError(
            "invalid-argument",
            "La valeur de 'isPremium' doit être un booléen."
        );
    }

    try {
        const userDocRef = admin.firestore().collection("users").doc(uid);

        // ÉTAPE 4 (NOUVELLE): Vérifier que le document utilisateur existe avant toute écriture.
        // Cette étape prévient les erreurs si on tente de mettre à jour un document inexistant.
        const userDoc = await userDocRef.get();
        if (!userDoc.exists) {
            throw new functions.https.HttpsError(
                "not-found",
                "Le document utilisateur correspondant n'a pas été trouvé dans Firestore."
            );
        }

        // ÉTAPE 5: Mise à jour de la source de vérité principale (Firestore) EN PREMIER.
        // Si cette opération échoue, l'erreur est capturée par le bloc catch,
        // et les Custom Claims ne seront pas modifiés, maintenant ainsi la cohérence.
        await userDocRef.update({ isPremium: isPremium });

        // ÉTAPE 6: Lecture et mise à jour des Custom Claims pour une lecture rapide côté client.
        // Cette opération est effectuée en second. Si elle échoue, nous avons une incohérence temporaire
        // (Firestore est à jour, mais pas les claims), ce qui est moins grave que l'inverse.
        const user = await admin.auth().getUser(uid);
        const existingClaims = user.customClaims || {};

        const newClaims = {
            ...existingClaims,
            isPremium: isPremium,
        };

        await admin.auth().setCustomUserClaims(uid, newClaims);

        return { success: true, message: `Statut mis à jour vers : ${isPremium ? 'Première Classe' : 'Gratuit'}` };
    } catch (error) {
        console.error("Erreur lors de la synchronisation du statut utilisateur :", error);
        // Important: Si une erreur se produit, elle est propagée au client.
        // Si la mise à jour Firestore a réussi mais celle des claims a échoué, l'état est incohérent.
        // Le client recevra une erreur et pourra tenter de nouveau l'opération, ce qui devrait
        // résoudre l'incohérence car la mise à jour Firestore sera idempotente.
        if (error instanceof functions.https.HttpsError) {
            throw error; // Propage l'erreur HttpsError déjà formatée (ex: "not-found").
        }
        throw new functions.https.HttpsError(
            "internal",
            "Une erreur interne est survenue lors de la synchronisation de votre statut."
        );
    }
});
