# 🎙️ AI Meeting Scribe & Summarizer

A complete full-stack application that transforms audio recordings into actionable insights. Upload meeting audio files, get AI-powered transcriptions using OpenAI Whisper, and automatically generate summaries with key discussion points, decisions, and action items using GPT-4.

## ✨ Features

- **📁 Audio Upload**: Drag & drop or browse to upload audio files (.mp3, .wav, .m4a)
- **🎯 AI Transcription**: Convert speech to text using OpenAI Whisper API
- **📝 Smart Summarization**: Generate structured summaries with GPT-4
- **✅ Action Items Extraction**: Automatically identify tasks and assigned people
- **🎨 Modern UI**: Clean, responsive interface built with React and TailwindCSS
- **⚡ Real-time Updates**: Loading states and error handling for smooth UX
- **📋 Copy to Clipboard**: Easy sharing of transcripts and summaries

## 🏗️ Project Structure

```
AIML project/
├── backend/
│   ├── main.py                 # FastAPI application with all endpoints
│   ├── requirements.txt        # Python dependencies
│   ├── .env.example           # Environment variables template
│   └── .gitignore             # Git ignore file
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── AudioUpload.jsx       # File upload component
    │   │   ├── TranscriptPreview.jsx # Display transcription
    │   │   ├── SummaryOutput.jsx     # Display summary & action items
    │   │   ├── Loader.jsx            # Loading spinner
    │   │   └── ErrorMessage.jsx      # Error display
    │   ├── App.jsx                   # Main application component
    │   ├── main.jsx                  # React entry point
    │   └── index.css                 # Global styles with Tailwind
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── .gitignore
```

## 🚀 Setup Instructions

### Prerequisites

- **Python 3.8+** installed
- **Node.js 16+** and npm installed
- **OpenAI API Key** (get one at https://platform.openai.com/api-keys)

### Backend Setup

1. **Navigate to the backend directory:**
   ```powershell
   cd "d:\AIML project\backend"
   ```

2. **Create a virtual environment:**
   ```powershell
   python -m venv venv
   ```

3. **Activate the virtual environment:**
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

4. **Install dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

5. **Configure environment variables:**
   - Copy `.env.example` to `.env`:
     ```powershell
     copy .env.example .env
     ```
   - Open `.env` and add your OpenAI API key:
     ```
     OPENAI_API_KEY=sk-your-actual-api-key-here
     ```

6. **Run the backend server:**
   ```powershell
   python main.py
   ```
   
   The backend will start at `http://localhost:8000`

### Frontend Setup

1. **Open a new PowerShell terminal and navigate to the frontend directory:**
   ```powershell
   cd "d:\AIML project\frontend"
   ```

2. **Install dependencies:**
   ```powershell
   npm install
   ```

3. **Start the development server:**
   ```powershell
   npm run dev
   ```
   
   The frontend will start at `http://localhost:3000`

## 📖 How to Use

1. **Start Both Servers:**
   - Backend: `http://localhost:8000`
   - Frontend: `http://localhost:3000`

2. **Upload Audio:**
   - Open the frontend in your browser
   - Drag & drop an audio file or click to browse
   - Supported formats: MP3, WAV, M4A

3. **Transcribe:**
   - Click the "Transcribe Audio" button
   - Wait for Whisper to process your audio
   - View the full transcript

4. **Generate Summary:**
   - Click "Generate Summary" after transcription completes
   - View organized sections:
     - Meeting summary
     - Key discussion points
     - Decisions made
     - Action items with assignees

5. **Copy & Share:**
   - Use the copy buttons to share transcripts or summaries
   - Reset to upload a new file

## 🔑 API Endpoints

### Backend API (`http://localhost:8000`)

#### `GET /`
Health check endpoint

#### `POST /upload-audio`
Upload audio file for temporary storage
- **Body**: `multipart/form-data` with `file` field
- **Response**: File metadata

#### `POST /transcribe`
Transcribe audio using OpenAI Whisper
- **Body**: `multipart/form-data` with `file` field
- **Response**: `{ "transcript": "...", "filename": "...", "message": "..." }`

#### `POST /summarize`
Generate AI summary from transcript
- **Body**: `{ "transcript": "..." }`
- **Response**: `{ "summary": "...", "message": "..." }`

## 🎨 Tech Stack

### Backend
- **FastAPI**: Modern Python web framework
- **OpenAI Whisper API**: Speech-to-text transcription
- **OpenAI GPT-4**: Text summarization and analysis
- **Python-dotenv**: Environment variable management
- **Uvicorn**: ASGI server

### Frontend
- **React 18**: UI library
- **Vite**: Build tool and dev server
- **TailwindCSS**: Utility-first CSS framework
- **Axios**: HTTP client
- **Modern JavaScript (ES6+)**

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the `backend` directory:

```env
OPENAI_API_KEY=your_openai_api_key_here
```

### API Models Used

- **Transcription**: Google Speech Recognition (`speech_recognition` + `pydub`)
- **Summarization**: `gemini-flash-lite-latest`

You can modify the models in `backend/main.py` if needed.

## 🛡️ Audio Quality & Multi-Speaker Notes

- The backend rejects near-silent or ultra-short audio with a clear error (silence/energy guard).
- Multi-speaker audio is transcribed as a single stream; speaker labels/overlaps are not separated.
- For best results: provide clear speech, minimal background noise, and avoid heavy overlap.

## 🗣️ Optional Speaker Diarization (AssemblyAI)

If you add `ASSEMBLYAI_API_KEY` in `backend/.env`, the backend will:
- Use AssemblyAI for transcription with `speaker_labels: true`.
- Return `speaker_segments` so the UI can show per-speaker text.
- Fall back to Google Speech Recognition if AssemblyAI is unavailable.

Environment variable:

```env
ASSEMBLYAI_API_KEY=your_assemblyai_key_here
```

## 📝 Summarization Prompt

The application uses this structured prompt for GPT-4:

```
You are an AI meeting assistant. Given the following meeting transcript, generate:

1. A clear and concise summary of the entire meeting.
2. A bullet list of the main discussion points.
3. A list of key decisions taken.
4. A list of action items in bullet format with assigned people's names.

Format the output as:

### Summary
...

### Key Discussion Points
- ...

### Decisions
- ...

### Action Items
- Person: Task
```

## 🛠️ Development

### Backend Development

Run with auto-reload:
```powershell
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development

The Vite dev server includes hot module replacement (HMR):
```powershell
npm run dev
```

Build for production:
```powershell
npm run build
```

## ⚠️ Error Handling

The application handles:
- Invalid file types
- Upload failures
- API errors (OpenAI)
- Network issues
- Empty transcripts
- Missing API keys

All errors are displayed in user-friendly messages with actionable feedback.

## 🔒 Security Notes

- **Never commit your `.env` file** - it contains your API key
- Keep your OpenAI API key secure
- The `.env.example` file shows required variables without sensitive data
- Temporary audio files are automatically cleaned up after processing

## 💰 API Costs

Using OpenAI APIs incurs costs:
- **Whisper API**: ~$0.006 per minute of audio
- **GPT-4 API**: ~$0.01 per 1K tokens (input) / ~$0.03 per 1K tokens (output)

Monitor your usage at: https://platform.openai.com/usage

## 🐛 Troubleshooting

### Backend won't start
- Ensure Python 3.8+ is installed
- Check if virtual environment is activated
- Verify all dependencies are installed: `pip list`
- Check if port 8000 is available

### Frontend won't start
- Ensure Node.js 16+ is installed
- Delete `node_modules` and run `npm install` again
- Check if port 3000 is available

### Transcription fails
- Verify your OpenAI API key is correct
- Ensure you have credits in your OpenAI account
- Check audio file format is supported
- Verify file size is under OpenAI's limits (25MB)

### CORS errors
- Ensure backend is running on port 8000
- Frontend proxy is configured in `vite.config.js`

## 📄 License

This project is open source and available for educational purposes.

## 🙏 Acknowledgments

- OpenAI for Whisper and GPT-4 APIs
- FastAPI framework
- React and Vite communities
- TailwindCSS team

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review OpenAI API documentation
3. Check console logs for detailed error messages

---

**Built with ❤️ using OpenAI Whisper & GPT-4**
