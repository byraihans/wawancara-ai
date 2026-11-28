module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Metode tidak diizinkan.' });
    }

    const { model, messages, temperature } = req.body;
    const apiKey = process.env.GROQ_API_KEY; 

    if (!apiKey) {
        return res.status(500).json({ error: 'API Key Vercel belum diatur di Environment Variables.' });
    }

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ model, messages, temperature })
        });

        const data = await response.json();
        
        // Cek jika HTTP response gagal ATAU jika data.choices tidak ada
        if (!response.ok || !data.choices || data.choices.length === 0) {
            const errMsg = data.error?.message || data.error || 'Groq API tidak mengembalikan struktur data yang valid.';
            return res.status(response.ok ? 400 : response.status).json({ error: errMsg });
        }

        return res.status(200).json(data);
    } catch (error) {
        return res.status(500).json({ error: 'Server Vercel gagal menghubungi Groq: ' + error.message });
    }
};