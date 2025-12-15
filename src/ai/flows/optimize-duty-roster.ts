// Optimize the duty roster using AI to ensure fair distribution of duties.

'use server';

/**
 * @fileOverview An AI agent that optimizes the duty roster for গ্রাম প্রহরী, ensuring fair distribution of duties among members.
 *
 * - optimizeDutyRoster - A function that handles the duty roster optimization process.
 * - OptimizeDutyRosterInput - The input type for the optimizeDutyRoster function.
 * - OptimizeDutyRosterOutput - The return type for the optimizeDutyRoster function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const OptimizeDutyRosterInputSchema = z.object({
  members: z.array(
    z.object({
      id: z.string().describe('The unique identifier of the member.'),
      name: z.string().describe('The name of the member.'),
      para: z.string().describe('The area (para) the member belongs to.'),
      mobile: z.string().optional().describe('The mobile number of the member.'),
    })
  ).describe('A list of all members available for duty.'),
  dutyPreferences: z.record(z.array(z.string())).describe('A list of duty preferences for each member.'),
  rosterDays: z.array(z.string()).describe('A list of days in the duty roster.'),
  existingRoster: z.record(z.array(z.string())).optional().describe('An existing duty roster to be optimized.')
});

export type OptimizeDutyRosterInput = z.infer<typeof OptimizeDutyRosterInputSchema>;

const OptimizeDutyRosterOutputSchema = z.record(z.array(z.string())).describe('The optimized duty roster, assigning members to each day.');

export type OptimizeDutyRosterOutput = z.infer<typeof OptimizeDutyRosterOutputSchema>;

export async function optimizeDutyRoster(input: OptimizeDutyRosterInput): Promise<OptimizeDutyRosterOutput> {
  return optimizeDutyRosterFlow(input);
}

const prompt = ai.definePrompt({
  name: 'optimizeDutyRosterPrompt',
  input: {schema: OptimizeDutyRosterInputSchema},
  output: {schema: OptimizeDutyRosterOutputSchema},
  prompt: `You are an expert in optimizing duty rosters for village security, ensuring fair distribution and considering member preferences.

  Given the following information about গ্রাম প্রহরী members and their preferences, create an optimized duty roster:

  Members: {{{JSON.stringify(members)}}
  Duty Preferences: {{{JSON.stringify(dutyPreferences)}}}
  Roster Days: {{{JSON.stringify(rosterDays)}}}

  Existing Roster (if any): {{{JSON.stringify(existingRoster)}}}

  Ensure that each member has a roughly equal number of duties assigned, considering their preferences where possible. Optimize for even workload distribution and effective village protection.

  Return the optimized duty roster as a JSON object, where each key is a day and the value is an array of member names assigned to that day.

  The generated roster MUST only include the names of people in the list of members.
`,
});

const optimizeDutyRosterFlow = ai.defineFlow(
  {
    name: 'optimizeDutyRosterFlow',
    inputSchema: OptimizeDutyRosterInputSchema,
    outputSchema: OptimizeDutyRosterOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
