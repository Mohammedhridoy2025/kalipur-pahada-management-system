
import { NextRequest, NextResponse } from 'next/server';

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '4mb', // Set a reasonable size limit for image uploads
        },
    },
};

async function sendTextMessage(chatId: string, text: string, botToken: string) {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'Markdown' }),
    });
    return response.json();
}

async function sendPhotoMessage(chatId: string, photo: string, caption: string, botToken: string) {
    const url = `https://api.telegram.org/bot${botToken}/sendPhoto`;
    
    // The photo is a base64 string, we need to convert it to a blob
    const photoBuffer = Buffer.from(photo.split(',')[1], 'base64');
    
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('photo', new Blob([photoBuffer], { type: 'image/png' }), 'roster.png');
    formData.append('caption', caption);
    formData.append('parse_mode', 'Markdown');

    const response = await fetch(url, {
        method: 'POST',
        body: formData,
    });
    return response.json();
}


export async function POST(req: NextRequest) {
    const { message, photo, caption } = await req.json();

    if (!message && !photo) {
        return NextResponse.json({ error: 'Message or photo content is required' }, { status: 400 });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
        return NextResponse.json({ error: 'Telegram Bot Token or Chat ID is not configured in .env file.' }, { status: 500 });
    }

    try {
        let result;
        if (photo) {
            result = await sendPhotoMessage(chatId, photo, caption || '', botToken);
        } else {
            result = await sendTextMessage(chatId, message, botToken);
        }

        if (!result.ok) {
            console.error('Telegram API Error:', result);
            return NextResponse.json({ error: `Failed to send message: ${result.description}` }, { status: 500 });
        }

        return NextResponse.json({ success: true, message: 'Message sent successfully' });
    } catch (error) {
        console.error('Error sending message to Telegram:', error);
        return NextResponse.json({ error: 'An internal server error occurred' }, { status: 500 });
    }
}
