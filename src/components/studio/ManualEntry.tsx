'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import s from './studio.module.css';

interface ManualEntryProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSubmit: (text: string) => void;
}

export default function ManualEntry({ open, onOpenChange, onSubmit }: ManualEntryProps) {
	const [text, setText] = useState('');
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const panelId = useId();
	const hintId = useId();

	useEffect(() => {
		if (open) textareaRef.current?.focus();
	}, [open]);

	const submit = () => {
		if (!text.trim()) return;
		onSubmit(text);
		setText('');
		textareaRef.current?.focus();
	};

	return (
		<div className={s.entry}>
			<button
				type="button"
				className={s.entryToggle}
				aria-expanded={open}
				aria-controls={panelId}
				onClick={() => onOpenChange(!open)}
			>
				<Plus aria-hidden />
				<span>曲名を入力して追加</span>
				<ChevronDown className={s.entryChevron} aria-hidden />
			</button>
			{open && (
				<form
					id={panelId}
					className={s.entryPanel}
					onSubmit={event => {
						event.preventDefault();
						submit();
					}}
				>
					<textarea
						ref={textareaRef}
						className={s.textarea}
						value={text}
						onChange={event => setText(event.target.value)}
						onKeyDown={event => {
							if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
								event.preventDefault();
								submit();
							}
						}}
						placeholder={'1行に1曲\nBohemian Rhapsody - Queen\n夜に駆ける / YOASOBI'}
						rows={4}
						aria-label="追加する曲"
						aria-describedby={hintId}
					/>
					<div className={s.entryFooter}>
						<p id={hintId} className={s.entryHint}>
							「曲名 - アーティスト」でも、曲名だけでもOK
						</p>
						<button type="submit" className={s.smallButton} disabled={!text.trim()}>
							リストに追加
						</button>
					</div>
				</form>
			)}
		</div>
	);
}
