const LLAMA_PARSE_URL = 'https://api.cloud.llamaindex.ai/api/parsing/upload';
const LLAMA_RESULT_URL = 'https://api.cloud.llamaindex.ai/api/parsing/job';

/**
 * Parse a PDF file using LlamaCloud Parse API and return markdown.
 * @param {File} file - The PDF file to parse.
 * @returns {Promise<string>} - Parsed markdown string.
 */
export async function parsePDF(file) {
  const apiKey = import.meta.env.VITE_LLAMA_CLOUD_API_KEY;
  if (!apiKey) throw new Error('VITE_LLAMA_CLOUD_API_KEY is not set in environment.');

  // Step 1: Upload the file
  const formData = new FormData();
  formData.append('file', file);

  const uploadRes = await fetch(LLAMA_PARSE_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`LlamaParse upload error ${uploadRes.status}: ${err}`);
  }

  const { id: jobId } = await uploadRes.json();

  // Step 2: Poll for result
  const maxAttempts = 30;
  const pollInterval = 2000; // 2 seconds

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, pollInterval));

    const statusRes = await fetch(`${LLAMA_RESULT_URL}/${jobId}/result/markdown`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (statusRes.status === 200) {
      const data = await statusRes.json();
      return data.markdown;
    }

    // If 404 or other, job still processing — continue polling
    if (statusRes.status !== 404 && statusRes.status !== 202) {
      const err = await statusRes.text();
      throw new Error(`LlamaParse result error ${statusRes.status}: ${err}`);
    }
  }

  throw new Error('LlamaParse timed out waiting for result.');
}
