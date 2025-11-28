export async function identifySongsFromImages(apiKey: string, imagesBase64: string[]): Promise<{ title: string; artist: string; explanation: string }[]> {
	// Using the gemini-2.5-flash model as requested by the user.
	const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

	const parts = [
		{ text: "Analyze these images. Identify all music tracks and artists visible. Return a JSON array of objects, where each object has 'title', 'artist', and 'explanation' properties. The 'explanation' should be written in Japanese by a knowledgeable music critic. It must include: 1) A deep dive into the song's musical characteristics. 2) The cultural context or movement it belongs to (e.g., specific scenes, eras). 3) Its place in music history or influence on other artists. Keep it concise (2-3 sentences) but dense with insight. If the artist is unknown, use 'Unknown'. Return ONLY the JSON array, no markdown formatting." },
		...imagesBase64.map(img => ({
			inline_data: {
				mime_type: "image/jpeg",
				data: img.split(',')[1] || img
			}
		}))
	];

	const requestBody = {
		contents: [{
			parts: parts
		}]
	};

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(requestBody)
		});

		if (!response.ok) {
			const errorData = await response.json();
			console.error("Gemini API Error Details:", JSON.stringify(errorData, null, 2));

			const errorMessage = errorData.error?.message || errorData.error?.status || 'Unknown API error';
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
