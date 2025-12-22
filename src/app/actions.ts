
"use server";

import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";
import { initializeFirebase } from "@/firebase/config";
import { getFirestore, collection, getDocs, writeBatch } from "firebase/firestore";


export async function clearAbsenceHistory() {
    try {
        // Warning: This initializes a new admin-like app instance.
        // This is okay for a server action but should not be done on the client.
        const app = initializeFirebase();
        const db = getFirestore(app);

        const absencesRef = collection(db, "absences");
        const querySnapshot = await getDocs(absencesRef);
        
        if (querySnapshot.empty) {
            return { success: true, message: "কোনো অনুপস্থিতির রেকর্ড পাওয়া যায়নি।" };
        }

        const batch = writeBatch(db);
        querySnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();

        return { success: true, message: `মোট ${querySnapshot.size} টি অনুপস্থিতির রেকর্ড মুছে ফেলা হয়েছে।` };

    } catch (error: any) {
        console.error("Error clearing absence history: ", error);
        return { success: false, error: "ইতিহাস মুছে ফেলা যায়নি: " + error.message };
    }
}
