const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fetch = require('node-fetch'); // Using node-fetch v2 for CommonJS
require('dotenv').config(); // Load environment variables from .env file

const app = express();
const port = 3000;

// Middleware
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(bodyParser.json()); // Parse JSON bodies

// --- Real AI API Call to Google Gemini ---
// This function now makes a live request to the Google Gemini API.
async function generateCodeFromAI(prompt) {
    console.log(`Received prompt: "${prompt}"`);
    // This line securely reads your key from the .env file
    const apiKey = process.env.GEMINI_API_KEY; 
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not set. Please create a .env file and add your API key.');
    }

    // A system instruction to guide the model to return only raw code.
    const systemInstruction = {
        parts: [{
            text: "You are an expert code generation assistant. Your task is to provide a clean, complete, and runnable code snippet based on the user's prompt. Respond ONLY with the raw code. Do not include any explanations, introductory text, or markdown formatting like ```."
        }]
    };
    
    const payload = {
        contents: [{
            parts: [{
                text: prompt
            }]
        }],
        systemInstruction: systemInstruction,
        generationConfig: {
            // Ensure the model output is just text
            responseMimeType: "text/plain",
        }
    };

    try {
        const apiResponse = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!apiResponse.ok) {
            const errorData = await apiResponse.json();
            console.error('Gemini API Error:', errorData);
            throw new Error(`API request failed with status ${apiResponse.status}: ${errorData.error?.message || 'Unknown error'}`);
        }

        const result = await apiResponse.json();
        const candidate = result.candidates?.[0];

        if (candidate && candidate.content?.parts?.[0]?.text) {
            return candidate.content.parts[0].text;
        } else {
            console.error("Unexpected API response structure:", JSON.stringify(result, null, 2));
            throw new Error('Failed to parse the generated code from the API response.');
        }

    } catch (error) {
        console.error('Error calling Gemini API:', error);
        throw error; // Re-throw the error to be caught by the endpoint handler
    }
}


// API Endpoint to generate code
app.post('/generate-code', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required.' });
    }

    try {
        const generatedCode = await generateCodeFromAI(prompt);
        res.json({ code: generatedCode });
    } catch (error) {
        console.error('Error in /generate-code endpoint:', error.message);
        res.status(500).json({ error: error.message || 'An internal server error occurred while generating code.' });
    }
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
    console.log('Ensure you have a .env file with your GEMINI_API_KEY.');
    console.log('You can now open the index.html file in your browser.');
});

