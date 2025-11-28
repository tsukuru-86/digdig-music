import { NextResponse } from 'next/server';

export async function POST(request: Request) {
	try {
		const { images } = await request.json();
		const apiKey = process.env.GEMINI_API_KEY;

		if (!apiKey) {
			return NextResponse.json(
				{ error: 'Gemini API key not configured on server' },
				{ status: 500 }
			);
		}

		const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

		const parts = [
			{ text: "Analyze these images. Identify all music tracks and artists visible. Return a JSON array of objects, where each object has 'title', 'artist', and 'explanation' properties. The 'explanation' should be written in Japanese by a knowledgeable music critic. It must include: 1) A deep dive into the song's musical characteristics. 2) The cultural context or movement it belongs to (e.g., specific scenes, eras). 3) Its place in music history or influence on other artists. Keep it concise (2-3 sentences) but dense with insight. If the artist is unknown, use 'Unknown'. Return ONLY the JSON array, no markdown formatting." },
			...images.map((img: string) => ({
				inline_data: {
					mime_type: "image/jpeg",
					data: img.split(',')[1] || img
				}
			}))
		];

		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				contents: [{
					parts: parts
				}]
			})
		});

		if (!response.ok) {
			const errorData = await response.json();
			return NextResponse.json(errorData, { status: response.status });
		}

		const data = await response.json();
		return NextResponse.json(data);

	} catch (error) {
		console.error('Gemini API Route Error:', error);
		return NextResponse.json(
			{ error: 'Internal Server Error' },
			{ status: 500 }
		);
	}
}
