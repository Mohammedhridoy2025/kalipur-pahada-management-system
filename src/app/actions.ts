
"use server";

import { revalidatePath } from 'next/cache';
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

function initializeAdminSDK() {
  // যদি SDK 이미 ইনিশিয়ালাইজড থাকে, তাহলে নতুন করে না করে পুরনো ইনস্ট্যান্সই ব্যবহার করুন
  if (getApps().some(app => app.name === 'admin-app')) {
    if (!adminApp) {
      adminApp = getApps().find(app => app.name === 'admin-app')!;
      adminAuth = getAuth(adminApp);
      adminDb = getFirestore(adminApp);
    }
    return { adminAuth, adminDb };
  }

  try {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountString) {
      throw new Error("Firebase Service Account Key is not found in environment variables. Admin actions will be disabled.");
    }
    
    const serviceAccount = JSON.parse(serviceAccountString);

    adminApp = initializeApp({
        credential: cert(serviceAccount),
    }, 'admin-app'); // একটি ইউনিক নাম দিয়ে ইনিশিয়ালাইজ করুন
    
    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
    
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
            isAdmin: true,
            isSuperAdmin: false,
            name: userData.name,
            email: userData.email,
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
        // First, delete the user from Firebase Authentication
        await adminAuth.deleteUser(uid);

        // Then, delete the user's admin record from Firestore
        await adminDb.collection('admins').doc(uid).delete();

        revalidatePath('/');
        return { success: true, message: 'অ্যাডমিনকে সফলভাবে মুছে ফেলা হয়েছে।' };
    } catch (error: any) {
        console.error("Error deleting admin user:", error);
        return { success: false, error: 'অ্যাডমিনকে মোছা যায়নি: ' + error.message };
    }
}

async function logAction(user: { email: string | null | undefined; } | null, action: string, details: string) {
    const { adminDb: db } = initializeAdminSDK();
    if (!db) {
        console.error('Error logging action: Admin DB not initialized.');
        return;
    }
    try {
        await db.collection('logs').add({
            adminEmail: user?.email || 'Unknown Admin',
            action: action,
            details: details,
            timestamp: new Date(),
        });
    } catch (error) {
        console.error('Error logging action:', error);
    }
}

export async function logSuperAdminAction(userEmail: string | null, action: string, details: string) {
    await logAction({ email: userEmail }, action, details);
}
