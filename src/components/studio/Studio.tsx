'use client';

import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ImagePlus, Loader2, Play, RotateCw, ScanLine, Settings, TriangleAlert, Undo2, X } from 'lucide-react';
import { identifySongsFromImages } from '@/lib/gemini';
import { analytics } from '@/lib/analytics';
import { usePreviewPlayer } from '@/lib/use-preview-player';
import {
	MAX_IMAGES,
	createId,
	isImageFile,
	isPlayable,
	matchSongs,
	parseTrackLines,
	prepareImage,
	withoutKnownSongs,
	type MatchResult,
	type StagedSong,
	type StudioImage,
} from '@/lib/scan';
import ImageTray from './ImageTray';
import Tracklist, { displayTitle } from './Tracklist';
import ManualEntry from './ManualEntry';
import PlaylistBanner from './PlaylistBanner';
import { useWindowImageDrop } from './useWindowImageDrop';
import s from './studio.module.css';

interface StudioProps {
	images: StudioImage[];
	setImages: Dispatch<SetStateAction<StudioImage[]>>;
	songs: StagedSong[];
	setSongs: Dispatch<SetStateAction<StagedSong[]>>;
	onOpenPlayer: () => void;
	onOpenSettings: () => void;
}

type ScanState =
	| { phase: 'reading'; imageIds: ReadonlySet<string> }
	| { phase: 'matching'; done: number; total: number };
type Notice = { tone: 'warn' | 'error'; text: string };
type UndoSnapshot = { label: string; images: StudioImage[]; songs: StagedSong[] };
type DockAction = { label: string; icon: ReactNode; onClick?: () => void; disabled?: boolean };

// The scan is a single request with no real progress, so narrate what it is doing.
const READING_MESSAGES = ['画像から文字を探しています…', '曲名とアーティストを読み取っています…', '曲ごとの解説を書いています…'];
const NO_IDS: ReadonlySet<string> = new Set();

/** Explains a failed Spotify lookup, pointing out that previews still work when some were found. */
const spotifyNotice = (failure: string, previews: number, lead = '曲名は読み取れましたが、') =>
	previews > 0
		? `Spotifyとは照合できませんでしたが、${previews}曲は試聴できます。${failure}`
		: `${lead}Spotifyとの照合に失敗しました。${failure}`;

/** Snapshot order, current version of each item where it still exists, then anything added since. */
function mergeBack<T extends { id: string }>(snapshot: T[], current: T[]): T[] {
	const latest = new Map(current.map(item => [item.id, item]));
	const merged = snapshot.map(item => latest.get(item.id) ?? item);
	const mergedIds = new Set(merged.map(item => item.id));
	return [...merged, ...current.filter(item => !mergedIds.has(item.id))];
}

export default function Studio({ images, setImages, songs, setSongs, onOpenPlayer, onOpenSettings }: StudioProps) {
	const [scan, setScan] = useState<ScanState | null>(null);
	const [readingStep, setReadingStep] = useState(0);
	const [importing, setImporting] = useState(0);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [undo, setUndo] = useState<UndoSnapshot | null>(null);
	const [entryOpen, setEntryOpen] = useState(false);
	const [revealTick, setRevealTick] = useState(0);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const tracksRef = useRef<HTMLElement>(null);
	// Async handlers read this so they dedupe against the list as it is now, not as it was when they started.
	const songsRef = useRef(songs);

	useEffect(() => {
		songsRef.current = songs;
	});

	const preview = usePreviewPlayer({
		onError: () => setNotice({ tone: 'error', text: '試聴を再生できませんでした。通信状況を確認して、もう一度お試しください。' }),
	});
	const previewLookups = useRef(new Set<string>());

	const pendingImages = images.filter(img => !img.scanned);
	const playable = songs.filter(isPlayable);
	// Spotify lookups that failed, or previews that couldn't be fetched (e.g. rate-limited).
	const retryable = songs.filter(song => song.status === 'pending' || song.previewStatus === 'failed');
	const isMatching = songs.some(song => song.status === 'searching');
	const isScanning = scan !== null;
	const isEmpty = images.length === 0 && songs.length === 0 && importing === 0;
	const showTracks = !isEmpty || entryOpen;
	const split = songs.length > 0;

	useEffect(() => {
		if (scan?.phase !== 'reading') return;
		const timer = setInterval(() => setReadingStep(step => Math.min(step + 1, READING_MESSAGES.length - 1)), 2600);
		return () => clearInterval(timer);
	}, [scan?.phase]);

	useEffect(() => {
		if (!undo) return;
		const timer = setTimeout(() => setUndo(null), 6000);
		return () => clearTimeout(timer);
	}, [undo]);

	// On a phone the tracklist sits below the images; bring it into view when a scan fills it.
	useEffect(() => {
		if (revealTick === 0) return;
		const section = tracksRef.current;
		if (!section || section.getBoundingClientRect().top < window.innerHeight * 0.55) return;
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
	}, [revealTick]);

	const openPicker = () => fileInputRef.current?.click();

	const addFiles = async (files: File[]) => {
		const candidates = files.filter(isImageFile);
		if (candidates.length === 0) {
			if (files.length > 0) setNotice({ tone: 'error', text: '画像ファイルを選んでください。' });
			return;
		}

		const accepted = candidates.slice(0, Math.max(0, MAX_IMAGES - images.length - importing));
		const problems: string[] = [];
		if (accepted.length > 0) {
			setUndo(null);
			setImporting(count => count + accepted.length);
			// One at a time: decoding several full-size phone photos at once can run iOS out of memory.
			// Each image shows up as soon as it is ready.
			let added = 0;
			for (const file of accepted) {
				try {
					const url = await prepareImage(file);
					setImages(prev => [...prev, { id: createId(), url, name: file.name, scanned: false }].slice(0, MAX_IMAGES));
					added += 1;
				} catch (error) {
					console.warn('Could not read image', file.name, error);
				} finally {
					setImporting(count => count - 1);
				}
			}
			if (added > 0) analytics.imageUpload(added);
			if (added < accepted.length) {
				problems.push(`${accepted.length - added}枚の画像を読み込めませんでした。JPG・PNG・WebPでお試しください。`);
			}
		}
		if (accepted.length < candidates.length) {
			problems.push(`画像は${MAX_IMAGES}枚までです。${candidates.length - accepted.length}枚は追加していません。`);
		}
		setNotice(problems.length > 0 ? { tone: 'warn', text: problems.join('') } : null);
	};

	const isDragging = useWindowImageDrop(files => {
		void addFiles(files);
	});

	const applyMatch = useCallback(
		(id: string, result: MatchResult) => {
			setSongs(prev => {
				const current = prev.find(song => song.id === id);
				if (!current) return prev;
				const merged = { ...current, ...result };
				// When a lookup settles (it carries a Spotify status), two readings can turn out to be
				// the same track; keep the one already listed. Without Spotify the preview is the
				// only identity there is. Preview-only updates never drop songs.
				if (result.status && result.status !== 'searching') {
					const sameTrack = (song: StagedSong) =>
						merged.spotifyId ? song.spotifyId === merged.spotifyId : !!merged.preview && song.preview?.url === merged.preview.url;
					if (prev.some(song => song.id !== id && sameTrack(song))) return prev.filter(song => song.id !== id);
				}
				return prev.map(song => (song.id === id ? merged : song));
			});
		},
		[setSongs],
	);

	// Songs that never had a preview looked up (saved before previews existed, or put back by
	// undo mid-lookup) get one in the background. Failed lookups wait for the retry button.
	useEffect(() => {
		const targets = songs.filter(
			song => !song.preview && song.status !== 'searching' && !song.previewStatus && !previewLookups.current.has(song.id),
		);
		if (targets.length === 0) return;
		targets.forEach(song => previewLookups.current.add(song.id));
		void matchSongs(targets, applyMatch, { spotify: false }).finally(() => {
			targets.forEach(song => previewLookups.current.delete(song.id));
		});
	}, [songs, applyMatch]);

	const scanImages = async () => {
		const batch = images.filter(img => !img.scanned);
		if (batch.length === 0 || isScanning) return;
		const batchIds = new Set(batch.map(img => img.id));
		setUndo(null);
		setNotice(null);
		setReadingStep(0);
		setScan({ phase: 'reading', imageIds: batchIds });
		analytics.scanStart(batch.length);

		try {
			const found = await identifySongsFromImages(batch.map(img => img.url));
			const readings = (Array.isArray(found) ? found : [])
				.map(song => ({ title: String(song?.title ?? '').trim(), artist: String(song?.artist ?? '').trim(), explanation: song?.explanation }))
				.filter(song => song.title);
			// An empty answer can also mean a malformed response, so leave those images scannable.
			if (readings.length > 0) {
				setImages(prev => prev.map(img => (batchIds.has(img.id) ? { ...img, scanned: true } : img)));
			}

			const fresh = withoutKnownSongs(
				readings.map(song => ({ ...song, id: createId(), status: 'searching' as const })),
				songsRef.current,
			);
			if (fresh.length === 0) {
				analytics.scanComplete(0);
				setNotice({
					tone: 'warn',
					text: readings.length === 0
						? '曲を見つけられませんでした。もう一度スキャンするか、曲名やアーティスト名がはっきり写った画像でお試しください。'
						: '見つかった曲は、すべてリストに追加済みです。',
				});
				return;
			}

			setSongs(prev => [...prev, ...fresh]);
			setRevealTick(tick => tick + 1);
			setScan({ phase: 'matching', done: 0, total: fresh.length });

			let matched = 0;
			let previews = 0;
			const failure = await matchSongs(fresh, (id, result, { done }) => {
				if (result.status === 'found') matched += 1;
				if (result.preview) previews += 1;
				applyMatch(id, result);
				if (done) setScan(prev => (prev?.phase === 'matching' ? { ...prev, done: prev.done + 1 } : prev));
			});
			analytics.scanComplete(matched);
			if (failure) setNotice({ tone: 'warn', text: spotifyNotice(failure, previews) });
		} catch (error) {
			console.error('Analysis failed:', error);
			const detail = error instanceof Error ? `（${error.message}）` : '';
			setNotice({ tone: 'error', text: `画像を読み取れませんでした。少し待ってから、もう一度スキャンしてください。${detail}` });
		} finally {
			setScan(null);
		}
	};

	const addTyped = async (text: string) => {
		const fresh = withoutKnownSongs(
			parseTrackLines(text).map(line => ({ ...line, id: createId(), status: 'searching' as const })),
			songsRef.current,
		);
		if (fresh.length === 0) {
			setNotice({ tone: 'warn', text: 'その曲はすでにリストにあります。' });
			return;
		}
		setUndo(null);
		setNotice(null);
		setSongs(prev => [...prev, ...fresh]);
		let previews = 0;
		const failure = await matchSongs(fresh, (id, result) => {
			if (result.preview) previews += 1;
			applyMatch(id, result);
		});
		if (failure) setNotice({ tone: 'warn', text: spotifyNotice(failure, previews, '') });
	};

	const rematch = async () => {
		// Failed Spotify lookups get a full retry; songs only missing their preview just retry that.
		const spotifyTargets = songs.filter(song => song.status === 'pending');
		const previewTargets = songs.filter(song => song.status !== 'pending' && song.status !== 'searching' && song.previewStatus === 'failed');
		if (spotifyTargets.length + previewTargets.length === 0) return;
		const ids = new Set(spotifyTargets.map(song => song.id));
		setUndo(null);
		setNotice(null);
		setSongs(prev => prev.map(song => (ids.has(song.id) ? { ...song, status: 'searching' } : song)));
		const [failure] = await Promise.all([
			spotifyTargets.length > 0 ? matchSongs(spotifyTargets, applyMatch) : null,
			previewTargets.length > 0 ? matchSongs(previewTargets, applyMatch, { spotify: false }) : null,
		]);
		if (failure) setNotice({ tone: 'warn', text: `まだSpotifyと照合できません。${failure}` });
	};

	const remember = (label: string) => setUndo({ label, images, songs });

	const removeImage = (id: string) => {
		remember('画像を削除しました');
		setImages(prev => prev.filter(img => img.id !== id));
	};

	const clearImages = () => {
		remember(`画像${images.length}枚を削除しました`);
		setImages([]);
	};

	const removeSong = (id: string) => {
		const song = songs.find(item => item.id === id);
		if (preview.playingId === id) preview.stop();
		remember(song ? `「${displayTitle(song)}」を削除しました` : '曲を削除しました');
		setSongs(prev => prev.filter(item => item.id !== id));
	};

	const clearSongs = () => {
		preview.stop();
		remember(`${songs.length}曲を削除しました`);
		setSongs([]);
	};

	// Put removed items back in their old places without rolling back anything that
	// changed since (e.g. Spotify results that arrived after the removal).
	const restore = () => {
		if (!undo) return;
		setImages(current => mergeBack(undo.images, current).slice(0, MAX_IMAGES));
		setSongs(current =>
			mergeBack(
				// A lookup that finished while the song was gone won't report back again; let it be retried.
				undo.songs.map(song => (song.status === 'searching' ? { ...song, status: 'pending' } : song)),
				current,
			),
		);
		setUndo(null);
	};

	const openPlayer = () => {
		analytics.getStarted(playable.length);
		onOpenPlayer();
	};

	let primary: DockAction | null = null;
	let secondary: DockAction | null = null;
	if (isScanning) {
		primary = { label: 'スキャン中…', icon: <Loader2 className={s.spin} />, disabled: true };
	} else if (pendingImages.length > 0) {
		primary = { label: `${pendingImages.length}枚の画像をスキャン`, icon: <ScanLine />, onClick: () => void scanImages() };
		if (playable.length > 0) secondary = { label: 'プレイヤー', icon: <Play />, onClick: openPlayer };
	} else if (playable.length > 0) {
		primary = { label: `${playable.length}曲をプレイヤーで開く`, icon: <Play />, onClick: openPlayer };
		if (retryable.length > 0) secondary = { label: '再照合', icon: <RotateCw />, onClick: () => void rematch(), disabled: isMatching };
	} else if (isMatching) {
		primary = { label: 'Spotifyで照合中…', icon: <Loader2 className={s.spin} />, disabled: true };
	} else if (retryable.length > 0) {
		primary = { label: 'もう一度照合', icon: <RotateCw />, onClick: () => void rematch() };
	} else if (!isEmpty) {
		primary = { label: '画像を追加', icon: <ImagePlus />, onClick: openPicker };
	}

	let status: string | null = null;
	if (scan?.phase === 'reading') status = READING_MESSAGES[readingStep];
	else if (scan?.phase === 'matching') status = `Spotifyで照合中  ${scan.done} / ${scan.total}`;
	else if (pendingImages.length > 0) status = `スキャン待ちの画像 ${pendingImages.length}枚`;

	const showDock = !isEmpty || notice !== null || undo !== null;

	return (
		<main lang="ja" className={s.studio}>
			<div className={s.frame} data-split={split || undefined}>
				<header className={s.topbar}>
					<div className={s.wordmark}>
						<svg className={s.logoMark} viewBox="0 0 28 28" aria-hidden>
							<defs>
								<linearGradient id="pic2play-mark" x1="0" y1="0" x2="1" y2="1">
									<stop offset="0" stopColor="#22d3ee" />
									<stop offset="1" stopColor="#8b5cf6" />
								</linearGradient>
							</defs>
							<rect width="28" height="28" rx="8" fill="url(#pic2play-mark)" />
							<path d="M11.5 8.75v10.5L20 14z" fill="#0b1020" />
						</svg>
						<span>
							Pic<b>2</b>Play
						</span>
					</div>
					<button type="button" className={s.iconButton} onClick={onOpenSettings} aria-label="設定">
						<Settings aria-hidden />
					</button>
				</header>

				{isEmpty && (
					<section className={s.hero}>
						<p className={s.eyebrow}>Photo → Playlist</p>
						<h1 className={s.heroTitle}>
							その一枚から、
							<br />
							<span className={s.gradientText}>プレイリストを。</span>
						</h1>
						<p className={s.lede}>
							フェスのラインナップ、セトリ、プレイリストのスクショ。写っている曲名をAIが読み取り、Spotifyで聴けるリストにまとめます。
						</p>
					</section>
				)}

				<div className={s.layout} data-split={split || undefined}>
					<section className={`${s.section} ${s.inputColumn}`} aria-label="画像">
						{!isEmpty && (
							<div className={s.sectionHead}>
								<div className={s.sectionHeading}>
									<span className={s.sectionEyebrow}>01 · Images</span>
									<h2 className={s.sectionTitle}>画像</h2>
								</div>
								<span className={s.sectionMeta}>
									{images.length} / {MAX_IMAGES}
								</span>
								{images.length > 0 && (
									<button type="button" className={s.textButton} onClick={clearImages} disabled={isScanning}>
										すべて削除
									</button>
								)}
							</div>
						)}
						<ImageTray
							images={images}
							importing={importing}
							scanningIds={scan?.phase === 'reading' ? scan.imageIds : NO_IDS}
							compact={!isEmpty}
							onPick={openPicker}
							onRemove={removeImage}
						/>
						{isEmpty && (
							<>
								<p className={s.dropMeta}>最大{MAX_IMAGES}枚 · JPG / PNG / WebP</p>
								<ol className={s.steps}>
									<li>
										<span>Step 01</span>画像を追加
									</li>
									<li>
										<span>Step 02</span>AIが曲を読み取る
									</li>
									<li>
										<span>Step 03</span>Spotifyで聴く
									</li>
								</ol>
								{!entryOpen && (
									<button type="button" className={s.linkButton} onClick={() => setEntryOpen(true)}>
										画像がなくても、曲名を入力して追加できます →
									</button>
								)}
							</>
						)}
					</section>

					{showTracks && (
						<section ref={tracksRef} className={`${s.section} ${s.trackSection}`} aria-label="曲リスト">
							{songs.length > 0 ? (
								<>
									<PlaylistBanner songs={songs} onClear={clearSongs} clearDisabled={isScanning} />
									<Tracklist
										songs={songs}
										playingId={preview.playingId}
										progress={preview.progress}
										onTogglePreview={song => song.preview && preview.toggle(song.id, song.preview.url, displayTitle(song))}
										onRemove={removeSong}
									/>
								</>
							) : (
								<>
									<div className={s.sectionHead}>
										<div className={s.sectionHeading}>
											<span className={s.sectionEyebrow}>02 · Playlist</span>
											<h2 className={s.sectionTitle}>曲リスト</h2>
										</div>
									</div>
									<p className={s.placeholder}>
										{isScanning ? '読み取った曲がここに並びます…' : 'スキャンすると、読み取った曲がここに並びます。'}
									</p>
								</>
							)}
							<ManualEntry open={entryOpen} onOpenChange={setEntryOpen} onSubmit={text => void addTyped(text)} />
						</section>
					)}
				</div>

				{showDock && (
					<div className={s.dock}>
						<div className={s.dockInner}>
							{undo && (
								<div className={s.toast} role="status">
									<span>{undo.label}</span>
									<button type="button" className={s.toastAction} onClick={restore}>
										<Undo2 aria-hidden />
										元に戻す
									</button>
								</div>
							)}
							{notice && (
								<div className={s.notice} data-tone={notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'}>
									<TriangleAlert aria-hidden />
									<p>{notice.text}</p>
									<button type="button" className={s.noticeClose} onClick={() => setNotice(null)} aria-label="閉じる">
										<X aria-hidden />
									</button>
								</div>
							)}
							{status && (
								<div className={s.dockStatus} aria-live="polite">
									<span>{status}</span>
									{scan && (
										<div className={s.progress} data-indeterminate={scan.phase === 'reading' || undefined}>
											<div
												className={s.progressBar}
												style={scan.phase === 'matching' ? { width: `${(scan.done / Math.max(1, scan.total)) * 100}%` } : undefined}
											/>
										</div>
									)}
								</div>
							)}
							{primary && (
								<div className={s.dockActions}>
									{secondary && (
										<button type="button" className={s.secondary} onClick={secondary.onClick} disabled={secondary.disabled}>
											{secondary.icon}
											{secondary.label}
										</button>
									)}
									<button type="button" className={s.primary} onClick={primary.onClick} disabled={primary.disabled}>
										{primary.icon}
										{primary.label}
									</button>
								</div>
							)}
						</div>
					</div>
				)}
			</div>

			<input
				ref={fileInputRef}
				type="file"
				accept="image/*"
				multiple
				hidden
				onChange={event => {
					const files = Array.from(event.target.files ?? []);
					event.target.value = '';
					void addFiles(files);
				}}
			/>

			{isDragging && (
				<div className={s.dropOverlay} aria-hidden>
					<div className={s.dropOverlayInner}>
						<span className={s.orb}>
							<span className={s.orbRing} />
							<span className={s.orbRing} />
							<span className={s.orbCore}>
								<ImagePlus />
							</span>
						</span>
						ドロップして追加
					</div>
				</div>
			)}
		</main>
	);
}
