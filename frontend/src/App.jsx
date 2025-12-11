import React, { useState } from 'react';
import axios from 'axios';
import AudioUpload from './components/AudioUpload';
import TranscriptPreview from './components/TranscriptPreview';
import SummaryOutput from './components/SummaryOutput';
import ActionItems from './components/ActionItems';
import AudioDiagnostics from './components/AudioDiagnostics';
import SpeakerLabeling from './components/SpeakerLabeling';
import TranscriptionProgress from './components/TranscriptionProgress';
import Loader from './components/Loader';
import ErrorMessage from './components/ErrorMessage';

function App() {
  const [audioFile, setAudioFile] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [summary, setSummary] = useState('');
  const [actionItems, setActionItems] = useState([]);
  const [speakerSegments, setSpeakerSegments] = useState([]);
  const [speakerLabels, setSpeakerLabels] = useState({});
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [transcriptionStartTime, setTranscriptionStartTime] = useState(null);

  const API_BASE_URL = 'http://localhost:8000';

  const handleFileSelect = (file) => {
    setAudioFile(file);
    setFileName(file.name);
    setFileSize(file.size);
    setTranscript('');
    setSummary('');
    setSpeakerSegments([]);
    setSpeakerLabels({});
    setError('');
  };

  const isVideoFile = (file) => {
    const videoExtensions = ['.mp4', '.mov', '.webm', '.avi', '.mkv', '.flv', '.wmv', '.m4v'];
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    return videoExtensions.includes(fileExt);
  };

  const handleTranscribe = async () => {
    if (!audioFile) {
      setError('Please select an audio or video file first');
      return;
    }

    setIsTranscribing(true);
    setTranscriptionStartTime(new Date().getTime());
    setError('');
    setStatus('');
    setTranscript('');
    setSummary('');

    try {
      let fileToTranscribe = audioFile;

      // Check if file is a video and extract audio first
      if (isVideoFile(audioFile)) {
        setStatus('⏳ Extracting audio from video... This may take a moment.');
        const videoFormData = new FormData();
        videoFormData.append('file', audioFile);

        try {
          const extractResponse = await axios.post(`${API_BASE_URL}/extract-audio`, videoFormData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          // Get the extracted audio filename and duration from the response
          const extractedAudioFilename = extractResponse.data.filename;
          const extractedAudioPath = extractResponse.data.audio_path;
          const videoDuration = extractResponse.data.duration_formatted;
          
          // Show duration in the status
          setStatus(`✓ Video duration: ${videoDuration}. Transcribing audio...`);
          
          // Fetch the extracted audio file
          const audioBlob = await axios.get(`${API_BASE_URL}/download-extracted/${extractedAudioFilename}`, {
            responseType: 'blob'
          });
          
          // Create a File object from the blob
          fileToTranscribe = new File([audioBlob.data], extractedAudioFilename, { type: 'audio/mpeg' });
          setStatus('');
        } catch (extractErr) {
          setError(extractErr.response?.data?.detail || 'Video extraction failed. Please try again.');
          setIsTranscribing(false);
          setTranscriptionStartTime(null);
          return;
        }
      }

      // Now transcribe the audio file
      const formData = new FormData();
      formData.append('file', fileToTranscribe);

      const response = await axios.post(`${API_BASE_URL}/transcribe`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setTranscript(response.data.transcript);
      setSpeakerSegments(response.data.speaker_segments || []);
      setIsTranscribing(false);
      setTranscriptionStartTime(null);
      setStatus('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Transcription failed. Please try again.');
      setIsTranscribing(false);
      setTranscriptionStartTime(null);
    }
  };

  const handleSummarize = async () => {
    if (!transcript) {
      setError('Please transcribe audio first');
      return;
    }

    setIsSummarizing(true);
    setError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/summarize`, {
        transcript: transcript,
      });

      setSummary(response.data.summary);
      
      // Automatically extract action items after summarization
      await extractActionItems(response.data.summary);
      
      setIsSummarizing(false);
    } catch (err) {
      setError(err.response?.data?.detail || 'Summarization failed. Please try again.');
      setIsSummarizing(false);
    }
  };

  const extractActionItems = async (summaryText) => {
    setIsExtracting(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/extract-action-items`, {
        summary: summaryText,
      });

      setActionItems(response.data.action_items || []);
      setIsExtracting(false);
    } catch (err) {
      console.error('Action items extraction failed:', err);
      setActionItems([]);
      setIsExtracting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!transcript || !summary) {
      setError('Please transcribe and summarize first');
      return;
    }

    setIsExporting(true);
    setError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/export/pdf`, {
        transcript: transcript,
        summary: summary,
        speaker_segments: speakerSegments || [],
        action_items: actionItems || [],
        filename: fileName || 'meeting'
      }, {
        responseType: 'blob'
      });

      // Create a download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `meeting_report_${new Date().toISOString().slice(0, 10)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      setIsExporting(false);
    } catch (err) {
      setError(err.response?.data?.detail || 'PDF export failed. Please try again.');
      setIsExporting(false);
    }
  };

  const handleReset = () => {
    setAudioFile(null);
    setTranscript('');
    setSummary('');
    setActionItems([]);
    setSpeakerSegments([]);
    setSpeakerLabels({});
    setError('');
    setFileName('');
    setFileSize(0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            🎙️ AI Meeting Scribe & Summarizer
          </h1>
          <p className="text-lg text-gray-600">
            Upload audio, get transcripts, summaries, and action items powered by AI
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Audio Upload Section */}
          <AudioUpload
            onFileSelect={handleFileSelect}
            fileName={fileName}
            fileSize={fileSize}
          />

          {/* Audio Diagnostics */}
          {audioFile && <AudioDiagnostics file={audioFile} />}

          {/* Action Buttons */}
          {audioFile && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex flex-wrap gap-4 justify-center">
                <button
                  onClick={handleTranscribe}
                  disabled={isTranscribing || isSummarizing}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-2"
                >
                  {isTranscribing ? (
                    <>
                      <Loader size="small" />
                      Transcribing...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Transcribe Audio
                    </>
                  )}
                </button>

                {transcript && (
                  <button
                    onClick={handleSummarize}
                    disabled={isTranscribing || isSummarizing}
                    className="px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-2"
                  >
                    {isSummarizing ? (
                      <>
                        <Loader size="small" />
                        Summarizing...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                        </svg>
                        Generate Summary
                      </>
                    )}
                  </button>
                )}

                {summary && (
                  <button
                    onClick={handleExportPDF}
                    disabled={isTranscribing || isSummarizing || isExporting}
                    className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-2"
                  >
                    {isExporting ? (
                      <>
                        <Loader size="small" />
                        Exporting...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Download PDF Report
                      </>
                    )}
                  </button>
                )}

                <button
                  onClick={handleReset}
                  disabled={isTranscribing || isSummarizing}
                  className="px-6 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Reset
                </button>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && <ErrorMessage message={error} onClose={() => setError('')} />}

          {/* Status Message */}
          {status && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-300 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
                <p className="text-blue-700 font-medium">{status}</p>
              </div>
            </div>
          )}

          {/* Transcription Progress */}
          <TranscriptionProgress isProcessing={isTranscribing} startTime={transcriptionStartTime} />

          {/* Loading States */}
          {isTranscribing && (
            <div className="bg-white rounded-lg shadow-lg p-8">
              <Loader message="Transcribing your audio file... This may take a few moments." />
            </div>
          )}

          {isSummarizing && (
            <div className="bg-white rounded-lg shadow-lg p-8">
              <Loader message="Generating summary and extracting action items..." />
            </div>
          )}

          {/* Transcript Preview */}
          {transcript && !isTranscribing && (
            <TranscriptPreview transcript={transcript} speakerSegments={speakerSegments} />
          )}

          {/* Speaker Labeling */}
          {speakerSegments.length > 0 && !isTranscribing && (
            <SpeakerLabeling
              speakerSegments={speakerSegments}
              onLabelsChange={setSpeakerLabels}
            />
          )}

          {/* Summary Output */}
          {summary && !isSummarizing && (
            <SummaryOutput summary={summary} />
          )}

          {/* Action Items */}
          {actionItems.length > 0 && !isSummarizing && (
            <ActionItems items={actionItems} />
          )}
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>Powered by Google Speech Recognition (Free) & Gemini AI</p>
        </div>
      </div>
    </div>
  );
}

export default App;
