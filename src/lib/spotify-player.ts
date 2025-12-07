// Spotify Web Playback SDK types
interface SpotifyPlayer {
	connect(): Promise<boolean>;
	disconnect(): void;
	addListener(event: string, callback: (data: any) => void): void;
	removeListener(event: string): void;
	getCurrentState(): Promise<SpotifyPlaybackState | null>;
	setName(name: string): void;
	getVolume(): Promise<number>;
	setVolume(volume: number): Promise<void>;
	pause(): Promise<void>;
	resume(): Promise<void>;
	togglePlay(): Promise<void>;
	seek(position_ms: number): Promise<void>;
	previousTrack(): Promise<void>;
	nextTrack(): Promise<void>;
}

interface SpotifyPlaybackState {
	context: {
		uri: string;
		metadata: any;
	};
	disallows: {
		pausing: boolean;
		skipping_prev: boolean;
	};
	paused: boolean;
	position: number;
	repeat_mode: number;
	shuffle: boolean;
	track_window: {
		current_track: SpotifyTrack;
		previous_tracks: SpotifyTrack[];
		next_tracks: SpotifyTrack[];
	};
}

interface SpotifyTrack {
	uri: string;
	id: string;
	type: string;
	media_type: string;
	name: string;
	is_playable: boolean;
	album: {
		uri: string;
		name: string;
		images: { url: string }[];
	};
	artists: { uri: string; name: string }[];
	duration_ms?: number;
}

interface SpotifyPlayerInit {
	name: string;
	getOAuthToken: (cb: (token: string) => void) => void;
	volume: number;
}

interface SpotifySDK {
	Player: new (options: SpotifyPlayerInit) => SpotifyPlayer;
}

declare global {
	interface Window {
		onSpotifyWebPlaybackSDKReady: () => void;
		Spotify: SpotifySDK;
	}
}

let player: SpotifyPlayer | null = null;
let deviceId: string | null = null;

export interface PlayerState {
	isPlaying: boolean;
	currentTrack: SpotifyTrack | null;
	position: number;
	duration: number;
}

type PlayerStateCallback = (state: PlayerState) => void;
let stateCallbacks: PlayerStateCallback[] = [];

export function subscribeToPlayerState(callback: PlayerStateCallback) {
	stateCallbacks.push(callback);
	return () => {
		stateCallbacks = stateCallbacks.filter(cb => cb !== callback);
	};
}

function notifyStateChange(state: PlayerState) {
	stateCallbacks.forEach(cb => cb(state));
}

export async function initializePlayer(getAccessToken: () => Promise<string | null>): Promise<boolean> {
	if (player) {
		console.log('Player already initialized');
		return true;
	}

	// Wait for SDK to load
	await waitForSpotifySDK();

	const token = await getAccessToken();
	if (!token) {
		console.error('No access token available');
		return false;
	}

	player = new window.Spotify.Player({
		name: 'ScanPlay Web Player',
		getOAuthToken: async (cb: (token: string) => void) => {
			const accessToken = await getAccessToken();
			if (accessToken) cb(accessToken);
		},
		volume: 0.5
	});

	// Error handling
	player.addListener('initialization_error', ({ message }: { message: string }) => {
		console.error('Initialization error:', message);
	});
	player.addListener('authentication_error', ({ message }: { message: string }) => {
		console.error('Authentication error:', message);
	});
	player.addListener('account_error', ({ message }: { message: string }) => {
		console.error('Account error:', message);
	});
	player.addListener('playback_error', ({ message }: { message: string }) => {
		console.error('Playback error:', message);
	});

	// Ready
	player.addListener('ready', ({ device_id }: { device_id: string }) => {
		console.log('Ready with Device ID', device_id);
		deviceId = device_id;
	});

	// Not Ready
	player.addListener('not_ready', ({ device_id }: { device_id: string }) => {
		console.log('Device ID has gone offline', device_id);
		deviceId = null;
	});

	// Player state changes
	player.addListener('player_state_changed', (state: SpotifyPlaybackState | null) => {
		if (!state) return;

		const playerState: PlayerState = {
			isPlaying: !state.paused,
			currentTrack: state.track_window.current_track,
			position: state.position,
			duration: state.track_window.current_track?.duration_ms || 0
		};

		notifyStateChange(playerState);
	});

	// Connect to the player
	const connected = await player.connect();
	return connected;
}

function waitForSpotifySDK(): Promise<void> {
	return new Promise((resolve) => {
		if (window.Spotify) {
			resolve();
		} else {
			window.onSpotifyWebPlaybackSDKReady = () => {
				resolve();
			};
		}
	});
}

export async function playTrack(trackUri: string, accessToken: string): Promise<void> {
	if (!deviceId) {
		throw new Error('Player not ready');
	}

	await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
		method: 'PUT',
		headers: {
			'Authorization': `Bearer ${accessToken}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			uris: [trackUri]
		})
	});
}

export async function pausePlayer(): Promise<void> {
	if (!player) return;
	await player.pause();
}

export async function resumePlayer(): Promise<void> {
	if (!player) return;
	await player.resume();
}

export async function togglePlayPause(): Promise<void> {
	if (!player) return;
	await player.togglePlay();
}

export async function skipToNext(): Promise<void> {
	if (!player) return;
	await player.nextTrack();
}

export async function skipToPrevious(): Promise<void> {
	if (!player) return;
	await player.previousTrack();
}

export async function seekToPosition(positionMs: number): Promise<void> {
	if (!player) return;
	await player.seek(positionMs);
}

export async function setVolume(volume: number): Promise<void> {
	if (!player) return;
	await player.setVolume(volume);
}

export function getDeviceId(): string | null {
	return deviceId;
}

export function disconnectPlayer(): void {
	if (player) {
		player.disconnect();
		player = null;
		deviceId = null;
	}
}
