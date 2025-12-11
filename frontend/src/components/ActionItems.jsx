import React from 'react';

function ActionItems({ items }) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
          <svg className="w-6 h-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 1 1 0 000-2H2a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2h-2a1 1 0 000 2h2v10H4V5z" clipRule="evenodd" />
          </svg>
          Action Items
        </h2>
        <p className="text-gray-600">Tasks to be completed from this meeting</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="bg-blue-600 text-white">
              <th className="border border-gray-200 px-4 py-3 text-left font-semibold">Task</th>
              <th className="border border-gray-200 px-4 py-3 text-left font-semibold">Assignee</th>
              <th className="border border-gray-200 px-4 py-3 text-left font-semibold">Deadline</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr
                key={index}
                className={index % 2 === 0 ? 'bg-white hover:bg-blue-50' : 'bg-gray-50 hover:bg-blue-50'}
              >
                <td className="border border-gray-200 px-4 py-3 text-gray-900">
                  {item.task || 'No task specified'}
                </td>
                <td className="border border-gray-200 px-4 py-3">
                  <span className="inline-block px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                    {item.assignee || 'Unassigned'}
                  </span>
                </td>
                <td className="border border-gray-200 px-4 py-3">
                  <span className="inline-block px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                    {item.deadline || 'TBD'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-sm text-gray-700">
          <strong>Note:</strong> Action items are automatically extracted from the summary. 
          Review them carefully and manually adjust as needed for your team.
        </p>
      </div>
    </div>
  );
}

export default ActionItems;
