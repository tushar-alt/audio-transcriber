# 🎙️ YTextension - Video Transcription

[![GitHub](https://img.shields.io/badge/GitHub-tushar--alt-blue?logo=github)](https://github.com/tushar-alt)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-Extension-orange?logo=google-chrome)](https://chrome.google.com)

> **Real-time video transcription for Chrome** - Capture audio from any tab and get instant transcripts.

## ✨ Features

- 🎯 **Direct Tab Audio Capture** - Record audio from any Chrome tab (YouTube, Netflix, Zoom, etc.)
- 🧠 **AI-Powered** - Uses Vosk offline speech recognition (100% local, no cloud)
- 🔒 **100% Private** - All processing happens on your computer
- ⚡ **Real-time** - Transcription appears as you watch
- 📝 **Export Options** - Copy or save transcripts as text files
- 🌐 **Offline Capable** - Works without internet after initial setup

## 🚀 Quick Start

### Prerequisites

- Windows 10/11
- Chrome or Edge browser
- ~150MB free space

### Installation

1. **Download the extension**
   ```bash
   git clone https://github.com/tushar-alt/audio-transcriber.git
   cd audio-transcriber
   ```

2. **Start the transcription server**
   ```bash
   # Double-click or run in terminal
   START.bat
   ```
   - This downloads Python, ffmpeg, and the AI model (one-time, ~2 minutes)
   - Keep the window open while using the extension

3. **Load the extension in Chrome**
   - Open `chrome://extensions/`
   - Enable **Developer mode** (toggle in top-right)
   - Click **Load unpacked**
   - Select the downloaded `audio-transcriber` folder

4. **Start transcribing!**
   - Click the YTextension icon (🎙️) in Chrome toolbar
   - Click "Open Transcription Tab"
   - Click "Start Recording"
   - Select the tab you want to transcribe
   - Check ✅ "Share tab audio"
   - Watch the transcription appear in real-time!

## 📸 Screenshots

*(Add screenshots here showing the transcription in action)*

## 🎯 How It Works

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  YouTube    │────▶│  Extension   │────▶│   Server    │
│   Tab       │     │  (captures   │     │  (Vosk AI)  │
│             │     │   audio)     │     │             │
└─────────────┘     └──────────────┘     └─────────────┘
                           │                      │
                           ▼                      ▼
                    ┌──────────────┐     ┌─────────────┐
                    │  WebSocket   │◀────│ Transcript  │
                    │  (real-time) │     │   Text      │
                    └──────────────┘     └─────────────┘
```

1. **Extension** uses Chrome's `getDisplayMedia` to capture audio from any tab
2. **WebSocket** streams audio chunks to local server in real-time
3. **Vosk AI** (offline) transcribes speech to text
4. **Results** appear instantly in the transcription tab

## 📁 Project Structure

```
audio-transcriber/
├── 📄 manifest.json        # Chrome extension configuration
├── 🖥️ popup.html           # Extension popup UI
├── ⚙️ popup.js             # Opens transcription tab
├── 🎨 transcribe.html      # Main transcription interface
├── 🔧 transcribe.js       # Audio capture & WebSocket client
├── 🐍 vosk-server.py      # Python transcription server
├── 🚀 START.bat           # One-click server setup
├── 📖 README.md           # This file
└── 🖼️ icons/              # Extension icons
```

## 🔧 Technical Details

### Architecture

| Component | Technology | Purpose |
|-----------|------------|---------|
| Extension | Chrome Extension API | UI & tab capture |
| Audio Capture | Web Audio API + getDisplayMedia | Capture tab audio |
| Communication | WebSocket | Real-time streaming |
| Server | Python + FastAPI/websockets | Audio processing |
| AI Model | Vosk (offline) | Speech recognition |
| Audio Conversion | ffmpeg | Format conversion |

### Audio Flow

```
Browser (16kHz PCM) ──▶ WebSocket ──▶ Server ──▶ WAV ──▶ Vosk ──▶ Text
```

### Why WebSocket?

- **No word cutting**: Continuous streaming vs chunked HTTP
- **Low latency**: Real-time transcription as audio plays
- **Efficient**: Binary audio data sent directly
- **Reliable**: Server handles all audio accumulation

## 🛠️ Development

### Local Development

1. Clone the repo
2. Start server: `python vosk-server.py` (requires Python 3.8+)
3. Load extension in Chrome
4. Make changes and reload in `chrome://extensions/`

### Server Dependencies

```bash
pip install vosk fastapi uvicorn python-multipart websockets
```

### Building

The extension is ready to use as-is. No build step required!

## 📝 Usage Tips

- **Best accuracy**: Speak clearly, moderate volume
- **Multiple languages**: Currently English only (extendable)
- **Export**: Click "Copy All" or "Save as File" to export transcripts
- **Clear**: Click "Clear" to start fresh
- **Network**: Server runs locally on `ws://localhost:2700`

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Server offline" | Run `START.bat` and keep it open |
| No transcription | Check "Share tab audio" in screen picker |
| Extension won't load | Enable Developer mode in `chrome://extensions/` |
| Missing model | Delete `models/` folder and restart `START.bat` |
| Words cut off | This is now fixed with WebSocket streaming! |

## 🔮 Future Features

- [ ] Multi-language support
- [ ] Export as SRT/VTT subtitles
- [ ] Timestamped transcripts
- [ ] Speaker diarization
- [ ] Save transcription history
- [ ] Dark/light theme toggle
- [ ] Auto-detect audio source

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

## 🙏 Acknowledgments

- [Vosk](https://github.com/alphacep/vosk-api) - Offline speech recognition
- [Chrome Extension API](https://developer.chrome.com/docs/extensions/) - Tab capture
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) - Audio processing

## 👨‍💻 Author

**Tushar** - [@tushar-alt](https://github.com/tushar-alt)

---

<p align="center">
  Made with ❤️ for the community
</p>
