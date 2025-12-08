import { NextResponse } from 'next/server';

export async function POST(request: Request) {
	try {
		const { refresh_token } = await request.json();
		const clientId = process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
		const clientSecret = process.env.SPOTIFY_CLIENT_SECRET || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_SECRET;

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
				grant_type: 'refresh_token',
				refresh_token: refresh_token
			})
		});

		const data = await response.json();

		if (!response.ok) {
			return NextResponse.json(data, { status: response.status });
		}

		return NextResponse.json(data);
	} catch (error) {
		console.error('Token refresh error:', error);
		return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
	}
}
