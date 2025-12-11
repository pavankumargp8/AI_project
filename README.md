# 🎙️ AI Meeting Scribe & Summarizer

A complete full-stack application that transforms audio and video recordings into actionable insights. Upload meeting audio or video files, get AI-powered transcriptions using Google Speech Recognition, and automatically generate professional summaries with key discussion points, decisions, and action items using Google Gemini. Export beautiful PDF meeting reports with organized sections, speaker transcripts, and action item tables.

## ✨ Features

- **📁 Audio & Video Upload**: Drag & drop or browse to upload audio files (.mp3, .wav, .m4a) or video files (.mp4, .mov, .webm, .avi, .mkv, .flv, .wmv)
- **🎬 Video-to-Audio Extraction**: Automatically convert video files to audio using FFmpeg with automatic duration detection
- **🎯 AI Transcription**: Convert speech to text using Google Speech Recognition with silence guard protection
- **📝 Smart Summarization**: Generate structured summaries with Gemini Flash-Lite including:
  - **Summary**: Concise overview of the meeting
  - **Key Discussion Points**: Bulleted main topics discussed
  - **Decisions Made**: Important decisions and outcomes
- **✅ Action Items Extraction**: Automatically identify tasks, assignees, and priorities
- **🗣️ Speaker Diarization**: Optional multi-speaker identification with AssemblyAI and smart speaker merging
- **👤 Speaker Labeling**: Manually assign names to speakers (Speaker 0 → John, etc.)
- **📊 Audio Quality Analysis**: Get spectral entropy and silence detection metrics (skipped for files >30MB)
- **⏱️ Progress Tracking**: Real-time elapsed time and progress indicators for long transcriptions
- **🎨 Modern UI**: Clean, responsive interface built with React and TailwindCSS
- **⚡ Real-time Updates**: Loading states and status messages for smooth UX
- **📋 Copy to Clipboard**: Easy sharing of transcripts and summaries
- **📄 Professional PDF Export**: Generate beautiful meeting reports with:
  - Organized sections with blue subheadings
  - Bulleted discussion points and decisions
  - Action items in structured table format
  - Speaker-by-speaker transcript (optional)
  - Meeting metadata and generation timestamp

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
- **FFmpeg** installed (for video-to-audio conversion) - Download from https://ffmpeg.org/download.html
- **Google Gemini API Key** (get one at https://aistudio.google.com/apikey)
- **Optional: AssemblyAI API Key** (for speaker diarization at https://www.assemblyai.com/)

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
   - Open `.env` and add your API keys:
     ```
     GOOGLE_API_KEY=your-google-gemini-api-key
     ASSEMBLYAI_API_KEY=your-assemblyai-api-key-optional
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

2. **Upload Audio or Video:**
   - Open the frontend in your browser
   - Drag & drop an audio or video file or click to browse
   - **Supported audio formats**: MP3, WAV, M4A
   - **Supported video formats**: MP4, MOV, WebM, AVI, MKV, FLV, WMV, M4V
   - **Note**: Video files are automatically converted to audio before transcription
   - **Duration Detection**: Video duration is displayed during extraction (e.g., "2h 15m 30s")

3. **Transcribe:**
   - Click the "Transcribe" button
   - If you uploaded a video file, FFmpeg will extract the audio (may take a moment based on video duration)
   - Wait for Google Speech Recognition to process your audio
   - View the full transcript with speaker segments (if diarization enabled)
   - Optional: Edit speaker names in the "Speaker Labeling" panel

4. **Generate Summary & Extract Action Items:**
   - Click "Generate Summary" after transcription completes
   - View organized sections:
     - Meeting summary
     - Key discussion points (bulleted)
     - Decisions made (bulleted)
     - Action items with assignees in table format
   - View audio quality metrics (if file <30MB)

5. **Export & Share:**
   - Use the copy buttons to share transcripts or summaries
   - Click "Export to PDF" to download a professional meeting report with:
     - Organized summary sections with bullet points
     - Action items table with priorities
     - Speaker-by-speaker transcript (optional)
   - Reset to upload a new file

## 🔑 API Endpoints

### Backend API (`http://localhost:8000`)

#### `GET /`
Health check endpoint

#### `POST /upload-audio`
Upload audio file for temporary storage
- **Body**: `multipart/form-data` with `file` field
- **Response**: File metadata

#### `POST /extract-audio`
Extract audio from video files using FFmpeg
- **Body**: `multipart/form-data` with `file` field (video file)
- **Response**: 
  ```json
  {
    "filename": "extracted_audio.mp3",
    "audio_path": "path/to/audio.mp3",
    "audio_size": "15.5 MB",
    "duration_formatted": "2h 15m 30s",
    "message": "Audio extracted successfully"
  }
  ```
- **Supported formats**: MP4, MOV, WebM, AVI, MKV, FLV, WMV, M4V, MPG, MPEG
- **Duration Detection**: Automatically detects video duration and returns formatted string (e.g., "2h 15m 30s", "15m 30s", or "45s")
- **Note**: Requires FFmpeg to be installed on the system

#### `GET /download-extracted/{filename}`
Download extracted audio file
- **Response**: MP3 audio file

#### `POST /transcribe`
Transcribe audio using Google Speech Recognition
- **Body**: `multipart/form-data` with `file` field
- **Response**: `{ "transcript": "...", "speaker_segments": [...], "filename": "...", "message": "..." }`

#### `POST /summarize`
Generate AI summary from transcript
- **Body**: `{ "transcript": "..." }`
- **Response**: `{ "summary": "...", "message": "..." }`

#### `POST /extract-action-items`
Extract action items from summary
- **Body**: `{ "summary": "..." }`
- **Response**: `{ "action_items": [...], "message": "..." }`

#### `POST /export/pdf`
Export meeting report to PDF with organized sections
- **Body**: 
  ```json
  {
    "transcript": "...",
    "summary": "...",
    "speaker_segments": [...],
    "action_items": [...],
    "filename": "..."
  }
  ```
- **Response**: PDF file
- **PDF Format Includes**:
  - Title and generation timestamp with blue divider
  - Summary section with organized subsections (Summary, Key Discussion Points, Decisions Made)
  - Bulleted lists with proper indentation (0.3 inches)
  - Action items table with blue header and alternating row colors
  - Speaker-by-speaker transcript (if diarization enabled) with smart speaker labeling
  - Professional metadata footer
- **Note**: Full transcript page removed to focus on actionable content and reduce file size

#### `POST /analyze-audio`
Analyze audio quality metrics
- **Body**: `multipart/form-data` with `file` field
- **Response**: `{ "spectral_entropy": ..., "silence_ratio": ..., "quality_assessment": "..." }`

## 🎨 Tech Stack

### Backend
- **FastAPI**: Modern Python web framework for async API development
- **Google Speech Recognition**: Speech-to-text transcription (free, no API key required)
- **Google Gemini Flash-Lite**: Text summarization and action items extraction
- **FFmpeg**: Video-to-audio conversion (system-level tool for universal video support)
- **FFmpeg-Python**: Python wrapper for FFmpeg probing and audio extraction
- **AssemblyAI**: Optional speaker diarization with smart speaker merging (detects false positives from pauses)
- **Pydub**: Audio processing and silence detection
- **ReportLab**: Professional PDF generation with custom styling
  - Custom ParagraphStyle for bullet points with left indentation
  - TableStyle for action items formatting
  - HRFlowable for section dividers
  - Support for subheadings and organized sections
- **NumPy/SciPy**: Audio quality analysis (spectral entropy calculation)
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

Create a `.env` file in the `backend` directory (copy from `.env.example`):

```env
GOOGLE_API_KEY=your-google-gemini-api-key
ASSEMBLYAI_API_KEY=your-assemblyai-api-key-optional
```

### System Requirements

- **FFmpeg**: Required for video-to-audio conversion
  - **Windows**: Download installer from https://ffmpeg.org/download.html
  - **macOS**: Install via Homebrew: `brew install ffmpeg`
  - **Linux**: Install via package manager: `sudo apt-get install ffmpeg`
  - **Verification**: Run `ffmpeg -version` in terminal to verify installation

### API Models Used

- **Transcription**: Google Speech Recognition (free, no API key needed)
- **Summarization**: Google Gemini Flash-Lite (`gemini-flash-lite-latest`)
- **Optional Diarization**: AssemblyAI (requires API key for speaker identification)
- **Video Extraction**: FFmpeg (system-level tool)

You can modify the models in `backend/main.py` if needed.

## 🛡️ Audio Quality, Multi-Speaker Features & Video Support

### Silence Guard
- The backend automatically detects and rejects near-silent or ultra-short audio (<0.5 seconds).
- Minimum energy threshold prevents transcription of completely silent files.
- Protects against wasting API calls on invalid audio.

### Speaker Diarization with Smart Merging
- **Automatic diarization** (optional): Enable AssemblyAI to identify different speakers
- **Smart speaker merging**: Automatically detects and fixes false positive speaker changes from pauses
  - Merges consecutive same-speaker segments
  - Detects alternation patterns (A-B-A-B) with heuristics
  - Combines monologues if one speaker dominates >65% of text
  - Prevents artificial speaker splitting from natural speech pauses
- **Manual speaker labeling**: Rename "Speaker 0" → person names for clarity
- **Best results**: Provide clear speech, minimal background noise, avoid heavy overlap

### Audio Quality Assessment
- **Spectral Entropy Analysis**: Measures audio complexity and quality (ranges 0-1)
- **Silence Ratio**: Calculates percentage of silence in audio
- **Quality Score**: Overall assessment (Excellent/Good/Fair/Poor)
- **Automatic Skip**: Skips analysis for files >30MB to save processing time
- **Usage**: Helps assess if re-recording with better audio quality would improve results

### Video-to-Audio Extraction
- **Automatic Video Detection**: Recognizes video file extensions (.mp4, .mov, .webm, etc.)
- **Duration Detection**: Extracts video duration and displays to user in readable format (e.g., "2h 15m 30s")
- **FFmpeg Integration**: Uses FFmpeg for universal video codec support
- **Audio Quality**: Preserves original audio quality while converting to MP3
- **Automatic Cleanup**: Temporary extracted files are automatically removed after processing
- **Error Handling**: Clear error messages if FFmpeg is not installed or video is corrupted

## 🗣️ Speaker Diarization (Optional AssemblyAI)

If you add `ASSEMBLYAI_API_KEY` in `backend/.env`, the backend will:
- Use AssemblyAI for transcription with speaker identification.
- Return `speaker_segments` with speaker labels (Speaker 0, Speaker 1, etc.)
- Apply smart speaker merging to fix false diarization from pauses
- Fall back to Google Speech Recognition if AssemblyAI is unavailable or rate-limited.

Environment variable:

```env
ASSEMBLYAI_API_KEY=your_assemblyai_key_here
```

### Speaker Merging Algorithm
The backend automatically merges speaker segments when:
1. **Consecutive same speaker**: Merged immediately during initial processing
2. **Alternation pattern detected (A-B-A)**: Checks if one speaker dominates the combined segments
3. **Monologue detection**: One speaker >65% of combined segments → treats as monologue and merges all
4. **Pause detection**: Prevents false speaker changes caused by long pauses or speech hesitations

This ensures accurate speaker identification even with:
- Natural speech pauses and hesitations
- Background noise momentarily triggering speaker change
- Multiple short interjections that should be combined
- Monologues with speech patterns that naturally vary in pitch/tone

## 📄 PDF Export Format

The PDF export generates a professional meeting report with:

### **Document Structure**
1. **Header Section**
   - Meeting title with timestamp and generation time
   - Blue horizontal divider for visual separation

2. **Summary Section**
   - **Summary**: Concise overview of meeting objectives and outcomes
   - **Key Discussion Points**: Bulleted list of main topics discussed
   - **Decisions Made**: Bulleted list of key decisions and outcomes
   - All sections use proper indentation (0.3 inches left indent) for readability

3. **Action Items Section**
   - Professional table format with columns: #, Task, Assignee, Priority
   - Blue header row with white text
   - Alternating white and light gray row colors for easy scanning
   - Automatically parsed from AI summary

4. **Speaker Transcript Section** (if diarization enabled)
   - Page break for clean separation
   - Speaker-by-speaker breakdown of discussion
   - Smart speaker labeling (labels only shown when speaker changes)
   - Indented quote blocks for visual clarity

5. **Footer**
   - Generation metadata and timestamp
   - Light gray divider line

### **Removed in Latest Update**
- Full transcript page (removed to reduce file size and improve focus on actionable content)
- Verbose paragraph formatting (replaced with organized subsections and bullets)

## 📝 Summarization & Action Items

### Summarization Prompt

The application uses Gemini Flash-Lite with this structured prompt:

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

### Action Items Extraction

Action items are automatically extracted from the summary and:
- Parsed to identify person names and tasks
- Displayed in a structured table format
- Included in PDF exports
- Extracted using Gemini Flash-Lite intelligence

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
- Invalid file types with specific format requirements
- Upload failures with retry guidance
- API errors (Google Gemini/AssemblyAI) with fallback options
- Network issues with timeout protection
- Empty transcripts or silence-only audio with validation
- Missing API keys with helpful setup instructions
- FFmpeg errors for video extraction with system requirement guidance
- Large files (>30MB) with warnings and graceful degradation

All errors are displayed in user-friendly messages with actionable feedback.

## 🔒 Security Notes

- **Never commit your `.env` file** - it contains your API keys
- Keep your Google Gemini API key secure
- Keep your AssemblyAI API key secure (if using diarization)
- The `.env.example` file shows required variables without sensitive data
- Temporary audio files are automatically cleaned up after processing
- Extracted audio files are deleted immediately after transcription completes
- Uploaded files are stored temporarily and cleaned up after successful processing

## 💰 API Costs

This application uses mostly free or low-cost services:

**Free Services:**
- **Google Speech Recognition**: Completely free (built into `speech_recognition` library)

**Optional Paid Services:**
- **Google Gemini Flash-Lite**: Low cost summarization (~$0.075 per 1M input tokens, ~$0.30 per 1M output tokens)
- **AssemblyAI**: Optional speaker diarization (~$0.01 per minute for diarization feature)

Monitor your Google Cloud usage at: https://console.cloud.google.com/billing

## 🐛 Troubleshooting

### FFmpeg not found error
- **Windows**: 
  - Download FFmpeg from https://ffmpeg.org/download.html
  - Extract to a folder (e.g., `C:\ffmpeg`)
  - Add to system PATH: Control Panel → System → Environment Variables
  - Add FFmpeg bin folder path to PATH variable
  - Restart terminal and verify: `ffmpeg -version`
- **macOS**: Install via Homebrew: `brew install ffmpeg`
- **Linux**: Install via package manager: `sudo apt-get install ffmpeg`

### Backend won't start
- Ensure Python 3.8+ is installed: `python --version`
- Check if virtual environment is activated: `.\venv\Scripts\Activate.ps1`
- Verify all dependencies are installed: `pip list`
- Check if port 8000 is available (kill process if needed)
- Verify FFmpeg is installed: `ffmpeg -version`

### Frontend won't start
- Ensure Node.js 16+ is installed: `node --version`
- Delete `node_modules` folder and run `npm install` again
- Check if port 3000 is available (kill process if needed)
- Clear browser cache and hard refresh (Ctrl+Shift+R)

### Transcription fails
- **For audio files**:
  - Verify audio file format is supported (MP3, WAV, M4A)
  - Ensure audio is not completely silent (silence guard will reject it)
  - Check audio quality (spectral entropy < 0.3 indicates poor quality)
  - Try re-recording with clearer speech and less background noise
- **For video files**:
  - Ensure FFmpeg is installed and accessible: `ffmpeg -version`
  - Verify video file format is supported (MP4, MOV, WebM, AVI, MKV, FLV, WMV, M4V)
  - Check system logs for FFmpeg errors during extraction
  - Ensure video file is not corrupted
  - Try converting video to MP4 format if extraction fails
- **API issues**:
  - Verify your Google Gemini API key is correct and valid
  - Ensure you have credits in your Google account
  - Check if Google Cloud service is experiencing outages

### PDF export generates empty or incomplete file
- Ensure transcript and summary are both generated before exporting
- Check if speaker diarization was enabled (optional speaker section requires this)
- Try exporting after full transcription and summarization completes
- Clear browser cache if download appears corrupted

### Video extraction is slow
- Large video files take longer to extract audio
- Duration detection is shown to user (e.g., "2h 15m 30s")
- High-resolution videos extract slower than standard quality
- Network bandwidth may affect extraction speed
- Try converting to standard MP4 before uploading if very large

### Speaker diarization not working
- Ensure `ASSEMBLYAI_API_KEY` is set in `backend/.env` file
- Verify API key is valid at https://www.assemblyai.com/
- Check if AssemblyAI quota or rate limits have been reached
- Application automatically falls back to Google Speech Recognition if AssemblyAI fails
- For best results, ensure clear speaker changes and minimal overlapping speech

### CORS errors
- Ensure backend is running on port 8000
- Verify frontend is accessing `http://localhost:8000` or correct backend URL
- Check browser console for specific CORS error messages
- Clear browser cache and restart both servers

### Temporary files not cleaning up
- Check if extraction process was interrupted
- Look in `backend/temp_uploads` directory for orphaned files
- Manually delete temp files if needed: `Remove-Item backend/temp_uploads/* -Force`
- Restart backend server to clear file handles

## 📄 License

This project is open source and available for educational purposes.

## 🙏 Acknowledgments

- **Google**: Gemini Flash-Lite for summarization and Google Speech Recognition for transcription
- **AssemblyAI**: Optional speaker diarization and multi-speaker identification
- **FFmpeg**: Powerful open-source video-to-audio conversion
- **FastAPI**: Modern, fast Python web framework
- **React & Vite**: Excellent frontend development experience
- **TailwindCSS**: Utility-first CSS styling
- **ReportLab**: Professional PDF generation with custom styling
- **Pydub & SciPy**: Audio processing and analysis
- Open-source community for all dependencies

## 📞 Support

For issues or questions:
1. **Check the troubleshooting section** - covers most common issues
2. **Review the API documentation** above for endpoint details
3. **Check browser and terminal logs** for detailed error messages
4. **Verify FFmpeg installation** if experiencing video extraction errors
5. **Validate API keys** in `.env` file for transcription and diarization

## 🎯 Features Highlights Summary

✅ **Audio/Video Support**: Upload MP3, WAV, M4A audio or MP4, MOV, WebM, AVI, MKV, FLV, WMV, M4V video files

✅ **Smart Transcription**: Google Speech Recognition with silence guard and chunking for long audio

✅ **Speaker Diarization**: Optional AssemblyAI with smart speaker merging to fix false positives from pauses

✅ **AI Summarization**: Structured summaries with Key Discussion Points and Decisions using Gemini Flash-Lite

✅ **Action Items Extraction**: Automatic parsing of tasks with assignees and priorities

✅ **Audio Quality Analysis**: Spectral entropy and silence ratio metrics (for files <30MB)

✅ **Professional PDF Export**: Organized reports with bullet points, tables, and speaker transcripts

✅ **Modern UI**: Clean React interface with Tailwind styling and real-time updates

✅ **Video Duration Detection**: FFmpeg integration displays extraction duration to user

✅ **Speaker Labeling**: Rename speakers for clarity in transcripts and reports

---

**Built with ❤️ using Google Gemini & Speech Recognition**
