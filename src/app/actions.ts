
"use server";

import { revalidatePath } from 'next/cache';
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

function initializeAdminSDK() {
  if (adminApp) {
    return { adminAuth, adminDb };
  }

  const existingApp = getApps().find(app => app.name === 'admin-app');
  if (existingApp) {
      adminApp = existingApp;
      adminAuth = getAuth(adminApp);
      adminDb = getFirestore(adminApp);
      return { adminAuth, adminDb };
  }

  try {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountString) {
      throw new Error("Firebase সার্ভিস অ্যাকাউন্ট কী (.env ফাইলে) সেট করা নেই।");
    }
    
    let serviceAccount;
    try {
        // Attempt to parse the string as JSON
        serviceAccount = JSON.parse(serviceAccountString);
    } catch(e) {
        // If it fails, maybe it's not a JSON string but a base64 encoded string or path.
        // For this specific use case, we assume it's a JSON string.
        console.error("FIREBASE_SERVICE_ACCOUNT_KEY পার্স করতে ব্যর্থ। এটি একটি সঠিক JSON স্ট্রিং কিনা তা নিশ্চিত করুন।");
        throw new Error("সার্ভিস অ্যাকাউন্ট কী পার্স করা যায়নি।");
    }


    adminApp = initializeApp({
        credential: cert(serviceAccount),
    }, 'admin-app'); 
    
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    
    console.log("Firebase Admin SDK initialized successfully.");
    return { adminAuth, adminDb };

  } catch (error: any) {
    console.error("Failed to initialize Firebase Admin SDK:", error.message);
    adminAuth = null;
    adminDb = null;
    return { adminAuth, adminDb };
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

        await adminDb.collection('admins').doc(userRecord.uid).set({
            name: userData.name,
            email: userData.email,
            isAdmin: true,
            isSuperAdmin: false,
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
        await adminAuth.deleteUser(uid);
        await adminDb.collection('admins').doc(uid).delete();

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
