// Apple Music API helper functions

const STORAGE_KEY = 'apple_music_user_token';

// Get the stored Music User Token
export function getMusicUserToken(): string | null {
	if (typeof window === 'undefined') return null;
	return localStorage.getItem(STORAGE_KEY);
}

// Check if user is authenticated with Apple Music
export function isAppleMusicAuthenticated(): boolean {
	return !!getMusicUserToken();
}

// Load MusicKit JS if not already loaded
export async function loadMusicKit(): Promise<void> {
	return new Promise((resolve, reject) => {
		if (typeof window === 'undefined') return reject(new Error('Not in browser'));
		if (window.MusicKit) return resolve();

		const script = document.createElement('script');
		script.src = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
		script.async = true;
		script.onload = () => resolve();
		script.onerror = () => reject(new Error('Failed to load MusicKit'));
		document.body.appendChild(script);
	});
}

// Initialize MusicKit with developer token
export async function initializeMusicKit(): Promise<any> {
	const developerToken = process.env.NEXT_PUBLIC_APPLE_DEVELOPER_TOKEN;

	if (!developerToken) {
		throw new Error('Apple Music developer token not configured');
	}

	await loadMusicKit();

	await window.MusicKit.configure({
		developerToken,
		app: { name: 'Pic2Play', build: '1.0.0' }
	});

	return window.MusicKit.getInstance();
}

// Get MusicKit instance (assumes already initialized)
export function getMusicKitInstance(): any {
	if (!window.MusicKit) {
		throw new Error('MusicKit not loaded');
	}
	return window.MusicKit.getInstance();
}

// Search for tracks on Apple Music
export interface AppleMusicTrack {
	id: string;
	type: string;
	attributes: {
		name: string;
		artistName: string;
		albumName: string;
		durationInMillis: number;
		artwork?: {
			url: string;
			width: number;
			height: number;
		};
		previews?: Array<{ url: string }>;
		url: string;
	};
}

export async function searchAppleMusicTrack(query: string): Promise<AppleMusicTrack | null> {
	try {
		const music = getMusicKitInstance();

		const response = await music.api.music(`/v1/catalog/jp/search`, {
			term: query,
			types: ['songs'],
			limit: 1
		});

		const songs = response?.data?.results?.songs?.data;
		if (songs && songs.length > 0) {
			return songs[0];
		}

		return null;
	} catch (error) {
		console.error('Apple Music search failed:', error);
		return null;
	}
}

// Get user's playlists
export interface AppleMusicPlaylist {
	id: string;
	type: string;
	attributes: {
		name: string;
		description?: {
			standard: string;
		};
		artwork?: {
			url: string;
		};
		canEdit: boolean;
	};
}

export async function getUserPlaylists(): Promise<AppleMusicPlaylist[]> {
	const userToken = getMusicUserToken();
	if (!userToken) {
		throw new Error('User not authenticated with Apple Music');
	}

	try {
		const music = getMusicKitInstance();

		const response = await music.api.music('/v1/me/library/playlists', {
			limit: 50
		});

		return response?.data?.data || [];
	} catch (error) {
		console.error('Failed to get Apple Music playlists:', error);
		return [];
	}
}

// Create a new playlist
export async function createAppleMusicPlaylist(name: string, description?: string): Promise<AppleMusicPlaylist> {
	const userToken = getMusicUserToken();
	if (!userToken) {
		throw new Error('User not authenticated with Apple Music');
	}

	try {
		const music = getMusicKitInstance();

		const response = await music.api.music('/v1/me/library/playlists', {}, {
			fetchOptions: {
				method: 'POST',
				body: JSON.stringify({
					attributes: {
						name,
						description: description || 'Created with Pic2Play'
					}
				})
			}
		});

		return response?.data?.data?.[0];
	} catch (error) {
		console.error('Failed to create Apple Music playlist:', error);
		throw error;
	}
}

// Add tracks to a playlist
export async function addTracksToAppleMusicPlaylist(playlistId: string, trackIds: string[]): Promise<void> {
	const userToken = getMusicUserToken();
	if (!userToken) {
		throw new Error('User not authenticated with Apple Music');
	}

	try {
		const music = getMusicKitInstance();

		const tracks = trackIds.map(id => ({
			id,
			type: 'songs'
		}));

		await music.api.music(`/v1/me/library/playlists/${playlistId}/tracks`, {}, {
			fetchOptions: {
				method: 'POST',
				body: JSON.stringify({
					data: tracks
				})
			}
		});
	} catch (error) {
		console.error('Failed to add tracks to Apple Music playlist:', error);
		throw error;
	}
}

// Get artwork URL with proper size
export function getArtworkUrl(artwork: { url: string } | undefined, size: number = 300): string {
	if (!artwork?.url) {
		return '/placeholder-album.png';
	}
	return artwork.url.replace('{w}', String(size)).replace('{h}', String(size));
}

// Play a preview of a track
export async function playAppleMusicPreview(previewUrl: string): Promise<HTMLAudioElement> {
	const audio = new Audio(previewUrl);
	await audio.play();
	return audio;
}
