'use client';

import Image from 'next/image';
import { ListMusic, Trash2 } from 'lucide-react';
import { artworkOf, isPlayable, type StagedSong } from '@/lib/scan';
import s from './studio.module.css';

interface PlaylistBannerProps {
	songs: StagedSong[];
	onClear: () => void;
	clearDisabled: boolean;
}

/** Header of the tracklist, dressed like a playlist: cover mosaic over the lead artwork, blurred. */
export default function PlaylistBanner({ songs, onClear, clearDisabled }: PlaylistBannerProps) {
	const playable = songs.filter(isPlayable);
	const covers = playable.map(song => artworkOf(song, 'large')).filter((url): url is string => Boolean(url));
	const lead = covers[0];

	return (
		<div className={s.banner}>
			{lead && (
				<span key={lead} className={s.bannerBackdrop} aria-hidden>
					<Image src={lead} alt="" fill unoptimized sizes="480px" />
				</span>
			)}
			<div className={s.cover} data-mosaic={covers.length >= 4 || undefined} aria-hidden>
				{covers.length >= 4 ? (
					covers.slice(0, 4).map((url, i) => <Image key={i} src={url} alt="" width={64} height={64} unoptimized />)
				) : lead ? (
					<Image src={lead} alt="" fill unoptimized sizes="96px" />
				) : (
					<ListMusic />
				)}
			</div>
			<div className={s.bannerText}>
				<span className={s.bannerLabel}>02 · Playlist</span>
				<h2 className={s.bannerTitle}>曲リスト</h2>
				<span className={s.bannerMeta}>
					{songs.length}曲 · <b>{playable.length}曲</b>が再生可能
				</span>
			</div>
			<button type="button" className={s.bannerClear} onClick={onClear} disabled={clearDisabled} aria-label="曲リストをすべて削除" title="すべて削除">
				<Trash2 aria-hidden />
			</button>
		</div>
	);
}
