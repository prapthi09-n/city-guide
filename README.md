# 📍 Nexus City Guide - Multilingual AI Chatbot

A premium, high-speed city guide chatbot powered by **Google Gemini AI**. This assistant provides real-time information about tourist spots, famous food, transportation, and emergency services in multiple languages including English, Hindi, Kannada, Tamil, and Telugu.

![Nexus Guide Mockup](https://raw.githubusercontent.com/google/gemini-api-docs/main/assets/gemini_logo.png)

## 🚀 Features

- **Word-by-Word Streaming**: Responses appear instantly as the AI thinks.
- **9+ Languages Supported**: 
  - 🇮🇳 Hindi, Kannada, Tamil, Telugu
  - 🌍 English, Spanish, French, German, Japanese
- **Glassmorphism UI**: Sleek, modern dark-mode design with smooth micro-animations.
- **Smart Categories**: Quick-access buttons for Tourist Places, Food, Transport, and Emergencies.
- **Multi-Model Fallback**: Automatically switches models if one hits a rate limit.

## 🛠️ Tech Stack

- **Frontend**: HTML5, Vanilla CSS3, JavaScript (ES6+)
- **AI Engine**: Google Gemini API (1.5 Flash & 2.0 Flash-Lite)
- **Styling**: Custom Glassmorphism System

## ⚙️ Setup Instructions

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/city-guide.git
cd city-guide
```

### 2. Configure API Key
1. Rename `config.sample.js` to `config.js`.
2. Open `config.js`.
3. Replace the `GEMINI_API_KEY` value with your own key from [Google AI Studio](https://aistudio.google.com/).
   ```javascript
   GEMINI_API_KEY: 'YOUR_ACTUAL_API_KEY'
   ```

### 3. Run the App
Simply open `index.html` in any modern web browser.

## 📁 Project Structure

- `index.html`: Main UI structure and language selector.
- `style.css`: Design tokens, glassmorphism effects, and transitions.
- `app.js`: Core logic, streaming engine, and language enforcement.
- `config.js`: API configuration and model fallback list.

## 📜 License
MIT License - Feel free to use and modify!
