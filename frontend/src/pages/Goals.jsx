import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Target } from 'lucide-react';

const Goals = () => {
  const [steps, setSteps] = useState(10000);
  const [sleep, setSleep] = useState(7.5);
  const [cal, setCal] = useState(2000);
  const [water, setWater] = useState(8);
  const [toast, setToast] = useState('');

  useEffect(() => {
    api.get('/user/goals').then(res => {
      setSteps(res.data.daily_steps_goal);
      setSleep(res.data.sleep_goal_hours);
      setCal(res.data.daily_calories_goal);
      setWater(res.data.daily_water_goal);
    }).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.put('/user/goals', {
        daily_steps_goal: steps,
        sleep_goal_hours: sleep,
        daily_calories_goal: cal,
        daily_water_goal: water
      });
      setToast('Goals updated!');
      setTimeout(() => setToast(''), 3000);
    } catch(err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12 relative">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">My Goals</h2>
          <p className="text-gray-500">Set your personalized targets</p>
        </div>
        <Target className="text-[#0a192f] opacity-20" size={48} />
      </div>

      {toast && (
        <div className="fixed top-4 right-4 bg-[#27ae60] text-white px-6 py-3 rounded-xl shadow-lg font-bold z-50">
          {toast}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-8">
        
        {/* Steps */}
        <div>
          <div className="flex justify-between items-end mb-2">
            <label className="text-sm font-bold text-gray-700 uppercase">Daily Steps</label>
            <span className="text-2xl font-black text-[#64ffda]">{steps}</span>
          </div>
          <input type="range" min="3000" max="20000" step="500" value={steps} onChange={e => setSteps(Number(e.target.value))} className="w-full accent-[#64ffda]" />
          <p className="text-xs text-gray-400 mt-2 text-right">Recommended: 8,000 - 12,000</p>
        </div>

        {/* Sleep */}
        <div>
          <div className="flex justify-between items-end mb-2">
            <label className="text-sm font-bold text-gray-700 uppercase">Sleep Hours</label>
            <span className="text-2xl font-black text-[#9b59b6]">{sleep}</span>
          </div>
          <input type="range" min="6" max="10" step="0.5" value={sleep} onChange={e => setSleep(Number(e.target.value))} className="w-full accent-[#9b59b6]" />
          <p className="text-xs text-gray-400 mt-2 text-right">Recommended: 7.0 - 9.0</p>
        </div>

        {/* Calories */}
        <div>
          <div className="flex justify-between items-end mb-2">
            <label className="text-sm font-bold text-gray-700 uppercase">Daily Calories</label>
            <span className="text-2xl font-black text-[#f39c12]">{cal}</span>
          </div>
          <input type="range" min="1000" max="4000" step="50" value={cal} onChange={e => setCal(Number(e.target.value))} className="w-full accent-[#f39c12]" />
          <p className="text-xs text-gray-400 mt-2 text-right">Adjust based on BMR</p>
        </div>

        {/* Water */}
        <div>
          <div className="flex justify-between items-end mb-2">
            <label className="text-sm font-bold text-gray-700 uppercase">Water Glasses</label>
            <span className="text-2xl font-black text-blue-500">{water}</span>
          </div>
          <input type="range" min="4" max="12" step="1" value={water} onChange={e => setWater(Number(e.target.value))} className="w-full accent-blue-500" />
          <p className="text-xs text-gray-400 mt-2 text-right">Recommended: 8 glasses</p>
        </div>

        <button type="submit" className="w-full bg-[#0a192f] text-white font-bold py-4 rounded-xl shadow-md hover:bg-[#112240] transition-colors mt-8">
           Save Goals
        </button>

      </form>
    </div>
  );
};

export default Goals;
