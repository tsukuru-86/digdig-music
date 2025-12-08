import { NextResponse } from 'next/server';

export async function POST(request: Request) {
	try {
		const { code } = await request.json();
		const clientId = process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
		const clientSecret = process.env.SPOTIFY_CLIENT_SECRET || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_SECRET;
		const redirectUri = process.env.SPOTIFY_REDIRECT_URI || 'http://127.0.0.1:3000/spotify-callback';

		if (!clientId || !clientSecret) {
			return NextResponse.json({ error: 'Spotify credentials not configured' }, { status: 500 });
		}

		const response = await fetch('https://accounts.spotify.com/api/token', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
				'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64')
			},
			body: new URLSearchParams({
				grant_type: 'authorization_code',
				code: code,
				redirect_uri: redirectUri
			})
		});

		const data = await response.json();

		if (!response.ok) {
			return NextResponse.json(data, { status: response.status });
		}

		return NextResponse.json(data);
	} catch (error) {
		console.error('Token exchange error:', error);
		return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
	}
}
