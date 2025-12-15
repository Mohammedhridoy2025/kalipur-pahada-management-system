"use server";

import { optimizeDutyRoster } from "@/ai/flows/optimize-duty-roster";
import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";

export async function runOptimizeRoster(
  members: Member[],
  currentRoster: DutyRoster
) {
  try {
    const aiMembers = members.map(({ id, name, para, mobile }) => ({
      id,
      name,
      para,
      mobile: mobile || undefined,
    }));

    const optimizedRoster = await optimizeDutyRoster({
      members: aiMembers,
      dutyPreferences: {}, // Not implemented in UI, passing empty
      rosterDays: rosterDays,
      existingRoster: currentRoster,
    });

    // Ensure all days are present in the output, even if empty
    const fullRoster: DutyRoster = {};
    for (const day of rosterDays) {
      fullRoster[day] = optimizedRoster[day] || [];
    }

    return { success: true, data: fullRoster };
  } catch (error) {
    console.error("Error optimizing roster:", error);
    return { success: false, error: "Failed to optimize roster." };
  }
}
