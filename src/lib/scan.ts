import { findPreview, previewArtwork, type SongPreview } from './itunes';
import { getArtist, getSpotifyAccessToken, searchArtist, searchTrack, SpotifyTrack } from './spotify';

export interface StagedSong {
	id: string;
	title: string;
	artist: string;
	explanation?: string;
	spotifyId?: string;
	spotifyTrack?: SpotifyTrack;
	genre?: string;
	/** Spotify lookup state; a 30s preview can exist independently of it. */
	status: 'pending' | 'searching' | 'found' | 'not_found';
	preview?: SongPreview;
	/** Preview lookup state; unset means never looked up (e.g. songs saved before previews existed). */
	previewStatus?: 'found' | 'none' | 'failed';
}

export interface StudioImage {
	id: string;
	/** Downscaled JPEG data URL — this is what gets sent to the scan API. */
	url: string;
	name: string;
	scanned: boolean;
}

export type MatchResult = Partial<Pick<StagedSong, 'status' | 'spotifyId' | 'spotifyTrack' | 'genre' | 'preview' | 'previewStatus'>>;

export const MAX_IMAGES = 10;
const MAX_EDGE = 1600;
const MATCH_CONCURRENCY = 4;
const SPOTIFY_TIMEOUT_MS = 15000;

export const createId = () => Math.random().toString(36).slice(2, 11);

/** Something to play without a Spotify account: a matched track (embed) or a 30s preview. */
export const isPlayable = (song: StagedSong) => Boolean(song.spotifyId || song.preview);

/** Spotify art first (listed largest first: 640, 300, 64), then the preview's. */
export function artworkOf(song: StagedSong, size: 'small' | 'large' = 'small'): string | undefined {
	const images = song.spotifyTrack?.album?.images ?? [];
	const spotify = (size === 'small' ? images[images.length - 1] : images[1] ?? images[0])?.url;
	return spotify ?? previewArtwork(song.preview?.artwork, size === 'small' ? 160 : 600);
}

export const songKey = (song: { title: string; artist: string }) =>
	`${song.title}\u0000${song.artist}`.toLowerCase().replace(/\s+/g, ' ').trim();

/** Drops songs that are already listed (or repeated within the batch). */
export function withoutKnownSongs<T extends { title: string; artist: string }>(incoming: T[], existing: { title: string; artist: string }[]): T[] {
	const seen = new Set(existing.map(songKey));
	return incoming.filter(song => {
		const key = songKey(song);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

/** Some drag sources and clipboards hand over files without a MIME type; fall back to the extension. */
export const isImageFile = (file: File) =>
	file.type.startsWith('image/') || (file.type === '' && /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i.test(file.name));

/**
 * Phone photos are several MB each and the scan request carries every image as base64,
 * so shrink them to a size that is still legible for text recognition.
 */
export async function prepareImage(file: File): Promise<string> {
	const objectUrl = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = objectUrl;
		await img.decode();
		if (!img.naturalWidth || !img.naturalHeight) throw new Error('Image has no dimensions');

		const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(img.naturalWidth * scale);
		canvas.height = Math.round(img.naturalHeight * scale);
		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Canvas is not available');

		// JPEG has no alpha; transparent screenshots would otherwise turn black.
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
		return canvas.toDataURL('image/jpeg', 0.85);
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}

/** One song per line: "Title - Artist", "Title / Artist", or just free text to search for. */
export function parseTrackLines(text: string): { title: string; artist: string }[] {
	return text
		.split('\n')
		.map(line => line.trim())
		.filter(Boolean)
		.map(line => {
			const match = line.match(/^(.+?)(?:\s+[-–—/]\s+|\s*／\s*)(.+)$/);
			return match ? { title: match[1].trim(), artist: match[2].trim() } : { title: line, artist: '' };
		});
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Spotifyに接続できませんでした。');

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const expired = new Promise<never>((_, reject) => {
		timer = setTimeout(() => reject(new Error('Spotifyから応答がありません。')), ms);
	});
	return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

async function matchOnSpotify(token: string, song: { title: string; artist: string }): Promise<MatchResult> {
	// The scan prompt answers "Unknown" for unreadable artists, which only hurts the search.
	const artist = /^unknown$/i.test(song.artist.trim()) ? '' : song.artist;
	const track = await searchTrack(token, `${song.title} ${artist}`.trim());
	if (!track) return { status: 'not_found' };

	let genre: string | undefined;
	const primaryArtist = track.artists?.[0];
	if (primaryArtist) {
		try {
			const artistById = primaryArtist.id ? await getArtist(token, primaryArtist.id) : null;
			const artistBySearch = !artistById && primaryArtist.name ? await searchArtist(token, primaryArtist.name) : null;
			const found = artistById || artistBySearch;
			if (found?.genres?.length) genre = found.genres.slice(0, 2).join(' / ');
		} catch (e) {
			console.warn('Genre fetch failed', e);
		}
	}

	return { status: 'found', spotifyId: track.id, spotifyTrack: track, genre };
}

type MatchTarget = { id: string; title: string; artist: string; preview?: SongPreview };

async function runPool<T>(items: T[], worker: (item: T) => Promise<void>) {
	let next = 0;
	const lane = async () => {
		while (next < items.length) await worker(items[next++]);
	};
	await Promise.all(Array.from({ length: Math.min(MATCH_CONCURRENCY, items.length) }, lane));
}

/**
 * Looks songs up on Spotify (unless `spotify: false`) and for a 30s preview. The two run in
 * separate queues and report separately, so a slow or failing Spotify never holds up previews;
 * `done` marks the result that settles a song (the Spotify one, or the preview when Spotify is off).
 * Songs Spotify could not check come back as 'pending', and previews that could not be fetched
 * as previewStatus 'failed', so both can be retried. The returned string explains a Spotify
 * failure (null when every Spotify lookup went through).
 */
export async function matchSongs(
	songs: MatchTarget[],
	onResult: (id: string, result: MatchResult, progress: { done: boolean }) => void,
	{ spotify = true }: { spotify?: boolean } = {},
): Promise<string | null> {
	let failure: string | null = null;
	// Requested once up front and shared by the Spotify queue.
	const token: Promise<string | null> = spotify
		? withTimeout(getSpotifyAccessToken(), SPOTIFY_TIMEOUT_MS).catch(error => {
			failure = errorMessage(error);
			return null;
		})
		: Promise.resolve(null);

	const lookUpPreview = async (song: MatchTarget): Promise<MatchResult> => {
		if (song.preview) return { previewStatus: 'found' };
		try {
			const preview = await findPreview(song);
			return preview ? { preview, previewStatus: 'found' } : { previewStatus: 'none' };
		} catch (error) {
			console.warn(`Preview lookup failed for ${song.title}`, error);
			return { previewStatus: 'failed' };
		}
	};

	const lookUpSpotify = async (song: MatchTarget): Promise<MatchResult> => {
		try {
			const value = await token;
			return value ? await withTimeout(matchOnSpotify(value, song), SPOTIFY_TIMEOUT_MS) : { status: 'pending' };
		} catch (error) {
			failure = errorMessage(error);
			console.error(`Failed to search for ${song.title}`, error);
			return { status: 'pending' };
		}
	};

	await Promise.all([
		runPool(songs, async song => onResult(song.id, await lookUpPreview(song), { done: !spotify })),
		spotify ? runPool(songs, async song => onResult(song.id, await lookUpSpotify(song), { done: true })) : null,
	]);
	return failure;
}
