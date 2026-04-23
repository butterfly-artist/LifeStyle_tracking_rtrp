import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import ProgressRing from '../components/ProgressRing';
import { Activity, Moon, Flame, Droplets, Target, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Cell, ReferenceLine } from 'recharts';
import { useGoogleHealth } from '../hooks/useGoogleHealth';

const Dashboard = ({ user }) => {
  const [summary, setSummary] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [logToday, setLogToday] = useState(null);
  
  const { syncNow, isSyncing } = useGoogleHealth();

  const handleSync = async () => {
     const res = await syncNow();
     if (res && res.success) {
       window.location.reload();
     } else if (res && !res.success) {
       alert("Sync failed: " + (res.error?.message || "Unknown error"));
     }
  };

  useEffect(() => {
    Promise.all([
      api.get('/analytics/summary').catch(() => null),
      api.get('/analytics/weekly').catch(() => null),
      api.get('/log/today').catch(() => null) // returns 404 if no log
    ]).then(([sumRes, weekRes, logRes]) => {
      setSummary(sumRes?.data);
      setWeekly(weekRes?.data);
      if (logRes && logRes.status === 200) {
        setLogToday(logRes.data);
      }
    });
  }, []);

  if (!summary || !weekly) return <div className="p-8 text-center">Loading dashboard...</div>;

  const stepsGoal = user.daily_steps_goal || 10000;
  const sleepGoal = user.sleep_goal_hours || 7.5;
  const calGoal = user.daily_calories_goal || 2000;

  const currentSteps = logToday?.steps || 0;
  const currentSleep = logToday?.sleep_hours || 0;
  const currentCal = logToday?.calories_burned || 0;
  const currentWater = logToday?.water_glasses || 0;
  const currentMood = logToday?.mood || "—";
  
  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 18) return 'Good afternoon';
    return 'Good evening';
  };
  
  const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // 7-day data mappings
  const barData = weekly.weekly_trends.map(d => ({
    ...d, date: d.date.split('-').slice(1).join('/')
  }));

  const getScoreColor = (score) => {
    if (score >= 70) return '#27ae60';
    if (score >= 40) return '#f59e0b';
    return '#e74c3c';
  };

  const scoreColor = getScoreColor(summary.HealthScore);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-8">
      {/* TOP SECTION */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{getGreeting()}, {user.name}!</h2>
            <p className="text-gray-500">{todayStr}</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-center items-center gap-8 md:gap-16">
           <ProgressRing 
             progress={(currentSteps / stepsGoal) * 100}
             color="#64ffda"
             icon={Activity}
             value={currentSteps}
             label={`of ${stepsGoal} steps`}
           />
           <ProgressRing 
             progress={(currentSleep / sleepGoal) * 100}
             color="#9b59b6"
             icon={Moon}
             value={`${currentSleep}h`}
             label={`of ${sleepGoal}h sleep`}
           />
           <ProgressRing 
             progress={(currentCal / calGoal) * 100}
             color="#f39c12"
             icon={Flame}
             value={currentCal}
             label={`of ${calGoal} kcal`}
           />
        </div>
      </div>

      {/* MIDDLE SECTION - SUMMARY CARDS */}
      <h3 className="text-lg font-bold text-gray-800 tracking-wide uppercase">Today's Summary</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: Health Score */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
           <h4 className="text-gray-500 font-bold mb-2">Overall Health Score</h4>
           <div className="text-7xl font-black my-4" style={{ color: scoreColor }}>
             {summary.HealthScore || 0}
           </div>
           <p className="text-sm text-gray-400">Based on steps, sleep, calories & quality</p>
        </div>

        {/* Card 2: Sleep */}
        <div className="bg-[#9b59b6] p-6 rounded-2xl shadow-sm text-white flex flex-col justify-between relative overflow-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-20"><Moon size={80} /></div>
           <div>
             <h4 className="font-bold opacity-90">Last Night's Sleep</h4>
             <div className="text-5xl font-black my-2 flex items-baseline gap-1">
               {Math.floor(currentSleep)}<span className="text-2xl font-normal opacity-80">h</span> 
               {Math.round((currentSleep - Math.floor(currentSleep)) * 60)}<span className="text-2xl font-normal opacity-80">m</span>
             </div>
             {logToday?.sleep_start_time ? (
               <p className="opacity-90">From {logToday.sleep_start_time} to {logToday.sleep_end_time}</p>
             ) : <p className="opacity-90">No sleep times logged.</p>}
           </div>
           <div className="mt-4 flex justify-between items-end">
             <div className="flex gap-1 text-yellow-300">
               {[1,2,3,4,5].map(s => (
                 <span key={s} className={s <= (logToday?.sleep_quality || 0) ? 'opacity-100' : 'opacity-30'}>★</span>
               ))}
             </div>
             <div className="font-bold bg-black bg-opacity-20 px-3 py-1 rounded-full text-sm">
                {currentSleep >= sleepGoal ? 'Goal met!' : `${(sleepGoal - currentSleep).toFixed(1)} hrs short`}
             </div>
           </div>
        </div>

        {/* Card 3: Activity & Fitness */}
        <div className="bg-[#0a192f] p-6 rounded-2xl shadow-sm text-white flex flex-col justify-between">
           <div className="flex justify-between items-start">
             <div>
               <h4 className="font-bold text-[#64ffda]">Activity & Fitness</h4>
               <div className="text-4xl font-black mt-2">{currentSteps} <span className="text-lg font-normal text-gray-400">steps</span></div>
             </div>
             <div className="flex flex-col items-end gap-3">
               <Activity size={32} className="text-[#64ffda] opacity-50" />
               <button onClick={handleSync} disabled={isSyncing} className="bg-[#112240] hover:bg-[#64ffda] hover:text-[#0a192f] text-xs font-bold px-3 py-1 text-[#64ffda] shadow transition-colors rounded flex items-center gap-1">
                 <RefreshCw size={12} className={isSyncing ? "animate-spin" : ""} />
                 {isSyncing ? "Syncing..." : "Sync"}
               </button>
             </div>
           </div>
           
           <div className="mt-4 grid grid-cols-2 gap-2">
             <div className="bg-[#112240] p-2 rounded flex flex-col items-center">
               <span className="text-xs text-gray-400 font-bold uppercase">Avg HR</span>
               <span className="font-black text-red-400 text-lg">{logToday?.avg_heart_rate || 0} <span className="text-xs font-normal">BPM</span></span>
             </div>
             <div className="bg-[#112240] p-2 rounded flex flex-col items-center">
               <span className="text-xs text-gray-400 font-bold uppercase">Active Mins</span>
               <span className="font-black text-orange-400 text-lg">{logToday?.active_minutes || 0} <span className="text-xs font-normal">MIN</span></span>
             </div>
           </div>
           
           <div className="mt-6">
              <div className="flex justify-between text-sm mb-1">
                <span>Daily Steps Goal</span>
                <span className="font-bold">{Math.round((currentSteps/stepsGoal)*100)}%</span>
              </div>
              <div className="w-full bg-[#112240] rounded-full h-3">
                <div className="bg-[#64ffda] h-3 rounded-full" style={{ width: `${Math.min((currentSteps/stepsGoal)*100, 100)}%` }}></div>
              </div>
           </div>
        </div>

        {/* Card 4: Water & Mood */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 grid grid-cols-2 gap-4">
           <div className="flex flex-col justify-center items-center p-4 bg-blue-50 rounded-xl">
             <Droplets size={32} className="text-blue-500 mb-2" />
             <div className="text-3xl font-black text-blue-900">{currentWater}<span className="text-lg font-normal text-blue-400">/{user.daily_water_goal || 8}</span></div>
             <p className="text-sm font-bold text-blue-500 uppercase mt-1">Glasses</p>
           </div>
           <div className="flex flex-col justify-center items-center p-4 bg-gray-50 rounded-xl">
             <div className="text-3xl mb-2 font-black text-gray-700 capitalize">
               {currentMood}
             </div>
             <p className="text-sm font-bold text-gray-500 uppercase mt-1">Mood</p>
           </div>
        </div>

      </div>

      {/* BOTTOM SECTION - WEEKLY SNAPSHOT */}
      <h3 className="text-lg font-bold text-gray-800 tracking-wide uppercase mt-8">Weekly Snapshot</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Steps Chart */}
         <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h4 className="font-bold text-gray-700 mb-4">Steps (Last 7 Days)</h4>
            <div className="h-64">
              {weekly.weekly_trends?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                    <YAxis tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Bar dataKey="steps" radius={[4, 4, 0, 0]}>
                      {barData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.steps >= stepsGoal ? '#27ae60' : '#e74c3c'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-gray-400 text-center mt-20">No data available yet.</p>}
            </div>
         </div>

         {/* Sleep Chart */}
         <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h4 className="font-bold text-gray-700 mb-4">Sleep (Last 7 Days)</h4>
            <div className="h-64">
              {weekly.weekly_trends?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                    <YAxis tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <ReferenceLine y={sleepGoal} stroke="#9b59b6" strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="sleepHours" stroke="#9b59b6" strokeWidth={3} dot={{r: 4, fill: '#9b59b6'}} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <p className="text-gray-400 text-center mt-20">No data available yet.</p>}
            </div>
         </div>
         
         {/* Comparison Pills */}
         <div className="md:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-4">
           {['steps', 'sleep', 'calories', 'score'].map(metric => {
             const val = weekly.changes[metric] || 0;
             const isUp = val >= 0;
             return (
               <div key={metric} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                 <span className="font-bold text-gray-600 capitalize">{metric}</span>
                 <span className={`font-black flex items-center gap-1 ${isUp ? 'text-[#27ae60]' : 'text-[#e74c3c]'}`}>
                   {isUp ? '↑' : '↓'} {Math.abs(val)}%
                 </span>
               </div>
             )
           })}
         </div>

      </div>
    </div>
  );
};

export default Dashboard;
