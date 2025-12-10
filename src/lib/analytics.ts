// Google Analytics event tracking helper

declare global {
	interface Window {
		gtag?: (...args: any[]) => void;
	}
}

type EventName =
	| 'spotify_login'
	| 'spotify_logout'
	| 'image_upload'
	| 'scan_start'
	| 'scan_complete'
	| 'add_to_playlist'
	| 'get_started'
	| 'preview_play'
	| 'create_playlist';

interface EventParams {
	event_category?: string;
	event_label?: string;
	value?: number;
	songs_count?: number;
	images_count?: number;
	playlist_name?: string;
	track_name?: string;
	[key: string]: any;
}

export function trackEvent(eventName: EventName, params?: EventParams) {
	if (typeof window !== 'undefined' && window.gtag) {
		window.gtag('event', eventName, {
			...params,
		});
		console.log(`[Analytics] Event: ${eventName}`, params);
	}
}

// Convenience functions for common events
export const analytics = {
	// Authentication
	spotifyLogin: () => trackEvent('spotify_login', { event_category: 'authentication' }),
	spotifyLogout: () => trackEvent('spotify_logout', { event_category: 'authentication' }),

	// Image handling
	imageUpload: (count: number) => trackEvent('image_upload', {
		event_category: 'scan',
		images_count: count
	}),

	// Scanning
	scanStart: (imagesCount: number) => trackEvent('scan_start', {
		event_category: 'scan',
		images_count: imagesCount
	}),
	scanComplete: (songsCount: number) => trackEvent('scan_complete', {
		event_category: 'scan',
		songs_count: songsCount
	}),

	// Playlist actions
	addToPlaylist: (songsCount: number) => trackEvent('add_to_playlist', {
		event_category: 'playlist',
		songs_count: songsCount
	}),
	createPlaylist: (playlistName: string) => trackEvent('create_playlist', {
		event_category: 'playlist',
		playlist_name: playlistName
	}),

	// Navigation
	getStarted: (songsCount: number) => trackEvent('get_started', {
		event_category: 'navigation',
		songs_count: songsCount
	}),

	// Playback
	previewPlay: (trackName: string) => trackEvent('preview_play', {
		event_category: 'playback',
		track_name: trackName
	}),
};
