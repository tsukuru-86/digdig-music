export async function spotifyError(response: Response): Promise<Error> {
	const text = await response.text();
	if (/active premium subscription required/i.test(text)) {
		return new Error('Spotifyアプリ所有者のPremium契約が必要です。契約を再開した場合、反映まで数時間かかることがあります。');
	}
	let message = text;
	try {
		const data = JSON.parse(text);
		message = data.error?.message || data.error_description || data.error || text;
	} catch { /* Spotify may return a plain-text error. */ }
	return new Error(`Spotify (${response.status}): ${message || response.statusText}`);
}
