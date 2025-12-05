import { SpotifyTrack } from './spotify';

interface SpotifyUser {
	id: string;
	display_name: string;
	email: string;
	images: { url: string }[];
}

export interface SpotifyPlaylist {
	id: string;
	name: string;
	images: { url: string }[];
	tracks: { total: number };
}

interface AuthTokens {
	access_token: string;
	refresh_token: string;
	expires_at: number;
}

const STORAGE_KEY = 'spotify_auth_tokens';

export function saveTokens(tokens: any) {
	const expiresAt = Date.now() + (tokens.expires_in * 1000);
	const authData: AuthTokens = {
		access_token: tokens.access_token,
		refresh_token: tokens.refresh_token,
		expires_at: expiresAt
	};
	localStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
}

export function getTokens(): AuthTokens | null {
	const stored = localStorage.getItem(STORAGE_KEY);
	if (!stored) return null;
	return JSON.parse(stored);
}

export function clearTokens() {
	localStorage.removeItem(STORAGE_KEY);
}

export async function refreshAccessToken(refreshToken: string): Promise<string> {
	const response = await fetch('/api/spotify/refresh', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ refresh_token: refreshToken })
	});

	if (!response.ok) {
		throw new Error('Failed to refresh token');
	}

	const data = await response.json();
	const currentTokens = getTokens();

	if (currentTokens) {
		saveTokens({
			...data,
			refresh_token: currentTokens.refresh_token // Keep old refresh token if not rotated
		});
	}

	return data.access_token;
}

export async function getValidAccessToken(): Promise<string | null> {
	const tokens = getTokens();
	if (!tokens) return null;

	if (Date.now() >= tokens.expires_at - 60000) { // Refresh 1 min before expiry
		try {
			return await refreshAccessToken(tokens.refresh_token);
		} catch (e) {
			console.error('Token refresh failed', e);
			clearTokens();
			return null;
		}
	}

	return tokens.access_token;
}

export async function getUserProfile(): Promise<SpotifyUser | null> {
	const token = await getValidAccessToken();
	if (!token) return null;

	const response = await fetch('https://api.spotify.com/v1/me', {
		headers: { 'Authorization': `Bearer ${token}` }
	});

	if (!response.ok) return null;
	return await response.json();
}

export async function getUserPlaylists(userId: string): Promise<SpotifyPlaylist[]> {
	const token = await getValidAccessToken();
	if (!token) throw new Error('Not authenticated');

	const response = await fetch(`https://api.spotify.com/v1/users/${userId}/playlists?limit=50`, {
		headers: { 'Authorization': `Bearer ${token}` }
	});

	if (!response.ok) throw new Error('Failed to fetch playlists');
	const data = await response.json();
	// Filter for playlists the user can edit (usually their own or collaborative)
	return data.items.filter((p: any) => p.owner.id === userId || p.collaborative);
}

export async function createPlaylist(userId: string, name: string): Promise<SpotifyPlaylist> {
	const token = await getValidAccessToken();
	if (!token) throw new Error('Not authenticated');

	const response = await fetch(`https://api.spotify.com/v1/users/${userId}/playlists`, {
		method: 'POST',
		headers: {
			'Authorization': `Bearer ${token}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			name: name,
			description: 'Created with ScanPlay',
			public: false
		})
	});

	if (!response.ok) throw new Error('Failed to create playlist');
	return await response.json();
}

export async function addTracksToPlaylist(playlistId: string, uris: string[]) {
	const token = await getValidAccessToken();
	if (!token) throw new Error('Not authenticated');

	const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks`, {
		method: 'POST',
		headers: {
			'Authorization': `Bearer ${token}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			uris: uris
		})
	});

	if (!response.ok) throw new Error('Failed to add tracks');
}
