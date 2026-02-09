document.addEventListener('DOMContentLoaded', () => {
    const messagesContainer = document.getElementById('messages-container');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const categoryBtns = document.querySelectorAll('.category-btn');
    const languageSelector = document.getElementById('language-selector');
    const categoryTitle = document.getElementById('current-category-title');

    let currentCategory = 'general';
    let currentLanguage = 'en';

    // Welcome messages in different languages
    const welcomeMessages = {
        en: "City Guide",
        hi: "सिटी गाइड (City Guide)",
        es: "Guía de la ciudad",
        fr: "Guide de la ville",
        de: "Stadtführer",
        ja: "シティガイド (City Guide)",
        kn: "ನಗರ ಮಾರ್ಗದರ್ಶಿ (City Guide)",
        ta: "நகர வழிகாட்டி (City Guide)",
        te: "నగర మార్గదర్శి (City Guide)"
    };

    const languageNames = {
        en: "English",
        hi: "Hindi",
        es: "Spanish",
        fr: "French",
        de: "German",
        ja: "Japanese",
        kn: "Kannada",
        ta: "Tamil",
        te: "Telugu"
    };

    // Category prompts to guide the AI
    const categoryContexts = {
        general: "You are a helpful city guide assistant.",
        tourist: "Focus on recommending the best tourist spots, historical landmarks, and hidden gems.",
        food: "Focus on local delicacies, famous street food, and highly-rated restaurants.",
        transport: "Provide details on buses, trains, taxis, and best ways to navigate the city.",
        emergency: "Provide essential emergency numbers like police, ambulance, and fire services."
    };

    // Initialize interface
    function init() {
        addMessage(welcomeMessages[currentLanguage], 'bot');
    }

    // Handle Category Selection
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.dataset.category;
            categoryTitle.textContent = btn.innerText.split(' ').slice(1).join(' '); // Remove icon
            addMessage(`Switched to **${categoryTitle.textContent}** mode.`, 'bot');
        });
    });

    // Handle Language Selection
    languageSelector.addEventListener('change', (e) => {
        currentLanguage = e.target.value;
        messagesContainer.innerHTML = '';
        addMessage(welcomeMessages[currentLanguage], 'bot');
    });

    // Send Message Logic
    async function handleSendMessage() {
        const text = userInput.value.trim();
        if (!text) return;

        addMessage(text, 'user');
        userInput.value = '';
        userInput.disabled = true;
        sendBtn.disabled = true;

        // Show typing indicator or placeholder
        const placeholderId = addMessage('Thinking...', 'bot', true);
        console.log(`Sending message in ${currentLanguage}:`, text);

        try {
            const response = await callGeminiAPI(text, placeholderId);
            updateMessage(placeholderId, response);
        } catch (error) {
            let userFriendlyMsg = `Error: ${error.message}`;
            if (error.message.includes('429')) {
                userFriendlyMsg = "The AI is a bit busy right now (Rate Limit reached). Please wait a few seconds and try again! ⏳";
            }
            updateMessage(placeholderId, userFriendlyMsg);
            console.error(error);
        } finally {
            userInput.disabled = false;
            sendBtn.disabled = false;
            userInput.focus();
        }
    }

    sendBtn.addEventListener('click', handleSendMessage);
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSendMessage();
    });

    // Gemini API Call with Auto-Retry, Multi-Model Fallback & Streaming
    async function callGeminiAPI(prompt, placeholderId, retryCount = 0, modelIndex = -1) {
        if (CONFIG.GEMINI_API_KEY === 'YOUR_API_KEY_HERE') {
            return "Please provide a valid Gemini API key in `config.js`.";
        }

        const models = [CONFIG.GEMINI_MODEL, ...CONFIG.MODEL_FALLBACKS];
        const currentModel = modelIndex === -1 ? models[0] : models[modelIndex];

        const langName = languageNames[currentLanguage] || "English";

        try {
            const body = {
                contents: [{
                    parts: [{
                        text: `Respond ONLY in ${langName} script.
Instruction: You are a helpful guide. Translate your entire knowledge and response into ${langName}. Even if asked in English, you MUST answer 100% in ${langName}.
Context: ${categoryContexts[currentCategory]}
User Question: "${prompt}"
Helpful Answer in ${langName}:`
                    }]
                }]
            };
            console.log(`[AI Request] Lang: ${langName}, Model: ${currentModel}`);

            const response = await fetch(`${CONFIG.API_URL}${currentModel}:streamGenerateContent?key=${CONFIG.GEMINI_API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const status = response.status;
                if ((status === 429 || status === 404 || status === 403) && (modelIndex + 1 < models.length || retryCount < 3)) {
                    if (modelIndex + 1 < models.length) {
                        updateMessage(placeholderId, `Switching AI... (${modelIndex + 2}/${models.length})`);
                        return callGeminiAPI(prompt, placeholderId, 0, modelIndex + 1);
                    } else {
                        const delay = Math.pow(2, retryCount) * 2000;
                        updateMessage(placeholderId, `Busy... Retrying in ${Math.round(delay / 1000)}s...`);
                        await new Promise(res => setTimeout(res, delay));
                        return callGeminiAPI(prompt, placeholderId, retryCount + 1, -1);
                    }
                }
                throw new Error(`API error: ${status}`);
            }

            // Stream Handling
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullText = "";
            let buffer = "";
            let isFirstChunk = true;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });

                let startPos = buffer.indexOf('{');
                while (startPos !== -1) {
                    let braceCount = 0;
                    let endPos = -1;
                    for (let i = startPos; i < buffer.length; i++) {
                        if (buffer[i] === '{') braceCount++;
                        else if (buffer[i] === '}') braceCount--;
                        if (braceCount === 0) { endPos = i; break; }
                    }

                    if (endPos !== -1) {
                        const jsonStr = buffer.substring(startPos, endPos + 1);
                        try {
                            const data = JSON.parse(jsonStr);
                            const textPart = data.candidates[0].content.parts[0].text;
                            if (textPart) {
                                if (isFirstChunk) { fullText = ""; isFirstChunk = false; }
                                fullText += textPart;
                                updateMessage(placeholderId, fullText);
                            }
                        } catch (e) { }
                        buffer = buffer.substring(endPos + 1);
                        startPos = buffer.indexOf('{');
                    } else { break; }
                }
            }
            return fullText;
        } catch (e) {
            throw e;
        }
    }

    // UI Helper: Add Message
    function addMessage(text, sender, isPlaceholder = false) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;
        msgDiv.innerHTML = formatText(text);

        const id = 'msg-' + Date.now();
        msgDiv.id = id;

        messagesContainer.appendChild(msgDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        return id;
    }

    // UI Helper: Update Message (for async response)
    function updateMessage(id, text) {
        const msgDiv = document.getElementById(id);
        if (msgDiv) {
            msgDiv.innerHTML = formatText(text);
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }

    // Basic Markdown-like formatting
    function formatText(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
    }

    init();
});
