import { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import api from '../utils/api';

const SCOPES = [
  'https://www.googleapis.com/auth/fitness.activity.read',
  'https://www.googleapis.com/auth/fitness.heart_rate.read',
  'https://www.googleapis.com/auth/fitness.sleep.read',
].join(' ');

const BASE_URL = 'https://www.googleapis.com/fitness/v1';

export const useGoogleHealth = () => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState(null);

  const fetchHealthData = async (accessToken) => {
    setIsSyncing(true);
    setError(null);
    try {
      const headers = { Authorization: `Bearer ${accessToken}` };
      
      // We need times in milliseconds for Google Fit
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59).getTime();

      const fetchAggregatedData = async (dataTypeName) => {
        const res = await fetch(`${BASE_URL}/users/me/dataset:aggregate`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            aggregateBy: [{ dataTypeName }],
            bucketByTime: { durationMillis: 86400000 },
            startTimeMillis: startOfDay,
            endTimeMillis: endOfDay
          })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(`Google API: ${data.error?.message || res.statusText}`);
        }
        return data;
      };

      // Fetch Steps
      const stepsData = await fetchAggregatedData('com.google.step_count.delta');
      let newSteps = 0;
      if (stepsData.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.intVal) {
        newSteps = stepsData.bucket[0].dataset[0].point[0].value[0].intVal;
      }

      // Fetch Heart Rate (Average)
      const hrData = await fetchAggregatedData('com.google.heart_rate.bpm');
      let avgHR = 0;
      // Google Fit aggregation for heart rate returns [average, max, min] in the fpVal array depending on aggregateBy
      // Usually it returns an fpVal for the average if aggregated by duration
      if (hrData.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.fpVal) {
        avgHR = Math.round(hrData.bucket[0].dataset[0].point[0].value[0].fpVal);
      } else if (hrData.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.intVal) {
        avgHR = hrData.bucket[0].dataset[0].point[0].value[0].intVal;
      }

      // Fetch Active Zone Minutes
      const actData = await fetchAggregatedData('com.google.active_minutes');
      let activeMins = 0;
      if (actData.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.intVal) {
        activeMins = actData.bucket[0].dataset[0].point[0].value[0].intVal;
      }

      // Automatically post to our backend log
      await api.post('/log', { 
        steps: newSteps,
        avg_heart_rate: avgHR,
        active_minutes: activeMins
      });

      setIsSyncing(false);
      return { success: true, steps: newSteps, avgHR, activeMins };
    } catch (err) {
      console.error(err);
      setError('Failed to fetch from Google Health');
      setIsSyncing(false);
      return { success: false, error: err };
    }
  };

  const login = useGoogleLogin({
    scope: SCOPES,
    onSuccess: (tokenResponse) => {
      localStorage.setItem('gfit_token', tokenResponse.access_token);
      return fetchHealthData(tokenResponse.access_token);
    },
    onError: (err) => {
      console.error('Login Failed:', err);
      setError('Google Setup failed');
    },
  });

  const syncNow = () => {
    const token = localStorage.getItem('gfit_token');
    if (token) return fetchHealthData(token);
    login();
  };

  return { syncNow, isSyncing, error };
};
