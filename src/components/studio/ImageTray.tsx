'use client';

import Image from 'next/image';
import { Check, ImagePlus, Plus, X } from 'lucide-react';
import { MAX_IMAGES, type StudioImage } from '@/lib/scan';
import { focusNeighbourAfterRemoval } from './Tracklist';
import s from './studio.module.css';

interface ImageTrayProps {
	images: StudioImage[];
	importing: number;
	scanningIds: ReadonlySet<string>;
	/** Smaller drop zone once the tracklist already has songs. */
	compact: boolean;
	onPick: () => void;
	onRemove: (id: string) => void;
}

const frameNo = (index: number) => String(index + 1).padStart(2, '0');

export default function ImageTray({ images, importing, scanningIds, compact, onPick, onRemove }: ImageTrayProps) {
	if (images.length === 0 && importing === 0) {
		return (
			<button type="button" className={s.dropzone} data-compact={compact || undefined} onClick={onPick}>
				<span className={s.orb} aria-hidden>
					<span className={s.orbRing} />
					<span className={s.orbRing} />
					<span className={s.orbCore}>
						<ImagePlus />
					</span>
				</span>
				<span className={s.dropTitle}>画像を選ぶ</span>
				<span className={s.dropHint}>
					<span className={s.hintPointer}>ドラッグ＆ドロップ、貼り付けでも追加できます</span>
					<span className={s.hintTouch}>写真ライブラリやカメラから選べます</span>
				</span>
			</button>
		);
	}

	return (
		<ul className={s.sheet}>
			{images.map((img, index) => {
				const scanning = scanningIds.has(img.id);
				return (
					<li key={img.id} className={s.tile} data-scanning={scanning || undefined}>
						<Image src={img.url} alt={`画像 ${index + 1}`} fill unoptimized sizes="160px" className={s.tileImage} />
						<span className={s.tileIndex}>{frameNo(index)}</span>
						{img.scanned && (
							<span className={s.tileDone} title="スキャン済み">
								<Check aria-hidden />
								<span className={s.srOnly}>スキャン済み</span>
							</span>
						)}
						{scanning && <span className={s.scanline} style={{ animationDelay: `${index * 140}ms` }} aria-hidden />}
						<button
							type="button"
							className={s.tileRemove}
							onClick={event => {
								focusNeighbourAfterRemoval(event, s.tileRemove);
								onRemove(img.id);
							}}
							disabled={scanning}
							aria-label={`画像 ${index + 1} を削除`}
						>
							<X aria-hidden />
						</button>
					</li>
				);
			})}
			{Array.from({ length: importing }, (_, index) => (
				<li key={`importing-${index}`} className={`${s.tile} ${s.tileLoading}`}>
					<span className={s.srOnly}>読み込み中</span>
				</li>
			))}
			{images.length + importing < MAX_IMAGES && (
				<li>
					<button type="button" className={s.addTile} onClick={onPick}>
						<Plus aria-hidden />
						<span>追加</span>
					</button>
				</li>
			)}
		</ul>
	);
}
