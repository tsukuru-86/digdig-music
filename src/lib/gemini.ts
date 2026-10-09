export async function identifySongsFromImages(imagesBase64: string[]): Promise<{ title: string; artist: string; explanation: string }[]> {
	// Call our own API route which handles the Gemini API key securely
	const url = '/api/gemini';

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ images: imagesBase64 })
		});

		if (!response.ok) {
			const errorData = await response.json();
			console.error("Gemini API Error Details:", JSON.stringify(errorData, null, 2));

			const errorMessage = typeof errorData.error === 'string' ? errorData.error : errorData.error?.message || errorData.error?.status || 'Unknown API error';
			throw new Error(`Gemini API Error: ${errorMessage}`);
		}

		const data = await response.json();
		console.log("Gemini Full Response:", JSON.stringify(data, null, 2));

		if (!data.candidates || data.candidates.length === 0) {
			console.warn("Gemini returned no candidates:", data);
			return [];
		}

		if (!data.candidates[0].content || !data.candidates[0].content.parts || data.candidates[0].content.parts.length === 0) {
			console.warn("Gemini returned empty content:", data);
			return [];
		}

		const text = data.candidates[0].content.parts[0].text.trim();
		// Clean up potential markdown code blocks
		const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

		try {
			return JSON.parse(jsonString);
		} catch (e) {
			console.error("Failed to parse Gemini JSON:", text);
			return [];
		}
	} catch (error) {
		console.error("Error calling Gemini API:", error);
		throw error;
	}
}
