import { NextResponse } from 'next/server';

const SCOPES = [
	'playlist-modify-public',
	'playlist-modify-private',
	'playlist-read-private',
	'playlist-read-collaborative',
	'user-read-private',
	'user-read-email',
	'streaming',
	'user-modify-playback-state',
	'user-read-playback-state'
].join(' ');

export async function GET() {
	const clientId = process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
	const redirectUri = process.env.SPOTIFY_REDIRECT_URI || 'http://127.0.0.1:3000/spotify-callback';

	if (!clientId) {
		return NextResponse.json({ error: 'Spotify Client ID not configured' }, { status: 500 });
	}

	const params = new URLSearchParams({
		response_type: 'code',
		client_id: clientId,
		scope: SCOPES,
		redirect_uri: redirectUri,
		show_dialog: 'true'
	});
	const state = crypto.randomUUID();
	params.set('state', state);

	const response = NextResponse.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
	response.cookies.set('spotify_oauth_state', state, {
		httpOnly: true, sameSite: 'lax', secure: redirectUri.startsWith('https:'), path: '/', maxAge: 600
	});
	return response;
}
