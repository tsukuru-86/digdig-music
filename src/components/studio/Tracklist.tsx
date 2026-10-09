'use client';

import type { MouseEvent } from 'react';
import Image from 'next/image';
import { Disc3, Loader2, Pause, Play, X } from 'lucide-react';
import { artworkOf, type StagedSong } from '@/lib/scan';
import s from './studio.module.css';

const STATUS_LABEL: Record<StagedSong['status'], string> = {
	found: 'Spotify',
	searching: '照合中',
	pending: '未照合',
	not_found: '見つかりません',
};

/**
 * When a row is removed from the keyboard (a click with detail 0), hand focus to the
 * neighbouring row's matching button (any button as a fallback) so it doesn't fall back to <body>.
 */
export function focusNeighbourAfterRemoval(event: MouseEvent<HTMLButtonElement>, className: string) {
	if (event.detail !== 0) return;
	const row = event.currentTarget.closest('li');
	const neighbour = row?.nextElementSibling ?? row?.previousElementSibling;
	const next =
		neighbour?.querySelector<HTMLButtonElement>(`.${CSS.escape(className)}:not(:disabled)`) ??
		neighbour?.querySelector<HTMLButtonElement>('button:not(:disabled)');
	if (next) requestAnimationFrame(() => next.focus());
}

/** What will actually play wins over what was read from the image. */
export function displayTitle(song: StagedSong) {
	return song.spotifyTrack?.name || song.preview?.title || song.title;
}

function displayArtist(song: StagedSong) {
	const read = /^unknown$/i.test(song.artist.trim()) ? '' : song.artist;
	return song.spotifyTrack?.artists?.map(a => a.name).join(', ') || song.preview?.artist || read || 'アーティスト不明';
}

interface TracklistProps {
	songs: StagedSong[];
	playingId: string | null;
	progress: number;
	onTogglePreview: (song: StagedSong) => void;
	onRemove: (id: string) => void;
}

export default function Tracklist({ songs, playingId, progress, onTogglePreview, onRemove }: TracklistProps) {
	return (
		<ol className={s.tracks}>
			{songs.map((song, index) => {
				const title = displayTitle(song);
				const artwork = artworkOf(song);
				const playing = playingId === song.id;
				const genre = song.genre || song.preview?.genre;
				// With a preview found, the Spotify state only matters once it succeeds. A preview
				// lookup that failed (rather than found nothing) is still worth a retry: 未照合.
				const showStatus = song.status === 'searching' || (!song.preview && !song.spotifyId);
				const state = song.status === 'not_found' && song.previewStatus === 'failed' ? 'pending' : song.status;
				const cover = artwork ? <Image src={artwork} alt="" fill unoptimized sizes="56px" /> : <Disc3 aria-hidden />;

				return (
					<li key={song.id} className={s.track} data-status={song.status} data-playing={playing || undefined}>
						{artwork && (
							<span className={s.trackGlow} aria-hidden>
								<Image src={artwork} alt="" fill unoptimized sizes="64px" />
							</span>
						)}
						<span className={s.trackNo}>{String(index + 1).padStart(2, '0')}</span>
						{song.preview ? (
							<button
								type="button"
								className={`${s.art} ${s.artButton}`}
								onClick={() => onTogglePreview(song)}
								aria-pressed={playing}
								aria-label={playing ? `「${title}」の試聴を止める` : `「${title}」を試聴`}
							>
								{cover}
								<span className={s.artPlay} aria-hidden>
									{playing ? <Pause /> : <Play />}
								</span>
								{playing && (
									<span className={s.eq} aria-hidden>
										<i />
										<i />
										<i />
									</span>
								)}
							</button>
						) : (
							<span className={s.art}>{cover}</span>
						)}
						<span className={s.trackBody}>
							<span className={s.trackTitle}>{title}</span>
							<span className={s.trackArtist}>{displayArtist(song)}</span>
							<span className={s.trackTags}>
								{showStatus && (
									<span className={s.status} data-status={state}>
										{state === 'searching' ? <Loader2 className={s.spin} aria-hidden /> : <span className={s.statusDot} aria-hidden />}
										{STATUS_LABEL[state]}
									</span>
								)}
								{!showStatus && song.spotifyId && (
									<span className={s.status} data-status="found">
										<span className={s.statusDot} aria-hidden />
										Spotify
									</span>
								)}
								{!showStatus && song.preview && (
									<span className={s.previewTag}>
										<Play aria-hidden />
										試聴
									</span>
								)}
								{genre && <span className={s.genre}>{genre}</span>}
							</span>
						</span>
						<button
							type="button"
							className={s.rowRemove}
							onClick={event => {
								focusNeighbourAfterRemoval(event, s.rowRemove);
								onRemove(song.id);
							}}
							aria-label={`「${title}」をリストから削除`}
						>
							<X aria-hidden />
						</button>
						{playing && <span className={s.trackProgress} style={{ width: `${progress * 100}%` }} aria-hidden />}
					</li>
				);
			})}
		</ol>
	);
}
