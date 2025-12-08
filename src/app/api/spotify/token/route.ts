import { NextResponse } from 'next/server';

export async function POST() {
	try {
		const clientId = process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
		const clientSecret = process.env.SPOTIFY_CLIENT_SECRET || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_SECRET;

		if (!clientId || !clientSecret) {
			return NextResponse.json(
				{ error: 'Spotify credentials not configured on server' },
				{ status: 500 }
			);
		}

		const response = await fetch('https://accounts.spotify.com/api/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
				'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64')
			},
			body: 'grant_type=client_credentials'
		});

		if (!response.ok) {
			const errorText = await response.text();
			console.error('Spotify token request failed', {
				status: response.status,
				body: errorText
			});
			try {
				const errorData = JSON.parse(errorText);
				return NextResponse.json(errorData, { status: response.status });
			} catch (_e) {
				return NextResponse.json({ error: 'Spotify token request failed' }, { status: response.status });
			}
		}

		const data = await response.json();
		return NextResponse.json(data);

	} catch (error) {
		console.error('Spotify Token API Route Error:', error);
		return NextResponse.json(
			{ error: 'Internal Server Error' },
			{ status: 500 }
		);
	}
}
