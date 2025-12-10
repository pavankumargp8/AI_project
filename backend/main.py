from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.generativeai as genai
import speech_recognition as sr
from pydub import AudioSegment
from pydub.silence import detect_nonsilent
import math
import os
from pathlib import Path
import tempfile
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="AI Meeting Scribe API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini for summarization (free tier)
gemini_api_key = os.getenv("GEMINI_API_KEY")
if gemini_api_key:
    genai.configure(api_key=gemini_api_key)

# Create temporary directory for audio files
TEMP_DIR = Path(tempfile.gettempdir()) / "meeting_audio"
TEMP_DIR.mkdir(exist_ok=True)


class TranscriptRequest(BaseModel):
    transcript: str


@app.get("/")
async def root():
    return {"message": "AI Meeting Scribe API is running"}


@app.post("/upload-audio")
async def upload_audio(file: UploadFile = File(...)):
    """
    Upload and save audio file temporarily
    """
    # Validate file type
    allowed_extensions = [".mp3", ".wav", ".m4a", ".mp4", ".mpeg", ".mpga", ".webm"]
    file_ext = Path(file.filename).suffix.lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(allowed_extensions)}"
        )
    
    # Save file temporarily
    try:
        file_path = TEMP_DIR / file.filename
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        return {
            "filename": file.filename,
            "size": len(content),
            "path": str(file_path),
            "message": "File uploaded successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")


@app.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Transcribe audio using Google Speech Recognition (FREE) - supports long audio by chunking
    """
    # Validate file type
    allowed_extensions = [".mp3", ".wav", ".m4a", ".mp4", ".mpeg", ".mpga", ".webm"]
    file_ext = Path(file.filename).suffix.lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(allowed_extensions)}"
        )
    
    # Save file temporarily
    file_path = TEMP_DIR / file.filename
    wav_path = TEMP_DIR / f"{Path(file.filename).stem}.wav"
    
    try:
        # Save uploaded file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)

        # Load audio for analysis and conversion
        audio = AudioSegment.from_file(str(file_path))

        # Convert to WAV if needed (speech_recognition works best with WAV)
        if file_ext != ".wav":
            audio.export(str(wav_path), format="wav")
        else:
            wav_path = file_path

        # Basic silence/energy guard before transcription
        duration_sec = len(audio) / 1000.0
        silence_floor = audio.dBFS if not math.isinf(audio.dBFS) else -60.0
        silence_thresh = max(silence_floor - 16, -55)  # adaptive but bounded
        voiced_ranges = detect_nonsilent(audio, min_silence_len=300, silence_thresh=silence_thresh)
        voiced_ms = sum(end - start for start, end in voiced_ranges)

        if duration_sec < 0.8 or voiced_ms < 600:
            # Clean up temporary files
            if file_path.exists():
                os.remove(file_path)
            if wav_path != file_path and wav_path.exists():
                os.remove(wav_path)
            raise HTTPException(
                status_code=400,
                detail="No speech detected or audio is too short. Please provide a clearer/longer clip."
            )
        
        # Use Google Speech Recognition (FREE) with chunking for long audio
        recognizer = sr.Recognizer()
        full_transcript = []
        
        with sr.AudioFile(str(wav_path)) as source:
            # Get audio duration
            audio_duration = source.DURATION if hasattr(source, 'DURATION') else None
            
            # Process in chunks (30 seconds each for better accuracy)
            chunk_duration = 30  # seconds
            offset = 0
            
            while True:
                try:
                    # Record chunk
                    audio_data = recognizer.record(source, duration=chunk_duration, offset=offset)
                    
                    # Transcribe chunk
                    try:
                        chunk_text = recognizer.recognize_google(audio_data, language='en-US')
                        if chunk_text:
                            full_transcript.append(chunk_text)
                    except sr.UnknownValueError:
                        # Skip silent or unclear chunks
                        pass
                    
                    # Move to next chunk
                    offset += chunk_duration
                    
                    # Break if we've processed enough
                    if audio_duration and offset >= audio_duration:
                        break
                        
                except Exception as chunk_error:
                    # End of audio file
                    break
        
        # If no chunks were transcribed, try as whole file (for short audio)
        if not full_transcript:
            with sr.AudioFile(str(wav_path)) as source:
                recognizer.adjust_for_ambient_noise(source, duration=0.5)
                audio_data = recognizer.record(source)
                try:
                    transcript = recognizer.recognize_google(audio_data, language='en-US')
                    full_transcript.append(transcript)
                except sr.UnknownValueError:
                    raise HTTPException(
                        status_code=400,
                        detail="Could not understand audio. Please ensure the audio is clear and contains speech."
                    )
        
        # Join all chunks
        final_transcript = " ".join(full_transcript)
        
        # Clean up temporary files
        if file_path.exists():
            os.remove(file_path)
        if wav_path != file_path and wav_path.exists():
            os.remove(wav_path)
        
        return {
            "transcript": final_transcript,
            "filename": file.filename,
            "message": "Transcription completed successfully"
        }
    
    except sr.UnknownValueError:
        # Clean up temporary files
        if file_path.exists():
            os.remove(file_path)
        if wav_path != file_path and wav_path.exists():
            os.remove(wav_path)
        raise HTTPException(
            status_code=400, 
            detail="Could not understand audio. Please ensure the audio is clear and contains speech."
        )
    
    except sr.RequestError as e:
        # Clean up temporary files
        if file_path.exists():
            os.remove(file_path)
        if wav_path != file_path and wav_path.exists():
            os.remove(wav_path)
        raise HTTPException(
            status_code=500, 
            detail=f"Speech recognition service error: {str(e)}"
        )
    
    except Exception as e:
        # Clean up temporary files
        if file_path.exists():
            os.remove(file_path)
        if wav_path != file_path and wav_path.exists():
            os.remove(wav_path)
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@app.post("/summarize")
async def summarize_transcript(request: TranscriptRequest):
    """
    Summarize transcript using Google Gemini API (free tier) and extract action items
    """
    if not request.transcript or len(request.transcript.strip()) == 0:
        raise HTTPException(status_code=400, detail="Transcript cannot be empty")
    
    if not gemini_api_key:
        raise HTTPException(status_code=500, detail="Gemini API key not configured")
    
    try:
        # Create the summarization prompt
        system_prompt = """You are an AI meeting assistant. Given the following meeting transcript, generate:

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
- Person: Task"""

        # Call Gemini API (using gemini-flash-lite-latest - lighter and higher free quota)
        model = genai.GenerativeModel('gemini-flash-lite-latest')
        response = model.generate_content(
            f"{system_prompt}\n\nMeeting Transcript:\n\n{request.transcript}"
        )
        
        summary = response.text
        
        return {
            "summary": summary,
            "message": "Summarization completed successfully"
        }
    
    except Exception as e:
        error_message = str(e)
        print(f"Summarization error: {error_message}")  # Log for debugging
        raise HTTPException(status_code=500, detail=f"Summarization failed: {error_message}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
