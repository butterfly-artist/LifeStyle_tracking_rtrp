import pandas as pd
import numpy as np
import random
from datetime import datetime, timedelta
import os

def generate_data():
    np.random.seed(42)
    random.seed(42)
    
    users = [str(1000000000 + i) for i in range(30)] # 10 digit user ids like Kaggle
    start_date = datetime(2023, 1, 1)
    
    activity_data = []
    sleep_data = []
    
    for user in users:
        # Base stats for user to create variance
        base_steps = random.randint(3000, 14000)
        base_sleep = random.uniform(4.0, 9.5)
        base_calories = random.randint(1500, 3500)
        
        for day in range(31):
            current_date = (start_date + timedelta(days=day)).strftime('%m/%d/%Y 12:00:00 AM')
            
            # Daily stats with noise
            steps = int(max(0, np.random.normal(base_steps, 2000)))
            calories = int(max(500, np.random.normal(base_calories, 300)))
            
            activity_data.append({
                'Id': user,
                'ActivityDate': (start_date + timedelta(days=day)).strftime('%m/%d/%Y'),
                'TotalSteps': steps,
                'TotalDistance': steps * 0.0008, 
                'Calories': calories,
                'SedentaryMinutes': max(0, 1440 - steps // 20),
                'LightlyActiveMinutes': steps // 50,
                'FairlyActiveMinutes': steps // 100,
                'VeryActiveMinutes': steps // 200
            })
            
            # Sleep data (some missed tracking days)
            if random.random() > 0.1:
                sleep_min = int(max(0, np.random.normal(base_sleep * 60, 60)))
                sleep_data.append({
                    'Id': user,
                    'SleepDay': (start_date + timedelta(days=day)).strftime('%m/%d/%Y %I:%M:%S %p'),
                    'TotalSleepRecords': 1,
                    'TotalMinutesAsleep': sleep_min,
                    'TotalTimeInBed': sleep_min + random.randint(10, 40)
                })

    os.makedirs('data', exist_ok=True)
    pd.DataFrame(activity_data).to_csv('data/dailyActivity_merged.csv', index=False)
    pd.DataFrame(sleep_data).to_csv('data/sleepDay_merged.csv', index=False)
    print("Generated dummy Fitbit dataset in data/ directory")

if __name__ == "__main__":
    generate_data()
