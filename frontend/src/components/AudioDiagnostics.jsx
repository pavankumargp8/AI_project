import React, { useState } from 'react';
import axios from 'axios';

function AudioDiagnostics({ file }) {
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const API_BASE_URL = 'http://localhost:8000';
  const fileSizeMB = file ? file.size / (1024 * 1024) : 0;
  const isLargeFile = fileSizeMB > 30;

  const handleAnalyze = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_BASE_URL}/analyze-audio`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setAnalysis(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Audio analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!file) return null;

  // Skip showing analysis option for large files
  if (isLargeFile) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-gray-700 text-sm">
            <strong>📊 Audio Analysis:</strong> Skipped for large files ({fileSizeMB.toFixed(1)}MB) to save time. 
            Proceed directly to transcription.
          </p>
        </div>
      </div>
    );
  }

  const getQualityColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getQualityBg = (score) => {
    if (score >= 80) return 'bg-green-50 border-green-200';
    if (score >= 60) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <svg className="w-6 h-6 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M2 9a1 1 0 011-1h2.468l.276.553a1 1 0 00.89.5h8.532a1 1 0 00.89-.5l.276-.553H15a1 1 0 011 1v2a2 2 0 01-2 2v1a2 2 0 01-2 2H5a2 2 0 01-2-2v-1a2 2 0 01-2-2V9z" clipRule="evenodd" />
          </svg>
          Audio Diagnostics
        </h3>
        {!analysis && (
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 transition"
          >
            {isAnalyzing ? 'Analyzing...' : 'Analyze Audio'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          ❌ {error}
        </div>
      )}

      {analysis ? (
        <div className="space-y-4">
          {/* Quality Score */}
          <div className={`p-4 border rounded-lg ${getQualityBg(analysis.quality_score)}`}>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-900">Overall Quality Score</span>
              <span className={`text-3xl font-bold ${getQualityColor(analysis.quality_score)}`}>
                {analysis.quality_score}/100
              </span>
            </div>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  analysis.quality_score >= 80
                    ? 'bg-green-600'
                    : analysis.quality_score >= 60
                    ? 'bg-yellow-600'
                    : 'bg-red-600'
                }`}
                style={{ width: `${analysis.quality_score}%` }}
              ></div>
            </div>
            {analysis.quality_score >= 60 ? (
              <p className="text-sm text-gray-700 mt-2">✅ Audio quality is suitable for transcription</p>
            ) : (
              <p className="text-sm text-gray-700 mt-2">⚠️ Audio quality may affect transcription accuracy</p>
            )}
          </div>

          {/* File Specs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Duration</p>
              <p className="font-semibold text-gray-900">{analysis.duration_sec}s</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Sample Rate</p>
              <p className="font-semibold text-gray-900">{(analysis.sample_rate / 1000).toFixed(1)}kHz</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Channels</p>
              <p className="font-semibold text-gray-900">{analysis.channels === 1 ? 'Mono' : 'Stereo'}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-xs text-gray-600">Speech Ratio</p>
              <p className="font-semibold text-gray-900">{(analysis.speech_ratio * 100).toFixed(0)}%</p>
            </div>
          </div>

          {/* Diarization Readiness */}
          <div className={`p-4 border rounded-lg ${analysis.diarization_ready ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">Diarization Ready:</span>
              <span className={`font-bold ${analysis.diarization_ready ? 'text-green-600' : 'text-orange-600'}`}>
                {analysis.diarization_ready ? '✅ Yes' : '⚠️ Marginal'}
              </span>
            </div>
            {!analysis.diarization_ready && (
              <p className="text-sm text-gray-700 mt-2">
                This audio may have difficulty detecting multiple speakers. Try recording with clearer speaker separation.
              </p>
            )}
          </div>

          {/* Warnings */}
          {analysis.warnings.length > 0 && (
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <p className="font-semibold text-gray-900 mb-2">⚠️ Warnings</p>
              <ul className="space-y-1">
                {analysis.warnings.map((warning, idx) => (
                  <li key={idx} className="text-sm text-gray-700">
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendations */}
          {analysis.recommendations.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="font-semibold text-gray-900 mb-2">💡 Recommendations</p>
              <ul className="space-y-1">
                {analysis.recommendations.map((rec, idx) => (
                  <li key={idx} className="text-sm text-gray-700">
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Advanced Metrics */}
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="font-semibold text-gray-900 mb-2">Advanced Metrics</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-600">Spectral Entropy:</p>
                <p className="font-semibold text-gray-900">{analysis.spectral_entropy.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">Higher = more speaker distinctiveness</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setAnalysis(null)}
            className="w-full px-4 py-2 text-sm bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
          >
            Clear Analysis
          </button>
        </div>
      ) : !isAnalyzing ? (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
          <p className="text-gray-700 mb-3">
            Click "Analyze Audio" to check file quality, noise levels, and speaker detectability
          </p>
          <p className="text-xs text-gray-600">
            This scan helps predict transcription accuracy and diarization success
          </p>
        </div>
      ) : (
        <div className="p-8 text-center">
          <div className="inline-block animate-spin">
            <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <p className="mt-3 text-gray-700">Analyzing audio...</p>
        </div>
      )}
    </div>
  );
}

export default AudioDiagnostics;
