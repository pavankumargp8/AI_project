import React, { useState } from 'react';
import axios from 'axios';
import AudioUpload from './components/AudioUpload';
import TranscriptPreview from './components/TranscriptPreview';
import SummaryOutput from './components/SummaryOutput';
import Loader from './components/Loader';
import ErrorMessage from './components/ErrorMessage';

function App() {
  const [audioFile, setAudioFile] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [summary, setSummary] = useState('');
  const [speakerSegments, setSpeakerSegments] = useState([]);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);

  const API_BASE_URL = 'http://localhost:8000';

  const handleFileSelect = (file) => {
    setAudioFile(file);
    setFileName(file.name);
    setFileSize(file.size);
    setTranscript('');
    setSummary('');
    setSpeakerSegments([]);
    setError('');
  };

  const handleTranscribe = async () => {
    if (!audioFile) {
      setError('Please select an audio file first');
      return;
    }

    setIsTranscribing(true);
    setError('');
    setTranscript('');
    setSummary('');

    const formData = new FormData();
    formData.append('file', audioFile);

    try {
      const response = await axios.post(`${API_BASE_URL}/transcribe`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setTranscript(response.data.transcript);
      setSpeakerSegments(response.data.speaker_segments || []);
      setIsTranscribing(false);
    } catch (err) {
      setError(err.response?.data?.detail || 'Transcription failed. Please try again.');
      setIsTranscribing(false);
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
      setIsSummarizing(false);
    } catch (err) {
      setError(err.response?.data?.detail || 'Summarization failed. Please try again.');
      setIsSummarizing(false);
    }
  };

  const handleReset = () => {
    setAudioFile(null);
    setTranscript('');
    setSummary('');
    setSpeakerSegments([]);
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

          {/* Summary Output */}
          {summary && !isSummarizing && (
            <SummaryOutput summary={summary} />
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
