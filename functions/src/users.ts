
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
        // 4. Lire les claims existants pour ne pas les écraser.
        const user = await admin.auth().getUser(uid);
        const existingClaims = user.customClaims || {};

        // 5. Fusionner avec le nouveau claim.
        const newClaims = {
            ...existingClaims,
            isPremium: isPremium,
        };

        // 6. Appliquer les nouveaux claims.
        await admin.auth().setCustomUserClaims(uid, newClaims);

        return { success: true, message: `Statut mis à jour vers : ${isPremium ? 'Première Classe' : 'Gratuit'}` };
    } catch (error) {
        console.error("Erreur lors de la mise à jour des Custom Claims :", error);
        throw new functions.https.HttpsError(
            "internal",
            "Une erreur interne est survenue lors de la mise à jour de votre statut."
        );
    }
});
