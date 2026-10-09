import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
	try {
		const { code, state } = await request.json();
		const expectedState = request.cookies.get('spotify_oauth_state')?.value;
		if (!code || !state || !expectedState || state !== expectedState) {
			return NextResponse.json({ error: '認証の有効期限が切れました。設定からSpotifyに再接続してください。' }, { status: 400 });
		}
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

		const result = NextResponse.json(data);
		result.cookies.delete('spotify_oauth_state');
		return result;
	} catch (error) {
		console.error('Token exchange error:', error);
		return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
	}
}
