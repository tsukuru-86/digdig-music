// 30-second previews from the iTunes Search API: no account or API key needed,
// and it allows browser requests (CORS *). Apple asks for roughly ≤20 calls a minute.

export interface SongPreview {
	/** 30-second AAC preview */
	url: string;
	title: string;
	artist: string;
	album?: string;
	genre?: string;
	/** 100×100 artwork; resize with previewArtwork() */
	artwork?: string;
	/** Apple Music page for the track */
	link?: string;
}

interface ItunesTrack {
	trackName?: string;
	artistName?: string;
	collectionName?: string;
	primaryGenreName?: string;
	previewUrl?: string;
	artworkUrl100?: string;
	trackViewUrl?: string;
}

const SEARCH_URL = 'https://itunes.apple.com/search';
const JAPANESE = /[\u3040-\u30ff\u3400-\u9fff]/;
// Karaoke, music-box and cover versions crowd the results for popular songs. A candidate
// carrying one of these is only acceptable when the wanted title carries the same marker.
const DERIVATIVES = [
	/karaoke|カラオケ|originally performed/i,
	/instrumental|インスト/i,
	/オルゴール|music ?box/i,
	/\bcover(ed)?\b|カバー/i,
	/tribute|トリビュート/i,
	/8-?bit/i,
	/lullaby|子守/i,
];

// Apple asks for roughly 20 calls a minute: allow a burst of 20, then one every 3 seconds.
const BURST = 20;
const REFILL_MS = 3000;
let tokens = BURST;
let refilledAt = Date.now();
let queue: Promise<void> = Promise.resolve();

function takeToken(): Promise<void> {
	const turn = queue.then(async () => {
		const now = Date.now();
		tokens = Math.min(BURST, tokens + (now - refilledAt) / REFILL_MS);
		refilledAt = now;
		if (tokens < 1) {
			await new Promise(resolve => setTimeout(resolve, (1 - tokens) * REFILL_MS));
			tokens = 1;
			refilledAt = Date.now();
		}
		tokens -= 1;
	});
	queue = turn.catch(() => {});
	return turn;
}

const normalize = (text: string) =>
	text.normalize('NFKC').toLowerCase().replace(/[\s'’"“”()（）[\]【】「」\-–—_.,!?！？・:：/]/g, '');

export function previewArtwork(url: string | undefined, px: number): string | undefined {
	return url?.replace(/\/\d+x\d+bb\.(jpg|png)$/, `/${px}x${px}bb.jpg`);
}

function score(track: ItunesTrack, title: string, artist: string): number {
	const name = normalize(track.trackName ?? '');
	const by = normalize(track.artistName ?? '');
	const wanted = normalize(title);
	const wantedBy = normalize(artist);
	if (!name || !wanted) return 0;

	let titleScore = 0;
	if (name === wanted) titleScore = 3;
	else if (name.startsWith(wanted) || name.includes(wanted)) titleScore = 2;
	// Free-text entries ("bohemian rhapsody queen") contain the track name instead.
	else if (wanted.includes(name)) titleScore = 1;
	if (titleScore === 0) return 0;

	let artistScore = 0;
	if (wantedBy) {
		if (by === wantedBy) artistScore = 3;
		else if (by && (by.includes(wantedBy) || wantedBy.includes(by))) artistScore = 2;
		// A same-titled song by someone else is a wrong demo, which is worse than none.
		else return 0;
	} else if (by && wanted.includes(by)) {
		artistScore = 2;
	}

	const candidate = `${track.trackName} ${track.collectionName ?? ''}`;
	if (DERIVATIVES.some(marker => marker.test(candidate) && !marker.test(title))) return 0;
	return titleScore + artistScore;
}

/** Best-matching preview for a song, or null when the catalogue has nothing that fits. */
export async function findPreview(song: { title: string; artist: string }): Promise<SongPreview | null> {
	const artist = /^unknown$/i.test(song.artist.trim()) ? '' : song.artist.trim();
	const term = `${song.title} ${artist}`.trim();
	// The Japanese store localises Western artist names into katakana, so only use it for Japanese titles.
	const params = new URLSearchParams({ term, country: JAPANESE.test(term) ? 'JP' : 'US', media: 'music', entity: 'song', limit: '10' });
	await takeToken();
	const response = await fetch(`${SEARCH_URL}?${params}`, { signal: AbortSignal.timeout(15000) });
	if (!response.ok) throw new Error(`iTunes (${response.status})`);

	const data: { results?: ItunesTrack[] } = await response.json();
	let best: ItunesTrack | null = null;
	let bestScore = 0;
	for (const track of data.results ?? []) {
		if (!track.previewUrl) continue;
		const value = score(track, song.title, artist);
		if (value > bestScore) {
			best = track;
			bestScore = value;
		}
	}
	if (!best?.previewUrl) return null;

	return {
		url: best.previewUrl,
		title: best.trackName ?? song.title,
		artist: best.artistName ?? artist,
		album: best.collectionName,
		genre: best.primaryGenreName,
		artwork: best.artworkUrl100,
		link: best.trackViewUrl,
	};
}
