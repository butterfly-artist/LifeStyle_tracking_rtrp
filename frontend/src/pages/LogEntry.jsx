import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Activity, Flame, Clock, Droplet, MessageSquare, Moon } from 'lucide-react';

const LogEntry = ({ user }) => {
  const [steps, setSteps] = useState(0);
  const [activeMins, setActiveMins] = useState(0);
  const [calories, setCalories] = useState(0);
  
  const [sleepStart, setSleepStart] = useState('');
  const [sleepEnd, setSleepEnd] = useState('');
  const [sleepHours, setSleepHours] = useState(0);
  const [sleepQuality, setSleepQuality] = useState(0);
  
  const [water, setWater] = useState(0);
  const [mood, setMood] = useState('');
  const [notes, setNotes] = useState('');
  
  const [completed, setCompleted] = useState(0);
  const [toast, setToast] = useState('');

  const sleepGoal = user?.sleep_goal_hours || 7.5;

  useEffect(() => {
    api.get('/log/today').then(res => {
      const d = res.data;
      setSteps(d.steps || 0);
      setCalories(d.calories_burned || 0);
      setSleepStart(d.sleep_start_time || '');
      setSleepEnd(d.sleep_end_time || '');
      setSleepQuality(d.sleep_quality || 0);
      setWater(d.water_glasses || 0);
      setMood(d.mood || '');
      setNotes(d.notes || '');
    }).catch(() => {});
  }, []);

  // Auto-calculate sleep
  useEffect(() => {
    if (sleepStart && sleepEnd) {
      try {
        const [h1, m1] = sleepStart.split(':').slice(0, 2).map(Number);
        const [h2, m2] = sleepEnd.split(':').slice(0, 2).map(Number);
        if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) return;
        let startM = h1 * 60 + m1;
        let endM = h2 * 60 + m2;
        if (endM < startM) endM += 24 * 60;
        setSleepHours(Number(((endM - startM) / 60).toFixed(2)));
      } catch (e) {
        setSleepHours(0);
      }
    }
  }, [sleepStart, sleepEnd]);

  // Sections tracking
  useEffect(() => {
    let comps = 0;
    if (steps > 0 || activeMins > 0 || calories > 0) comps++;
    if (sleepStart && sleepEnd && sleepQuality > 0) comps++;
    if (water > 0) comps++;
    if (mood) comps++;
    if (notes) comps++;
    setCompleted(comps);
  }, [steps, activeMins, calories, sleepStart, sleepEnd, sleepQuality, water, mood, notes]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/log', {
        steps,
        calories_burned: calories,
        sleep_start_time: sleepStart,
        sleep_end_time: sleepEnd,
        sleep_quality: sleepQuality,
        water_glasses: water,
        mood,
        notes
      });
      setToast('Log saved gracefully!');
      setTimeout(() => setToast(''), 3000);
    } catch(err) {
      console.error(err);
    }
  };

  const getSleepFeedback = () => {
    if (!sleepHours) return null;
    if (sleepHours < 6) return { color: 'bg-red-100 text-red-800', msg: `Notice: You need ${(sleepGoal - sleepHours).toFixed(1)} more hours to meet your goal.` };
    if (sleepHours < sleepGoal) return { color: 'bg-amber-100 text-amber-800', msg: `Notice: You need ${(sleepGoal - sleepHours).toFixed(1)} more hours to meet your goal.` };
    return { color: 'bg-green-100 text-green-800', msg: `Excellent: You exceeded your sleep goal by ${(sleepHours - sleepGoal).toFixed(1)} hours.` };
  };

  const sleepFb = getSleepFeedback();

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12 relative">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800">Log Today</h2>
        <div className="text-sm font-bold bg-[#64ffda] bg-opacity-20 text-[#0a192f] px-3 py-1 rounded-full">
          {completed} of 5 sections complete
        </div>
      </div>

      {toast && (
        <div className="fixed top-4 right-4 bg-[#27ae60] text-white px-6 py-3 rounded-xl shadow-lg font-bold z-50">
          {toast}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* ACTIVITY */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-[#64ffda] uppercase mb-4 flex items-center gap-2"><Activity size={20} /> Activity</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Steps</label>
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => setSteps(Math.max(0, steps - 100))} className="w-12 h-12 bg-gray-100 rounded-full text-xl font-bold text-gray-600 hover:bg-gray-200">-</button>
                <input type="number" min="0" value={steps} onChange={e => setSteps(Number(e.target.value))} className="flex-1 text-center text-2xl font-black rounded-xl border border-gray-200 p-3" />
                <button type="button" onClick={() => setSteps(steps + 100)} className="w-12 h-12 bg-gray-100 rounded-full text-xl font-bold text-gray-600 hover:bg-gray-200">+</button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Active Mins</label>
                <input type="number" min="0" value={activeMins} onChange={e => setActiveMins(Number(e.target.value))} className="w-full text-lg font-bold rounded-xl border border-gray-200 p-3" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Calories</label>
                <input type="number" min="0" value={calories} onChange={e => setCalories(Number(e.target.value))} className="w-full text-lg font-bold rounded-xl border border-gray-200 p-3" />
              </div>
            </div>
          </div>
        </div>

        {/* SLEEP */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-[#9b59b6] uppercase mb-4 flex items-center gap-2"><Moon size={20} /> Last Night's Sleep</h3>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">I went to bed at...</label>
              <input type="time" value={sleepStart} onChange={e => setSleepStart(e.target.value)} className="w-full text-lg font-bold rounded-xl border border-gray-200 p-3" required />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">I woke up at...</label>
              <input type="time" value={sleepEnd} onChange={e => setSleepEnd(e.target.value)} className="w-full text-lg font-bold rounded-xl border border-gray-200 p-3" required />
            </div>
          </div>

          {sleepHours > 0 && sleepFb && (
            <div className={`p-4 rounded-xl mb-4 font-bold text-center ${sleepFb.color}`}>
              <div className="text-xl mb-1">
                {Math.floor(sleepHours)} hrs {Math.round((sleepHours - Math.floor(sleepHours)) * 60)} mins recorded
              </div>
              <div className="text-sm opacity-90">{sleepFb.msg}</div>
            </div>
          )}

          <div>
             <label className="block text-sm font-bold text-gray-700 mb-2 text-center">Sleep Quality</label>
             <div className="flex justify-center gap-2">
               {[1,2,3,4,5].map(star => (
                 <button type="button" key={star} onClick={() => setSleepQuality(star)} className={`text-4xl transition-transform hover:scale-110 ${star <= sleepQuality ? 'text-yellow-400' : 'text-gray-200'}`}>
                   ★
                 </button>
               ))}
             </div>
          </div>
        </div>

        {/* WELLNESS */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-[#f39c12] uppercase mb-4 flex items-center gap-2"><Flame size={20} /> Wellness</h3>
          
          <div className="space-y-6">
             <div>
               <label className="block text-sm font-bold text-gray-700 mb-2 flex justify-between">
                 Water Intake <span>{water} / 12</span>
               </label>
               <div className="flex flex-wrap gap-2">
                 {[...Array(12)].map((_, i) => (
                   <button type="button" key={i} onClick={() => setWater(i+1)} className={`p-2 rounded-xl border-2 transition-all ${i < water ? 'bg-blue-100 border-blue-400 text-blue-500' : 'bg-gray-50 border-gray-200 text-gray-300'}`}>
                     <Droplet fill={i < water ? 'currentColor' : 'none'} size={24} />
                   </button>
                 ))}
               </div>
             </div>

             <div>
               <label className="block text-sm font-bold text-gray-700 mb-2">Mood</label>
               <div className="grid grid-cols-4 gap-2">
                 {['great', 'good', 'okay', 'bad'].map(m => (
                   <button type="button" key={m} onClick={() => setMood(m)} className={`py-4 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${mood === m ? 'bg-orange-50 border-orange-400 text-orange-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                     <span className="text-sm font-bold uppercase">{m}</span>
                   </button>
                 ))}
               </div>
             </div>

             <div>
               <label className="block text-sm font-bold text-gray-700 mb-2">Notes</label>
               <textarea value={notes} onChange={e => setNotes(e.target.value)} rows="3" className="w-full rounded-xl border border-gray-200 p-3 resize-none" placeholder="How was your day?"></textarea>
             </div>
          </div>
        </div>

        <button type="submit" className="w-full bg-[#64ffda] text-[#0a192f] font-black text-xl py-4 rounded-xl shadow-lg hover:bg-[#52e0c4] transition-colors">
          Save Today's Log
        </button>
      </form>
    </div>
  );
};

export default LogEntry;
