import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Calendar, ChevronDown, ChevronUp } from 'lucide-react';

const History = () => {
  const [logs, setLogs] = useState([]);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    api.get('/log/history').then(res => setLogs(res.data.history)).catch(() => {});
  }, []);

  const toggleExpand = (id) => setExpanded(expanded === id ? null : id);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">My History</h2>
          <p className="text-gray-500">Track your progress and consistency</p>
        </div>
        <Calendar className="text-[#0a192f] opacity-20" size={48} />
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-12 text-gray-400">No logs found. Start logging today!</div>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => {
            const isRed = log.status === 'red';
            const isAmber = log.status === 'amber';
            const isGreen = log.status === 'green';

            return (
              <div key={log.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all">
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                  onClick={() => toggleExpand(log.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-4 h-4 rounded-full ${isGreen ? 'bg-[#27ae60]' : isAmber ? 'bg-[#f59e0b]' : 'bg-[#e74c3c]'}`}></div>
                    <span className="font-bold text-gray-700">{log.date}</span>
                  </div>
                  <div className="flex gap-6 items-center">
                    <div className="hidden md:flex gap-6 text-sm text-gray-500">
                       <span><b className="text-gray-800">{log.steps}</b> steps</span>
                       <span><b className="text-gray-800">{log.sleep_hours}</b> hrs sleep</span>
                    </div>
                    {expanded === log.id ? <ChevronUp size={20} className="text-gray-400"/> : <ChevronDown size={20} className="text-gray-400"/>}
                  </div>
                </div>

                {expanded === log.id && (
                  <div className="p-6 bg-gray-50 border-t border-gray-100 grid grid-cols-2 md:grid-cols-4 gap-4 animate-in slide-in-from-top-2">
                     <div>
                       <p className="text-xs font-bold text-gray-400 uppercase mb-1">Steps</p>
                       <p className="font-black text-gray-800">{log.steps}</p>
                     </div>
                     <div>
                       <p className="text-xs font-bold text-gray-400 uppercase mb-1">Sleep</p>
                       <p className="font-black text-gray-800">{log.sleep_hours} hrs</p>
                     </div>
                     <div>
                       <p className="text-xs font-bold text-gray-400 uppercase mb-1">Calories</p>
                       <p className="font-black text-gray-800">{log.calories_burned} kcal</p>
                     </div>
                     <div>
                       <p className="text-xs font-bold text-gray-400 uppercase mb-1">Health Score</p>
                       <p className={`font-black ${log.health_score >= 70 ? 'text-[#27ae60]' : log.health_score >= 40 ? 'text-[#f59e0b]' : 'text-[#e74c3c]'}`}>{log.health_score}</p>
                     </div>
                     <div className="col-span-2 md:col-span-4 mt-2">
                       <p className="text-xs font-bold text-gray-400 uppercase mb-1">Mood & Notes</p>
                       <p className="text-gray-700">{log.mood ? `Mood: ${log.mood}` : ''}</p>
                       <p className="text-gray-600 mt-1 italic">{log.notes || 'No notes left for this day.'}</p>
                     </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  );
};

export default History;
