module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: { message: 'Method not allowed' } });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: { message: 'GROQ_API_KEY belum diatur di Environment Variables Vercel' } });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
        const { model, messages, temperature, jsonMode } = body;

        if (!Array.isArray(messages) || messages.length === 0) {
            clearTimeout(timeoutId);
            return res.status(400).json({ error: { message: 'Payload messages tidak valid' } });
        }

        const groqPayload = {
            model: model || 'qwen/qwen3.8-27b',
            messages,
            temperature: typeof temperature === 'number' ? temperature : 0.5
        };

        if (jsonMode) {
            groqPayload.response_format = { type: 'json_object' };
        }

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(groqPayload),
            signal: controller.signal
        });

        clearTimeout(timeoutId);
        const data = await response.json();
        return res.status(response.status).json(data);
    } catch (error) {
        clearTimeout(timeoutId);
        const isTimeout = error.name === 'AbortError';
        return res.status(isTimeout ? 504 : 500).json({
            error: {
                message: isTimeout
                    ? 'Server Groq melebihi batas waktu respons'
                    : 'Gagal terhubung ke server Groq'
            }
        });
    }
};