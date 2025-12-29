
"use server";

import { revalidatePath } from 'next/cache';
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

// Singleton instances for Firebase Admin SDK
let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

/**
 * Initializes the Firebase Admin SDK using a singleton pattern.
 * This ensures that the SDK is initialized only once per server instance.
 * It reads the service account key from environment variables.
 * @returns An object containing the initialized adminAuth and adminDb instances, or null if initialization fails.
 */
function initializeAdminSDK() {
  if (adminApp) {
    return { adminAuth, adminDb };
  }

  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!serviceAccountString) {
    console.error("Firebase সার্ভিস অ্যাকাউন্ট কী (.env ফাইলে) সেট করা নেই।");
    return { adminAuth: null, adminDb: null };
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountString);

    // Use getApps() to check if the app is already initialized
    if (getApps().length === 0) {
      adminApp = initializeApp({
        credential: cert(serviceAccount),
      }, 'admin-app'); // Use a unique name for the admin app
    } else {
      // If apps are already present, get the default app or the named admin app
      adminApp = getApps().find(app => app.name === 'admin-app') || getApps()[0];
    }

    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);

    return { adminAuth, adminDb };
  } catch (error: any) {
    console.error("Failed to initialize Firebase Admin SDK:", error.message);
    // It's crucial to check if it's a parsing error.
    if (error.message.includes('Unexpected token')) {
         console.error("FIREBASE_SERVICE_ACCOUNT_KEY পার্স করতে ব্যর্থ। এটি একটি সঠিক JSON স্ট্রিং কিনা তা নিশ্চিত করুন।");
    }
    return { adminAuth: null, adminDb: null };
  }
}


export async function clearAbsenceHistory() {
    const { adminDb } = initializeAdminSDK();
    if (!adminDb) {
        return { success: false, error: "অ্যাডমিন সিস্টেম সঠিকভাবে লোড হয়নি।" };
    }
    try {
        const absencesRef = adminDb.collection("absences");
        const snapshot = await absencesRef.get();
        
        if (snapshot.empty) {
            revalidatePath('/analytics');
            return { success: true, message: "কোনো অনুপস্থিতির রেকর্ড পাওয়া যায়নি।" };
        }

        const batch = adminDb.batch();
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();
        revalidatePath('/analytics');
        return { success: true, message: `মোট ${snapshot.size} টি অনুপস্থিতির রেকর্ড মুছে ফেলা হয়েছে।` };

    } catch (error: any) {
        console.error("Error clearing absence history: ", error);
        return { success: false, error: "ইতিহাস মুছে ফেলা যায়নি: " + error.message };
    }
}


export async function createAdminUser(userData: {name: string, email: string, password: string}) {
    const { adminAuth, adminDb } = initializeAdminSDK();
    if (!adminAuth || !adminDb) {
        return { success: false, error: "অ্যাডমিন সিস্টেম সঠিকভাবে লোড হয়নি। সার্ভিস অ্যাকাউন্ট কী সেট করা আছে কিনা তা পরীক্ষা করুন।" };
    }
    try {
        const userRecord = await adminAuth.createUser({
            email: userData.email,
            password: userData.password,
            displayName: userData.name,
            emailVerified: true
        });

        // The user is created in Auth, now create the corresponding document in Firestore.
        await adminDb.collection('admins').doc(userRecord.uid).set({
            name: userData.name,
            email: userData.email,
            isAdmin: true,
            isSuperAdmin: false, // New admins are never super admins by default
        });

        revalidatePath('/');
        return { success: true, uid: userRecord.uid };
    } catch (error: any) {
        console.error("Error creating new admin user:", error);
        if (error.code === 'auth/email-already-exists') {
            return { success: false, error: 'এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।' };
        }
        return { success: false, error: 'নতুন অ্যাডমিন তৈরি করা যায়নি: ' + error.message };
    }
}


export async function deleteAdminUser(uid: string) {
    const { adminAuth, adminDb } = initializeAdminSDK();
    if (!adminAuth || !adminDb) {
        return { success: false, error: "অ্যাডমিন সিস্টেম সঠিকভাবে লোড হয়নি।" };
    }
    try {
        // First delete from Firestore, then from Auth.
        await adminDb.collection('admins').doc(uid).delete();
        await adminAuth.deleteUser(uid);

        revalidatePath('/');
        return { success: true, message: 'অ্যাডমিনকে সফলভাবে মুছে ফেলা হয়েছে।' };
    } catch (error: any) {
        console.error("Error deleting admin user:", error);
        return { success: false, error: 'অ্যাডমিনকে মোছা যায়নি: ' + error.message };
    }
}

export async function logSuperAdminAction(userEmail: string | null, action: string, details: string) {
    const { adminDb: db } = initializeAdminSDK();
    if (!db) {
        console.error('Error logging action: Admin DB not initialized.');
        return;
    }
    try {
        await db.collection('logs').add({
            adminEmail: userEmail || 'Unknown Admin',
            action: action,
            details: details,
            timestamp: new Date(),
        });
    } catch (error) {
        console.error('Error logging action:', error);
    }
}
