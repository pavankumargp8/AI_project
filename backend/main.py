from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
import google.generativeai as genai
import speech_recognition as sr
from pydub import AudioSegment
from pydub.silence import detect_nonsilent
import requests
import math
import os
from pathlib import Path
import tempfile
from dotenv import load_dotenv
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_JUSTIFY
import json
from datetime import datetime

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

ASSEMBLYAI_API_KEY = os.getenv("ASSEMBLYAI_API_KEY")
ASSEMBLYAI_BASE = "https://api.assemblyai.com/v2"

# Create temporary directory for audio files
TEMP_DIR = Path(tempfile.gettempdir()) / "meeting_audio"
TEMP_DIR.mkdir(exist_ok=True)


# Helper function to merge consecutive speaker segments
def merge_speaker_segments(segments):
    """
    Merge consecutive segments from the same speaker and detect false positives.
    This prevents treating pauses between sentences as speaker changes.
    
    Args:
        segments: List of dicts with 'speaker' and 'text'
    
    Returns:
        List of merged segments where consecutive same-speaker segments are combined
    """
    if not segments:
        return segments
    
    # First pass: merge consecutive same-speaker segments
    merged = []
    current_segment = {
        "speaker": segments[0].get("speaker"),
        "text": segments[0].get("text", ""),
    }
    
    for seg in segments[1:]:
        if seg.get("speaker") == current_segment["speaker"]:
            # Same speaker - merge texts with a space
            current_segment["text"] += " " + seg.get("text", "")
        else:
            # Different speaker - save current and start new
            if current_segment["text"].strip():
                merged.append(current_segment)
            current_segment = {
                "speaker": seg.get("speaker"),
                "text": seg.get("text", ""),
            }
    
    # Don't forget the last segment
    if current_segment["text"].strip():
        merged.append(current_segment)
    
    # Second pass: detect and fix false speaker alternation
    print(f"[DEBUG] Merged segments: {len(merged)} from {len(segments)} raw utterances")
    
    if len(merged) > 1:
        avg_text_length = sum(len(s.get("text", "")) for s in merged) / len(merged)
        print(f"[DEBUG] Average segment length: {avg_text_length:.0f} chars")
        
        # Check for alternating pattern (A-B-A or B-A-B) with short segments
        has_alternation = False
        alternation_count = 0
        
        for i in range(len(merged) - 1):
            curr_speaker = merged[i].get("speaker")
            next_speaker = merged[i+1].get("speaker")
            
            # Check if speaker alternates (A-B-A-B pattern)
            if i > 0 and curr_speaker != next_speaker:
                prev_speaker = merged[i-1].get("speaker")
                if curr_speaker == prev_speaker or (i+2 < len(merged) and curr_speaker == merged[i+2].get("speaker")):
                    alternation_count += 1
        
        print(f"[DEBUG] Alternation count: {alternation_count}")
        
        # Strong alternation detected (many speaker changes back and forth)
        if alternation_count > len(merged) * 0.4:
            print("[DEBUG] DETECTED: Strong alternating pattern - likely same speaker with pauses")
            
            # Get speaker statistics
            speaker_stats = {}
            for seg in merged:
                speaker = seg.get("speaker")
                text_len = len(seg.get("text", ""))
                if speaker not in speaker_stats:
                    speaker_stats[speaker] = {"count": 0, "total_text": 0}
                speaker_stats[speaker]["count"] += 1
                speaker_stats[speaker]["total_text"] += text_len
            
            print(f"[DEBUG] Speaker stats: {speaker_stats}")
            
            # If alternating and one speaker dominates
            for speaker, stats in speaker_stats.items():
                if stats["total_text"] > sum(s["total_text"] for s in speaker_stats.values()) * 0.65:
                    print(f"[DEBUG] Speaker {speaker} dominates with {stats['total_text']} chars ({stats['count']} segments)")
                    print("[DEBUG] MERGING: Combining all segments as likely same speaker")
                    combined_text = " ".join(s.get("text", "") for s in merged)
                    merged = [{"speaker": speaker, "text": combined_text}]
                    break
    
    return merged


class TranscriptRequest(BaseModel):
    transcript: str


@app.get("/")
async def root():
    return {"message": "AI Meeting Scribe API is running"}


@app.get("/status")
async def status():
    """
    Get current API status and configuration
    """
    return {
        "status": "running",
        "gemini_configured": bool(gemini_api_key),
        "assemblyai_configured": bool(ASSEMBLYAI_API_KEY),
        "diarization_enabled": bool(ASSEMBLYAI_API_KEY),
        "features": {
            "transcription": True,
            "summarization": bool(gemini_api_key),
            "speaker_diarization": bool(ASSEMBLYAI_API_KEY),
            "pdf_export": True,
            "action_items": bool(gemini_api_key)
        }
    }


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


@app.post("/extract-audio")
async def extract_audio(file: UploadFile = File(...)):
    """
    Extract audio from video files (MP4, MOV, WebM, AVI, MKV, etc.)
    Converts video to MP3 audio format
    Returns video duration and extracted audio details
    """
    try:
        import ffmpeg
        import json
        
        # Validate file type
        file_ext = Path(file.filename).suffix.lower()
        video_extensions = [".mp4", ".mov", ".webm", ".avi", ".mkv", ".flv", ".wmv", ".m4v", ".mpg", ".mpeg"]
        audio_extensions = [".mp3", ".wav", ".m4a"]
        
        if file_ext in audio_extensions:
            # Already audio file - return as-is
            file_path = TEMP_DIR / file.filename
            with open(file_path, "wb") as buffer:
                content = await file.read()
                buffer.write(content)
            return {
                "filename": file.filename,
                "is_audio": True,
                "audio_path": str(file_path),
                "duration": 0,
                "duration_formatted": "N/A",
                "message": "File is already audio format"
            }
        
        if file_ext not in video_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type. Supported: {', '.join(video_extensions + audio_extensions)}"
            )
        
        # Save video file temporarily
        video_path = TEMP_DIR / file.filename
        with open(video_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        print(f"[DEBUG] Extracting audio from video: {file.filename}")
        
        # Get video duration using ffprobe
        duration_seconds = 0
        duration_formatted = "Unknown"
        try:
            probe = ffmpeg.probe(str(video_path))
            duration_seconds = float(probe['format']['duration'])
            
            # Format duration as HH:MM:SS
            hours = int(duration_seconds // 3600)
            minutes = int((duration_seconds % 3600) // 60)
            seconds = int(duration_seconds % 60)
            
            if hours > 0:
                duration_formatted = f"{hours}h {minutes}m {seconds}s"
            elif minutes > 0:
                duration_formatted = f"{minutes}m {seconds}s"
            else:
                duration_formatted = f"{seconds}s"
            
            print(f"[DEBUG] Video duration: {duration_formatted} ({duration_seconds:.1f}s)")
        except Exception as e:
            print(f"[WARNING] Could not get video duration: {str(e)}")
            duration_formatted = "Unknown"
        
        # Extract audio from video
        audio_filename = Path(file.filename).stem + ".mp3"
        audio_path = TEMP_DIR / audio_filename
        
        try:
            # Use ffmpeg directly via subprocess to extract audio
            # This is more reliable than ffmpeg-python wrapper
            import subprocess
            
            cmd = [
                'ffmpeg',
                '-i', str(video_path),
                '-q:a', '0',
                '-map', 'a',
                '-y',  # Overwrite output file
                str(audio_path)
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, check=False)
            
            if result.returncode != 0:
                print(f"[ERROR] FFmpeg error: {result.stderr}")
                raise Exception(f"FFmpeg failed: {result.stderr}")
            
            print(f"[DEBUG] Audio extraction successful: {audio_path}")
            
            # Get extracted audio file size
            audio_size = audio_path.stat().st_size if audio_path.exists() else 0
            
            # Clean up video file
            if video_path.exists():
                os.remove(video_path)
            
            return {
                "filename": audio_filename,
                "original_video": file.filename,
                "audio_path": str(audio_path),
                "audio_size": audio_size,
                "duration": duration_seconds,
                "duration_formatted": duration_formatted,
                "is_audio": False,
                "message": f"Successfully extracted audio from video ({audio_size / (1024*1024):.1f}MB, duration: {duration_formatted})"
            }
        
        except ffmpeg.Error as e:
            print(f"[ERROR] FFmpeg error: {e.stderr.decode()}")
            if video_path.exists():
                os.remove(video_path)
            raise HTTPException(
                status_code=500,
                detail=f"Failed to extract audio from video. Make sure FFmpeg is installed on your system."
            )
        except Exception as e:
            print(f"[ERROR] Audio extraction error: {str(e)}")
            if video_path.exists():
                os.remove(video_path)
            raise HTTPException(status_code=500, detail=f"Audio extraction failed: {str(e)}")
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File processing failed: {str(e)}")


@app.post("/analyze-audio")
async def analyze_audio(file: UploadFile = File(...)):
    """
    Analyze audio file quality for transcription and diarization
    Returns: quality metrics, recommendations, speaker detectability
    """
    import numpy as np
    from scipy import signal
    
    file_ext = Path(file.filename).suffix.lower()
    allowed_extensions = [".mp3", ".wav", ".m4a", ".mp4", ".mpeg", ".mpga", ".webm"]
    
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file type")
    
    try:
        # Save temporarily
        file_path = TEMP_DIR / f"analysis_{file.filename}"
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Load audio
        audio = AudioSegment.from_file(str(file_path))
        wav_path = TEMP_DIR / f"analysis_{Path(file.filename).stem}.wav"
        if file_ext != ".wav":
            audio.export(str(wav_path), format="wav")
        else:
            wav_path = file_path
        
        # Extract audio metrics
        duration_sec = len(audio) / 1000.0
        channels = audio.channels
        frame_rate = audio.frame_rate
        
        # Convert to numpy array for analysis
        samples = np.array(audio.get_array_of_samples())
        if channels == 2:
            samples = samples.reshape((-1, 2))
            samples = samples.mean(axis=1)  # Convert to mono
        
        # Calculate noise/signal metrics
        rms = np.sqrt(np.mean(samples ** 2))
        peak = np.max(np.abs(samples))
        
        # Estimate SNR by detecting silences
        silence_floor = audio.dBFS if not math.isinf(audio.dBFS) else -60.0
        silence_thresh = max(silence_floor - 16, -55)
        voiced_ranges = detect_nonsilent(audio, min_silence_len=300, silence_thresh=silence_thresh)
        voiced_ms = sum(end - start for start, end in voiced_ranges)
        speech_ratio = voiced_ms / (duration_sec * 1000)
        
        # Detect number of potential speakers (frequency analysis)
        # Using spectral entropy as a proxy for speaker distinctiveness
        from scipy.fft import fft
        fft_vals = np.abs(fft(samples[:min(len(samples), 44100)])) ** 2
        spectral_entropy = -np.sum((fft_vals / np.sum(fft_vals)) * np.log(fft_vals / np.sum(fft_vals) + 1e-10))
        
        # Quality scoring
        quality_score = 0
        warnings = []
        recommendations = []
        
        # Duration check
        if duration_sec < 10:
            warnings.append("⚠️ Audio is very short (<10s) - speaker detection reliability will be low")
            recommendations.append("Record at least 15-30 seconds per speaker for reliable diarization")
        elif duration_sec < 30:
            warnings.append("⚠️ Audio is short (<30s) - may affect speaker detection accuracy")
            quality_score -= 10
        else:
            quality_score += 20
        
        # Speech ratio check
        if speech_ratio < 0.3:
            warnings.append("⚠️ Low speech content (>70% silence) - high noise or very quiet recording")
            recommendations.append("Improve microphone placement and reduce background noise")
            quality_score -= 30
        elif speech_ratio < 0.6:
            warnings.append("⚠️ Moderate noise detected - consider recording in quieter environment")
            quality_score -= 15
        else:
            quality_score += 25
        
        # Channel check
        if channels == 1:
            recommendations.append("💡 Using mono audio - for better speaker separation, try stereo with different speaker per channel")
        
        # Spectral analysis for speaker distinctiveness
        if spectral_entropy < 4:
            warnings.append("⚠️ Low spectral complexity - very similar voices or monologue detected")
            recommendations.append("If multiple speakers present, ensure they have distinct voice characteristics")
            quality_score -= 20
        else:
            quality_score += 15
        
        # Peak/RMS ratio for clipping detection
        if peak > 0.95:
            warnings.append("⚠️ Audio may be clipping - reduce volume and re-record if possible")
            quality_score -= 20
        
        quality_score = max(0, min(100, quality_score + 50))  # Normalize to 0-100
        
        # Clean up
        if file_path.exists():
            os.remove(file_path)
        if wav_path != file_path and wav_path.exists():
            os.remove(wav_path)
        
        return {
            "filename": file.filename,
            "quality_score": quality_score,
            "duration_sec": round(duration_sec, 2),
            "channels": channels,
            "sample_rate": frame_rate,
            "speech_ratio": round(speech_ratio, 2),
            "spectral_entropy": round(spectral_entropy, 2),
            "warnings": warnings,
            "recommendations": recommendations,
            "diarization_ready": quality_score >= 60 and duration_sec >= 10,
            "message": f"Audio analysis complete - Quality: {quality_score}/100"
        }
    
    except ImportError:
        # Fallback if scipy not available
        raise HTTPException(status_code=500, detail="Audio analysis library not available - install scipy")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audio analysis failed: {str(e)}")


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
        
        speaker_segments = None

        # If AssemblyAI key is available, use diarization-capable STT
        if ASSEMBLYAI_API_KEY:
            headers = {"authorization": ASSEMBLYAI_API_KEY}
            try:
                # Upload audio
                with open(file_path, "rb") as af:
                    up_resp = requests.post(f"{ASSEMBLYAI_BASE}/upload", headers=headers, data=af)
                up_resp.raise_for_status()
                audio_url = up_resp.json().get("upload_url")
                if not audio_url:
                    raise HTTPException(status_code=500, detail="Upload failed: missing upload_url")

                # Request transcription with diarization
                payload = {
                    "audio_url": audio_url,
                    "speaker_labels": True,
                }
                tr_resp = requests.post(f"{ASSEMBLYAI_BASE}/transcript", headers=headers, json=payload)
                tr_resp.raise_for_status()
                transcript_id = tr_resp.json().get("id")
                if not transcript_id:
                    raise HTTPException(status_code=500, detail="Transcription start failed")

                # Poll for completion
                status = "queued"
                import time
                while status not in {"completed", "error"}:
                    poll = requests.get(f"{ASSEMBLYAI_BASE}/transcript/{transcript_id}", headers=headers)
                    poll.raise_for_status()
                    data = poll.json()
                    status = data.get("status")
                    if status == "completed":
                        final_transcript = data.get("text", "")
                        utterances = data.get("utterances", []) or []
                        
                        # Debug logging with more details
                        print(f"[DEBUG] Diarization completed. Found {len(utterances)} utterances")
                        for idx, u in enumerate(utterances):
                            conf = u.get('confidence', 'N/A')
                            start = u.get('start', 'N/A')
                            end = u.get('end', 'N/A')
                            print(f"  [{idx}] Speaker {u.get('speaker')}: [{start}-{end}] conf={conf} | {u.get('text', '')[:50]}...")
                        
                        # Build initial speaker segments
                        raw_segments = [
                            {
                                "speaker": u.get("speaker"),
                                "text": u.get("text", ""),
                            }
                            for u in utterances
                        ]
                        
                        # POST-PROCESSING: Merge consecutive segments from the same speaker
                        # This prevents treating pauses/silence as speaker changes
                        speaker_segments = merge_speaker_segments(raw_segments)
                        
                        print(f"[DEBUG] After merging: {len(speaker_segments)} segments from {len(raw_segments)} utterances")
                        for idx, seg in enumerate(speaker_segments):
                            print(f"  [{idx}] Speaker {seg.get('speaker')}: {seg.get('text', '')[:50]}...")
                        
                        break
                    if status == "error":
                        raise HTTPException(status_code=500, detail=f"Diarization failed: {data.get('error')}")
                    
                    # Add delay to avoid hammering API
                    time.sleep(1)
                if status != "completed":
                    raise HTTPException(status_code=500, detail="Diarization did not complete")
            except HTTPException:
                raise
            except Exception as e:
                # Fallback to Google STT if diarization path fails
                print(f"[DEBUG] AssemblyAI diarization failed, falling back to Google STT: {str(e)}")
                speaker_segments = None
                final_transcript = None
        else:
            final_transcript = None

        # If diarization path not used or failed, fall back to Google STT with chunking
        if not final_transcript:
            recognizer = sr.Recognizer()
            full_transcript = []

            with sr.AudioFile(str(wav_path)) as source:
                audio_duration = source.DURATION if hasattr(source, 'DURATION') else None
                chunk_duration = 30
                offset = 0
                while True:
                    try:
                        audio_data = recognizer.record(source, duration=chunk_duration, offset=offset)
                        try:
                            chunk_text = recognizer.recognize_google(audio_data, language='en-US')
                            if chunk_text:
                                full_transcript.append(chunk_text)
                        except sr.UnknownValueError:
                            pass
                        offset += chunk_duration
                        if audio_duration and offset >= audio_duration:
                            break
                    except Exception:
                        break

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

            final_transcript = " ".join(full_transcript)
        
        # Clean up temporary files
        if file_path.exists():
            os.remove(file_path)
        if wav_path != file_path and wav_path.exists():
            os.remove(wav_path)
        
        # Validate speaker_segments - only include if we have real speaker data
        if speaker_segments:
            # Check if speakers were actually identified
            unique_speakers = set(seg.get("speaker") for seg in speaker_segments if seg.get("speaker") is not None)
            print(f"[DEBUG] Response has speaker_segments with {len(unique_speakers)} unique speakers: {unique_speakers}")
            if len(unique_speakers) <= 1:
                # Only one or no speaker identified, clear speaker_segments
                print(f"[DEBUG] Only {len(unique_speakers)} speaker(s) identified, clearing speaker_segments for fallback mode")
                speaker_segments = None
        
        return {
            "transcript": final_transcript,
            "speaker_segments": speaker_segments,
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


class ActionItemsRequest(BaseModel):
    summary: str


@app.post("/extract-action-items")
async def extract_action_items(request: ActionItemsRequest):
    """
    Extract action items from summary using Gemini API
    """
    if not request.summary or len(request.summary.strip()) == 0:
        raise HTTPException(status_code=400, detail="Summary cannot be empty")
    
    if not gemini_api_key:
        raise HTTPException(status_code=500, detail="Gemini API key not configured")
    
    try:
        action_items_prompt = """From the following summary, extract all action items in a JSON array format.
Each action item should have:
- task: the action to be completed (string)
- assignee: the person responsible (string, or "Unassigned" if not mentioned)
- deadline: expected completion time (string, or "TBD" if not mentioned)

Return ONLY a valid JSON array, no other text. Example:
[
  {"task": "Prepare report", "assignee": "John", "deadline": "Friday"},
  {"task": "Review proposal", "assignee": "Sarah", "deadline": "Next week"}
]

Summary:
"""
        
        model = genai.GenerativeModel('gemini-flash-lite-latest')
        response = model.generate_content(
            f"{action_items_prompt}\n\n{request.summary}"
        )
        
        # Parse the JSON response
        try:
            action_items = json.loads(response.text)
            # Ensure it's a list
            if not isinstance(action_items, list):
                action_items = []
        except json.JSONDecodeError:
            # If parsing fails, return empty list
            action_items = []
        
        return {
            "action_items": action_items,
            "message": "Action items extracted successfully"
        }
    
    except Exception as e:
        error_message = str(e)
        print(f"Action items extraction error: {error_message}")
        raise HTTPException(status_code=500, detail=f"Action items extraction failed: {error_message}")


class PDFExportRequest(BaseModel):
    transcript: str
    summary: str
    speaker_segments: list = None
    filename: str = "meeting"
    action_items: list = None


@app.post("/export/pdf")
async def export_pdf(request: PDFExportRequest):
    """
    Generate a professional PDF report with transcript, summary, speaker info, and action items
    """
    try:
        from datetime import datetime
        
        # Create a temporary PDF file
        pdf_filename = f"meeting_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
        pdf_path = TEMP_DIR / pdf_filename
        
        # Create PDF document with narrow margins for better use of space
        doc = SimpleDocTemplate(str(pdf_path), pagesize=letter, 
                               leftMargin=0.6*inch, rightMargin=0.6*inch,
                               topMargin=0.75*inch, bottomMargin=0.75*inch)
        story = []
        styles = getSampleStyleSheet()
        
        # Custom styles for professional appearance
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=28,
            textColor=colors.HexColor('#1e3a8a'),
            spaceAfter=6,
            spaceBefore=0,
            alignment=TA_LEFT,
            fontName='Helvetica-Bold'
        )
        
        subtitle_style = ParagraphStyle(
            'Subtitle',
            parent=styles['Normal'],
            fontSize=11,
            textColor=colors.HexColor('#64748b'),
            spaceAfter=12,
            spaceBefore=0
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=13,
            textColor=colors.HexColor('#ffffff'),
            spaceAfter=12,
            spaceBefore=12,
            fontName='Helvetica-Bold',
            backColor=colors.HexColor('#3b82f6'),
            leftIndent=8,
            rightIndent=8,
            topPadding=8,
            bottomPadding=8
        )
        
        subheading_style = ParagraphStyle(
            'SubHeading',
            parent=styles['Heading3'],
            fontSize=11,
            textColor=colors.HexColor('#1e40af'),
            spaceAfter=6,
            spaceBefore=6,
            fontName='Helvetica-Bold'
        )
        
        body_style = ParagraphStyle(
            'CustomBody',
            parent=styles['BodyText'],
            fontSize=10,
            alignment=TA_JUSTIFY,
            spaceAfter=8,
            leading=14
        )
        
        bullet_style = ParagraphStyle(
            'BulletStyle',
            parent=styles['BodyText'],
            fontSize=10,
            leftIndent=0.3*inch,
            spaceAfter=6,
            leading=12
        )
        
        body_small = ParagraphStyle(
            'SmallBody',
            parent=styles['BodyText'],
            fontSize=9,
            alignment=TA_JUSTIFY,
            spaceAfter=6,
            leading=12
        )
        
        # Header with title and metadata
        story.append(Paragraph("📊 Meeting Report", title_style))
        story.append(Paragraph(f"Generated: {datetime.now().strftime('%B %d, %Y at %H:%M')}", subtitle_style))
        
        # Add a horizontal line
        from reportlab.platypus import HRFlowable
        story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#3b82f6'), spaceAfter=12))
        
        # Summary section with better formatting
        if request.summary:
            story.append(Paragraph("📋 Summary & Key Insights", heading_style))
            
            # Parse the summary to extract sections
            summary_parts = request.summary.split('###')
            
            for part in summary_parts:
                part = part.strip()
                if not part:
                    continue
                
                # Detect section headers
                if part.startswith('Summary'):
                    content = part.replace('Summary', '').strip()
                    story.append(Paragraph("<b>Summary</b>", subheading_style))
                    story.append(Paragraph(content, body_style))
                    story.append(Spacer(1, 0.1*inch))
                    
                elif part.startswith('Key Discussion Points'):
                    story.append(Paragraph("<b>Key Discussion Points</b>", subheading_style))
                    points = part.replace('Key Discussion Points', '').strip().split('-')
                    for point in points:
                        point = point.strip()
                        if point:
                            story.append(Paragraph(f"• {point}", bullet_style))
                    story.append(Spacer(1, 0.1*inch))
                    
                elif part.startswith('Decisions'):
                    story.append(Paragraph("<b>Decisions Made</b>", subheading_style))
                    decisions = part.replace('Decisions', '').strip().split('-')
                    for decision in decisions:
                        decision = decision.strip()
                        if decision:
                            story.append(Paragraph(f"• {decision}", bullet_style))
                    story.append(Spacer(1, 0.1*inch))
            
            story.append(Spacer(1, 0.15*inch))
        
        # Action Items section with enhanced table
        if request.action_items and len(request.action_items) > 0:
            story.append(Paragraph("✅ Action Items", heading_style))
            
            # Create action items table with better styling
            action_data = [["#", "Task", "Assignee", "Priority"]]
            
            for idx, item in enumerate(request.action_items, 1):
                task = item.get("task", "")
                assignee = item.get("assignee", "Unassigned")
                priority = item.get("priority", "Medium")
                
                # Truncate long tasks
                if len(task) > 45:
                    task = task[:42] + "..."
                
                action_data.append([
                    str(idx),
                    task,
                    assignee,
                    priority
                ])
            
            action_table = Table(action_data, colWidths=[0.4*inch, 3.2*inch, 1.2*inch, 0.8*inch])
            action_table.setStyle(TableStyle([
                # Header row styling
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                ('TOPPADDING', (0, 0), (-1, 0), 10),
                
                # Data rows styling
                ('ALIGN', (0, 1), (-1, -1), 'LEFT'),
                ('VALIGN', (0, 1), (-1, -1), 'TOP'),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 9),
                ('TOPPADDING', (0, 1), (-1, -1), 8),
                ('BOTTOMPADDING', (0, 1), (-1, -1), 8),
                
                # Alternating row colors
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f0f9ff')]),
                
                # Grid lines
                ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
                ('LINEABOVE', (0, 0), (-1, 0), 2, colors.HexColor('#3b82f6')),
                ('LINEBELOW', (0, -1), (-1, -1), 2, colors.HexColor('#3b82f6')),
                
                # Column alignment
                ('ALIGN', (0, 0), (0, -1), 'CENTER'),
            ]))
            story.append(action_table)
            story.append(Spacer(1, 0.2*inch))
        
        # Speaker segments section
        if request.speaker_segments and len(request.speaker_segments) > 0:
            story.append(PageBreak())
            story.append(Paragraph("🗣️ Transcript by Speaker", heading_style))
            story.append(Spacer(1, 0.1*inch))
            
            current_speaker = None
            
            # Format speaker segments nicely
            for segment in request.speaker_segments:
                speaker = segment.get("speaker", "Unknown")
                text = segment.get("text", "")
                
                # Add speaker label only if it changes
                if speaker != current_speaker:
                    current_speaker = speaker
                    speaker_label = Paragraph(
                        f"<b style='color:#3b82f6'>Speaker {speaker}:</b>",
                        ParagraphStyle('SpeakerLabel', parent=body_small, fontSize=10, textColor=colors.HexColor('#3b82f6'), spaceBefore=8)
                    )
                    story.append(speaker_label)
                
                # Add speaker text with left indent
                text_para = Paragraph(text, ParagraphStyle(
                    'SpeakerText',
                    parent=body_small,
                    leftIndent=0.3*inch,
                    spaceAfter=10,
                    fontSize=9
                ))
                story.append(text_para)
            
            story.append(Spacer(1, 0.15*inch))
        
        # Footer with metadata
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceAfter=8))
        
        footer_text = Paragraph(
            f"<i>Report generated by AI Meeting Scribe on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</i>",
            ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.HexColor('#94a3b8'), alignment=TA_LEFT)
        )
        story.append(footer_text)
        
        # Build PDF
        doc.build(story)
        
        return FileResponse(
            path=str(pdf_path),
            filename=pdf_filename,
            media_type='application/pdf'
        )
    
    except Exception as e:
        error_message = str(e)
        print(f"PDF export error: {error_message}")
        raise HTTPException(status_code=500, detail=f"PDF export failed: {error_message}")


@app.get("/download-extracted/{filename}")
async def download_extracted_audio(filename: str):
    """
    Download extracted audio file from temporary directory
    """
    try:
        file_path = TEMP_DIR / filename
        
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
        
        # Check if file is within temp directory to prevent path traversal
        if not str(file_path).startswith(str(TEMP_DIR)):
            raise HTTPException(status_code=400, detail="Invalid file path")
        
        return FileResponse(
            path=file_path,
            filename=filename,
            media_type='audio/mpeg'
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
