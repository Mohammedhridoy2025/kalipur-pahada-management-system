"use server";

import { optimizeDutyRoster } from "@/ai/flows/optimize-duty-roster";
import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";

export async function runOptimizeRoster(
  members: Member[],
  currentRoster: DutyRoster
) {
  try {
    if (!members || members.length === 0) {
      return { success: false, error: "অপ্টিমাইজ করার জন্য কোনো সদস্য খুঁজে পাওয়া যায়নি।" };
    }

    const aiMembers = members.map(({ id, name, para, mobile }) => ({
      id,
      name,
      para,
      mobile: mobile || undefined,
    }));
    
    // Create a simplified representation of the roster for the AI
    const simpleRoster: Record<string, string[]> = {};
    for(const day in currentRoster) {
        simpleRoster[day] = currentRoster[day];
    }

    const optimizedRoster = await optimizeDutyRoster({
      members: aiMembers,
      dutyPreferences: {}, // Not implemented in UI, passing empty
      rosterDays: rosterDays,
      existingRoster: simpleRoster,
    });

    // Ensure all days are present in the output, and all assigned members exist in the original list
    const fullRoster: DutyRoster = {};
    const memberNames = new Set(members.map(m => m.name));

    for (const day of rosterDays) {
      const assignedNames = optimizedRoster[day] || [];
      // Filter out any names the AI might have hallucinated
      fullRoster[day] = assignedNames.filter(name => memberNames.has(name));
    }

    return { success: true, data: fullRoster };
  } catch (error) {
    console.error("Error optimizing roster:", error);
    return { success: false, error: "AI মডেল থেকে একটি অপ্রত্যাশিত ত্রুটি এসেছে।" };
  }
}
