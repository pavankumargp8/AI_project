import React, { useRef, useState } from 'react';

function AudioUpload({ onFileSelect, fileName, fileSize }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      validateAndSelectFile(file);
    }
  };

  const validateAndSelectFile = (file) => {
    const audioTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/mp4', 'audio/x-m4a'];
    const videoTypes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/x-matroska', 'video/x-flv', 'video/x-ms-wmv'];
    const allTypes = [...audioTypes, ...videoTypes];
    
    const audioExtensions = ['.mp3', '.wav', '.m4a'];
    const videoExtensions = ['.mp4', '.mov', '.webm', '.avi', '.mkv', '.flv', '.wmv', '.m4v'];
    const allExtensions = [...audioExtensions, ...videoExtensions];
    
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    const fileSizeMB = file.size / (1024 * 1024);
    const isVideo = videoExtensions.includes(fileExtension) || videoTypes.includes(file.type);
    
    if (allTypes.includes(file.type) || allExtensions.includes(fileExtension)) {
      // Warn if file is large
      if (fileSizeMB > 50) {
        const confirmed = window.confirm(
          `⚠️ Large file detected (${fileSizeMB.toFixed(1)}MB)!\n\n` +
          `Processing may take 5-10 minutes or longer.\n\n` +
          `Consider:\n` +
          `• Uploading a shorter segment\n` +
          `• Converting to lower quality (128kbps MP3)\n\n` +
          `Continue anyway?`
        );
        if (!confirmed) return;
      } else if (fileSizeMB > 30) {
        console.warn(`File size: ${fileSizeMB.toFixed(1)}MB - may take several minutes`);
      }
      
      onFileSelect(file);
    } else {
      alert('Please select a valid audio or video file\n\nSupported Audio: MP3, WAV, M4A\nSupported Video: MP4, MOV, WebM, AVI, MKV');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      validateAndSelectFile(file);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">📁 Upload Audio or Video File</h2>
      
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.wav,.m4a,.mp4,.mov,.webm,.avi,.mkv,.flv,.wmv,.m4v"
          onChange={handleFileChange}
          className="hidden"
        />
        
        <div className="space-y-3">
          <svg
            className="mx-auto h-16 w-16 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          
          <div className="text-gray-600">
            <p className="text-lg font-semibold">
              {isDragging ? 'Drop your file here' : 'Drag & drop your audio or video file here'}
            </p>
            <p className="text-sm mt-1">or click to browse</p>
            <p className="text-xs mt-2 text-gray-500">
              <strong>Audio:</strong> MP3, WAV, M4A<br/>
              <strong>Video:</strong> MP4, MOV, WebM, AVI, MKV, FLV, WMV
            </p>
          </div>
        </div>
      </div>

      {fileName && (
        <div className="mt-4 space-y-3">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="font-semibold text-gray-800">{fileName}</p>
                  <p className="text-sm text-gray-600">{formatFileSize(fileSize)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* File size warnings */}
          {fileSize > 50 * 1024 * 1024 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <p className="font-semibold">⚠️ Very Large File</p>
              <p className="mt-1 text-xs">Expected processing time: 10-20+ minutes</p>
              <p className="mt-1 text-xs">💡 Tip: Consider splitting into smaller segments or reducing audio quality</p>
            </div>
          )}
          {fileSize > 30 * 1024 * 1024 && fileSize <= 50 * 1024 * 1024 && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700 text-sm">
              <p className="font-semibold">⏱️ Large File</p>
              <p className="mt-1 text-xs">Expected processing time: 5-10 minutes</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AudioUpload;
