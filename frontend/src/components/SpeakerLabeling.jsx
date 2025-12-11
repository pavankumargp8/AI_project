import React, { useState } from 'react';

function SpeakerLabeling({ speakerSegments, onLabelsChange }) {
  // Extract unique speakers
  const uniqueSpeakers = [...new Set(speakerSegments.map(seg => seg.speaker))].sort();
  
  const [labels, setLabels] = useState(() => {
    const defaultLabels = {};
    uniqueSpeakers.forEach(speaker => {
      defaultLabels[speaker] = `Speaker ${speaker}`;
    });
    return defaultLabels;
  });

  const [isEditing, setIsEditing] = useState(false);
  const [tempLabels, setTempLabels] = useState({ ...labels });

  const handleLabelChange = (speaker, newLabel) => {
    setTempLabels({
      ...tempLabels,
      [speaker]: newLabel || `Speaker ${speaker}`
    });
  };

  const handleSave = () => {
    setLabels({ ...tempLabels });
    onLabelsChange(tempLabels);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setTempLabels({ ...labels });
    setIsEditing(false);
  };

  const suggestedNames = ['John', 'Sarah', 'Mike', 'Emily', 'Alex', 'Jessica', 'David', 'Rachel', 'Chris', 'Lisa'];

  if (uniqueSpeakers.length <= 1) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v2h8v-2zM16 11a2 2 0 100-4 2 2 0 000 4z" />
          </svg>
          Speaker Labels
        </h3>
        {!isEditing && (
          <button
            onClick={() => {
              setTempLabels({ ...labels });
              setIsEditing(true);
            }}
            className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
          >
            Edit Labels
          </button>
        )}
      </div>

      <p className="text-gray-600 text-sm mb-4">
        Assign custom names to speakers for clearer transcript organization
      </p>

      {isEditing ? (
        <div className="space-y-4">
          {uniqueSpeakers.map((speaker, idx) => (
            <div key={speaker} className="flex items-center gap-3">
              <span className="font-semibold text-gray-700 w-24">Speaker {speaker}:</span>
              <input
                type="text"
                value={tempLabels[speaker]}
                onChange={(e) => handleLabelChange(speaker, e.target.value)}
                placeholder={`Enter name for Speaker ${speaker}`}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-2 flex-wrap">
                {suggestedNames.slice(idx * 2, idx * 2 + 2).map(name => (
                  <button
                    key={name}
                    onClick={() => handleLabelChange(speaker, name)}
                    className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded transition"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-gray-200">
            <button
              onClick={handleCancel}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Save Labels
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {uniqueSpeakers.map((speaker) => (
            <div
              key={speaker}
              className="p-3 bg-blue-50 border border-blue-200 rounded-lg"
            >
              <p className="text-xs text-gray-600">Speaker {speaker}</p>
              <p className="font-semibold text-gray-900">{labels[speaker]}</p>
              <p className="text-xs text-gray-500 mt-1">
                {speakerSegments.filter(seg => seg.speaker === speaker).length} segments
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-xs text-gray-700">
          💡 <strong>Tip:</strong> Custom speaker names will appear in your PDF export and action items extraction for better clarity.
        </p>
      </div>
    </div>
  );
}

export default SpeakerLabeling;
