import React from 'react';

function TranscriptPreview({ transcript, speakerSegments = [] }) {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcript);
    alert('Transcript copied to clipboard!');
  };

  const hasSpeakers = speakerSegments && speakerSegments.length > 0;
  
  // Get speaker statistics for debugging
  const getSpeakerStats = () => {
    if (!hasSpeakers) return null;
    
    const speakers = new Map();
    speakerSegments.forEach(seg => {
      const speaker = seg.speaker;
      if (!speakers.has(speaker)) {
        speakers.set(speaker, { count: 0, totalChars: 0 });
      }
      const stats = speakers.get(speaker);
      stats.count += 1;
      stats.totalChars += (seg.text || '').length;
    });
    
    return speakers;
  };
  
  const speakerStats = getSpeakerStats();
  const uniqueSpeakers = speakerStats ? Array.from(speakerStats.keys()).sort() : [];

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
      
      {hasSpeakers && uniqueSpeakers.length > 1 ? (
        <>
          {/* Speaker Statistics */}
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-gray-600">
              <strong>Speaker Detection:</strong> {uniqueSpeakers.length} speaker{uniqueSpeakers.length !== 1 ? 's' : ''} identified
              {uniqueSpeakers.map(spk => {
                const stats = speakerStats.get(spk);
                return ` • Speaker ${spk}: ${stats.count} segment${stats.count !== 1 ? 's' : ''}`;
              })}
            </p>
          </div>

          {/* Speaker Segments */}
          <div className="bg-gray-50 rounded-lg p-6 max-h-96 overflow-y-auto space-y-3">
            {speakerSegments.map((seg, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-indigo-600 font-semibold whitespace-nowrap">Speaker {seg.speaker}:</span>
                <span className="text-gray-700 leading-relaxed">{seg.text}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-xs text-gray-600">
              ℹ️ Speaker identification powered by AssemblyAI diarization. Accuracy depends on audio clarity and speaker distinctiveness.
            </p>
          </div>
        </>
      ) : hasSpeakers ? (
        <>
          {/* Single speaker or no clear speaker identification */}
          <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <p className="text-sm text-gray-600">
              <strong>Note:</strong> Only 1 speaker detected. This may indicate:
              <ul className="mt-2 ml-4 text-xs space-y-1">
                <li>• Monologue or single speaker</li>
                <li>• Similar voice characteristics between speakers</li>
                <li>• Background noise affecting detection</li>
                <li>• Audio too short for reliable speaker identification</li>
              </ul>
            </p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-6 max-h-96 overflow-y-auto space-y-3">
            {speakerSegments.map((seg, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-indigo-600 font-semibold whitespace-nowrap">Speaker {seg.speaker}:</span>
                <span className="text-gray-700 leading-relaxed">{seg.text}</span>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* No speaker segmentation - show full transcript */
        <div className="bg-gray-50 rounded-lg p-6 max-h-96 overflow-y-auto">
          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
            {transcript}
          </p>
          <div className="mt-4 p-3 bg-gray-100 border border-gray-300 rounded-lg">
            <p className="text-xs text-gray-600">
              💡 Tip: Speaker identification requires AssemblyAI API key. Set ASSEMBLYAI_API_KEY in .env for multi-speaker detection.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default TranscriptPreview;
