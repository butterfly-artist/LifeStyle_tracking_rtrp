import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Moon, AlertCircle, Info } from 'lucide-react';

const SleepAnalysis = () => {
  const [data, setData] = useState(null);
  const [logCount, setLogCount] = useState(0);

  useEffect(() => {
    api.get('/analytics/sleep').then(res => setData(res.data)).catch(() => {});
    api.get('/log/history').then(res => setLogCount(res.data.history.length)).catch(() => {});
  }, []);

  if (!data) return <div className="p-8 text-center">Loading sleep analysis...</div>;

  if (logCount < 5 || (data.days_goal_met === 0 && data.avg_sleep_hours === 0)) {
    return (
      <div className="max-w-4xl mx-auto text-center mt-20">
        <div className="bg-[#9b59b6] w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
           <Moon size={48} className="text-white" />
        </div>
        <h2 className="text-3xl font-black text-gray-800 mb-4">Unlock Your Sleep Insights</h2>
        <p className="text-xl text-gray-500">Log at least 5 days of sleep to unlock your personalized sleep analysis, consistency scores, and chronotype tips.</p>
        <p className="text-sm font-bold text-[#9b59b6] mt-8 uppercase tracking-widest">{logCount} / 5 Days Logged</p>
      </div>
    );
  }

  const chartData = data.weekly_sleep_data.map(d => ({
    ...d, date: d.date.split('-').slice(1).join('/')
  }));

  const getTip = () => {
    if (data.avg_sleep_hours < 6) {
      return { icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50', msg: "Chronic sleep deprivation detected. Try going to bed 30 min earlier each night." };
    }
    if (data.sleep_consistency_score < 60) {
      return { icon: AlertCircle, color: 'text-orange-500', bg: 'bg-orange-50', msg: "Inconsistent schedule. A fixed bedtime improves sleep quality significantly." };
    }
    return { icon: Info, color: 'text-green-500', bg: 'bg-green-50', msg: "Excellent sleep habits! You're averaging above your goal. Keep it up!" };
  };

  const tip = getTip();

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* HEADER */}
      <div className="bg-gradient-to-r from-[#9b59b6] to-[#8e44ad] p-8 rounded-2xl shadow-lg text-white">
        <h2 className="text-4xl font-black mb-2">Sleep Score: {((data.avg_sleep_hours / data.sleep_goal_hours) * 100).toFixed(0)}/100</h2>
        <p className="text-lg opacity-90">Your sleep has been {data.sleep_consistency_score > 70 ? 'consistent' : 'varying'} this week.</p>
      </div>

      {/* STATS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
           <p className="text-sm font-bold text-gray-500 uppercase">Avg Sleep</p>
           <h3 className="text-3xl font-black text-gray-800 my-2">{data.avg_sleep_hours} <span className="text-lg font-normal">hrs</span></h3>
           <div className="w-full bg-gray-100 rounded-full h-2 mt-4">
             <div className="bg-[#9b59b6] h-2 rounded-full" style={{ width: `${Math.min((data.avg_sleep_hours/data.sleep_goal_hours)*100, 100)}%` }}></div>
           </div>
        </div>

        <div className={`p-6 rounded-2xl shadow-sm border ${data.sleep_debt > 0 ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
           <p className={`text-sm font-bold uppercase ${data.sleep_debt > 0 ? 'text-red-500' : 'text-green-600'}`}>Sleep Debt</p>
           <h3 className="text-3xl font-black text-gray-800 my-2 flex items-center gap-2">
             {data.sleep_debt > 0 ? `${data.sleep_debt} hrs` : 'None!'}
           </h3>
           <p className={`text-sm ${data.sleep_debt > 0 ? 'text-red-600' : 'text-green-700'}`}>
             {data.sleep_debt > 0 ? `You owe yourself ${data.sleep_debt} hours this week.` : 'You are fully caught up on sleep.'}
           </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 group relative">
           <p className="text-sm font-bold text-gray-500 uppercase flex justify-between">Consistency <Info size={16}/></p>
           <h3 className="text-3xl font-black text-gray-800 my-2">{data.sleep_consistency_score}/100</h3>
           <p className="text-sm text-gray-500">Based on standard deviation of bedtimes</p>
        </div>
      </div>

      {/* CHART */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
         <h4 className="font-bold text-gray-700 mb-6">Recent Sleep Trend</h4>
         <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorPl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9b59b6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#9b59b6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                <YAxis tick={{fontSize: 12}} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                <ReferenceLine y={data.sleep_goal_hours} stroke="#9b59b6" strokeDasharray="5 5" label="Goal" />
                <Area type="monotone" dataKey="hours" stroke="#9b59b6" strokeWidth={3} fillOpacity={1} fill="url(#colorPl)" />
              </AreaChart>
            </ResponsiveContainer>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-green-50 p-6 rounded-2xl shadow-sm border border-green-100">
           <p className="text-sm font-bold text-green-600 uppercase">Best Night</p>
           <h3 className="text-2xl font-black text-green-800 my-1">{data.best_sleep_day?.hours || 0} hrs</h3>
           <p className="text-green-700">{data.best_sleep_day?.date}</p>
        </div>
        <div className="bg-red-50 p-6 rounded-2xl shadow-sm border border-red-100">
           <p className="text-sm font-bold text-red-600 uppercase">Worst Night</p>
           <h3 className="text-2xl font-black text-red-800 my-1">{data.worst_sleep_day?.hours || 0} hrs</h3>
           <p className="text-red-700">{data.worst_sleep_day?.date}</p>
        </div>
      </div>

      {/* TIP CARD */}
      <div className={`${tip.bg} p-6 rounded-2xl shadow-sm border border-gray-100 flex gap-4 items-start`}>
        <tip.icon className={`mt-1 shrink-0 ${tip.color}`} size={24} />
        <div>
          <h4 className={`font-bold ${tip.color} mb-1`}>Sleep Tip</h4>
          <p className="text-gray-700">{tip.msg}</p>
        </div>
      </div>

    </div>
  );
};

export default SleepAnalysis;
