import React from 'react';

function SummaryOutput({ summary }) {
  const parseSummary = (text) => {
    const sections = {
      summary: '',
      keyPoints: [],
      decisions: [],
      actionItems: []
    };

    const summaryMatch = text.match(/### Summary\s*([\s\S]*?)(?=###|$)/i);
    const keyPointsMatch = text.match(/### Key Discussion Points\s*([\s\S]*?)(?=###|$)/i);
    const decisionsMatch = text.match(/### Decisions\s*([\s\S]*?)(?=###|$)/i);
    const actionItemsMatch = text.match(/### Action Items\s*([\s\S]*?)(?=###|$)/i);

    if (summaryMatch) {
      sections.summary = summaryMatch[1].trim();
    }

    if (keyPointsMatch) {
      sections.keyPoints = keyPointsMatch[1]
        .split('\n')
        .filter(line => line.trim().startsWith('-'))
        .map(line => line.replace(/^-\s*/, '').trim());
    }

    if (decisionsMatch) {
      sections.decisions = decisionsMatch[1]
        .split('\n')
        .filter(line => line.trim().startsWith('-'))
        .map(line => line.replace(/^-\s*/, '').trim());
    }

    if (actionItemsMatch) {
      sections.actionItems = actionItemsMatch[1]
        .split('\n')
        .filter(line => line.trim().startsWith('-'))
        .map(line => line.replace(/^-\s*/, '').trim());
    }

    return sections;
  };

  const sections = parseSummary(summary);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    alert('Summary copied to clipboard!');
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-4 rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900">
        Note: Speaker labels/overlaps are not separated; multi-speaker audio is transcribed as a single stream.
      </div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">✨ AI-Generated Summary</h2>
        <button
          onClick={copyToClipboard}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors duration-200 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy All
        </button>
      </div>

      <div className="space-y-6">
        {/* Summary Section */}
        {sections.summary && (
          <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
            <h3 className="text-xl font-semibold text-blue-900 mb-3 flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Summary
            </h3>
            <p className="text-gray-700 leading-relaxed">{sections.summary}</p>
          </div>
        )}

        {/* Key Discussion Points */}
        {sections.keyPoints.length > 0 && (
          <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
            <h3 className="text-xl font-semibold text-purple-900 mb-3 flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Key Discussion Points
            </h3>
            <ul className="space-y-2">
              {sections.keyPoints.map((point, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold mt-1">•</span>
                  <span className="text-gray-700">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Decisions */}
        {sections.decisions.length > 0 && (
          <div className="bg-green-50 rounded-lg p-6 border border-green-200">
            <h3 className="text-xl font-semibold text-green-900 mb-3 flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Decisions
            </h3>
            <ul className="space-y-2">
              {sections.decisions.map((decision, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-green-600 font-bold mt-1">✓</span>
                  <span className="text-gray-700">{decision}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Items */}
        {sections.actionItems.length > 0 && (
          <div className="bg-orange-50 rounded-lg p-6 border border-orange-200">
            <h3 className="text-xl font-semibold text-orange-900 mb-3 flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Action Items
            </h3>
            <ul className="space-y-2">
              {sections.actionItems.map((item, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-orange-600 font-bold mt-1">→</span>
                  <span className="text-gray-700">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Fallback if no sections parsed */}
        {!sections.summary && sections.keyPoints.length === 0 && sections.decisions.length === 0 && sections.actionItems.length === 0 && (
          <div className="bg-gray-50 rounded-lg p-6">
            <pre className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {summary}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

export default SummaryOutput;
