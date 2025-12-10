import React from 'react';

function TranscriptPreview({ transcript, speakerSegments = [] }) {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcript);
    alert('Transcript copied to clipboard!');
  };

  const hasSpeakers = speakerSegments && speakerSegments.length > 0;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-gray-800">📝 Transcript</h2>
        <button
          onClick={copyToClipboard}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy
        </button>
      </div>
      
      {hasSpeakers ? (
        <div className="bg-gray-50 rounded-lg p-6 max-h-96 overflow-y-auto space-y-3">
          {speakerSegments.map((seg, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-indigo-600 font-semibold whitespace-nowrap">Speaker {seg.speaker}:</span>
              <span className="text-gray-700 leading-relaxed">{seg.text}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-gray-50 rounded-lg p-6 max-h-96 overflow-y-auto">
          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
            {transcript}
          </p>
        </div>
      )}
    </div>
  );
}

export default TranscriptPreview;
