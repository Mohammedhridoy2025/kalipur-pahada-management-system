
import { NextRequest, NextResponse } from 'next/server';
import { rosterDays } from '@/lib/data';

export async function POST(req: NextRequest) {
    const { image: imageDataUrl, caption } = await req.json();

    const pageAccessToken = process.env.PAGE_ACCESS_TOKEN;
    const groupId = process.env.GROUP_ID;

    if (!pageAccessToken || !groupId) {
        return NextResponse.json({ error: 'সার্ভার কনফিগারেশন সঠিক নয়। এডমিনের সাথে যোগাযোগ করুন।' }, { status: 500 });
    }

    if (!imageDataUrl) {
        return NextResponse.json({ error: 'ছবির ডেটা পাওয়া যায়নি।' }, { status: 400 });
    }

    try {
        // Convert data URL to Blob
        const fetchRes = await fetch(imageDataUrl);
        const blob = await fetchRes.blob();

        const formData = new FormData();
        formData.append('source', blob);
        formData.append('message', caption || `ডিউটি তালিকা`);
        formData.append('access_token', pageAccessToken);

        // This API endpoint is for posting to a group feed, not directly to Messenger.
        // To post to a Messenger group, a more complex setup with a bot is needed.
        // This is a simplified approach to post on a Facebook Group's wall.
        const response = await fetch(`https://graph.facebook.com/v20.0/${groupId}/photos`, {
            method: 'POST',
            body: formData,
        });

        const result = await response.json();

        if (!response.ok || result.error) {
            console.error('Facebook API Error:', result.error);
            return NextResponse.json({ error: `ফেসবুক এপিআই ত্রুটি: ${result.error.message}` }, { status: 500 });
        }

        return NextResponse.json({ success: true, postId: result.id });
    } catch (error: any) {
        console.error('API Route Error:', error);
        return NextResponse.json({ error: 'ছবি আপলোড করার সময় একটি সার্ভার-সাইড ত্রুটি ঘটেছে।' }, { status: 500 });
    }
}
