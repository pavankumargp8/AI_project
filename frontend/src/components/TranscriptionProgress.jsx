import React, { useState, useEffect } from 'react';

function TranscriptionProgress({ isProcessing, startTime }) {
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (!isProcessing || !startTime) return;

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const elapsed = Math.floor((now - startTime) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isProcessing, startTime]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (!isProcessing) return null;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-gray-900">Processing Audio...</p>
          <p className="text-lg font-bold text-blue-600">{formatTime(elapsedTime)}</p>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-blue-600 animate-pulse rounded-full"
            style={{ width: `${Math.min((elapsedTime / 300) * 100, 95)}%` }}
          ></div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="p-2 bg-blue-50 rounded-lg text-gray-700">
            <p className="text-xs text-gray-600">Elapsed Time</p>
            <p className="font-semibold">{formatTime(elapsedTime)}</p>
          </div>
          <div className="p-2 bg-orange-50 rounded-lg text-gray-700">
            <p className="text-xs text-gray-600">Est. Total Time</p>
            <p className="font-semibold">5-10 min</p>
          </div>
        </div>

        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-xs text-gray-700">
            ⏳ <strong>Tip:</strong> Large file processing can take several minutes. 
            You can close this page and check back later - processing continues in background.
          </p>
        </div>
      </div>
    </div>
  );
}

export default TranscriptionProgress;
