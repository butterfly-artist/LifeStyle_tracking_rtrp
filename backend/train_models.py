import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import MinMaxScaler
from xgboost import XGBRegressor
import joblib
import os

def preprocess_and_train():
    # 1. Load Data
    activity_file = 'data/dailyActivity_merged.csv'
    sleep_file = 'data/sleepDay_merged.csv'
    
    if not os.path.exists(activity_file) or not os.path.exists(sleep_file):
        raise FileNotFoundError("Dataset not found. Please run generate_dummy_data.py first or download Kaggle dataset.")
        
    df_act = pd.read_csv(activity_file)
    df_sleep = pd.read_csv(sleep_file)

    # 2. Preprocess
    # Format Dates
    df_act['ActivityDate'] = pd.to_datetime(df_act['ActivityDate'])
    # SleepDay is often formatted as '4/12/2016 12:00:00 AM'
    df_sleep['SleepDay'] = pd.to_datetime(df_sleep['SleepDay'])
    
    # Ensure IDs are strings
    df_act['Id'] = df_act['Id'].astype(str)
    df_sleep['Id'] = df_sleep['Id'].astype(str)

    # Calculate average daily metrics per user
    user_act = df_act.groupby('Id').agg({
        'TotalSteps': 'mean',
        'Calories': 'mean',
        'VeryActiveMinutes': 'mean',
        'FairlyActiveMinutes': 'mean',
        'LightlyActiveMinutes': 'mean',
        'SedentaryMinutes': 'mean'
    }).reset_index()

    user_sleep = df_sleep.groupby('Id').agg({
        'TotalMinutesAsleep': 'mean',
        'TotalTimeInBed': 'mean'
    }).reset_index()

    # Merge
    user_data = pd.merge(user_act, user_sleep, on='Id', how='left')
    
    # Handle missing sleep data
    user_data['TotalMinutesAsleep'] = user_data['TotalMinutesAsleep'].fillna(user_data['TotalMinutesAsleep'].median())
    user_data['TotalTimeInBed'] = user_data['TotalTimeInBed'].fillna(user_data['TotalTimeInBed'].median())

    # Engineer features
    # Sleep Quality (ratio of asleep time to bed time)
    user_data['SleepQuality'] = user_data['TotalMinutesAsleep'] / user_data['TotalTimeInBed']
    user_data['SleepQuality'] = user_data['SleepQuality'].fillna(0)
    
    # Activity Level Category Function
    def assign_activity_level(row):
        total_active = row['VeryActiveMinutes'] * 2 + row['FairlyActiveMinutes'] + row['LightlyActiveMinutes'] * 0.5
        if total_active < 100: return 'sedentary'
        elif total_active < 200: return 'lightly active'
        elif total_active < 300: return 'fairly active'
        else: return 'very active'
        
    user_data['ActivityLevel'] = user_data.apply(assign_activity_level, axis=1)

    # Calorie Efficiency Score (Calories per Step)
    user_data['CalorieEfficiency'] = user_data['Calories'] / user_data['TotalSteps'].replace(0, 1)

    # Normalize metrics (0-1) for score calculation
    scaler = MinMaxScaler()
    normalized_cols = ['TotalSteps_norm', 'TotalMinutesAsleep_norm', 'Calories_norm']
    user_data[['TotalSteps_norm', 'TotalMinutesAsleep_norm', 'Calories_norm']] = scaler.fit_transform(
        user_data[['TotalSteps', 'TotalMinutesAsleep', 'Calories']]
    )

    # Generate Lifestyle Health Score (0-100)
    # Steps (40%), Sleep (35%), Calories (25%)
    user_data['HealthScore'] = (
        (user_data['TotalSteps_norm'] * 0.40) +
        (user_data['TotalMinutesAsleep_norm'] * 0.35) +
        (user_data['Calories_norm'] * 0.25)
    ) * 100

    # Ensure constraints 0-100
    user_data['HealthScore'] = user_data['HealthScore'].clip(0, 100)

    # Save processed user data for API
    os.makedirs('models', exist_ok=True)
    user_data.to_csv('data/processed_users.csv', index=False)

    # 3. Train Models
    # Model 1: Random Forest Classifier for Activity Level
    X_cls = user_data[['TotalSteps', 'Calories', 'TotalMinutesAsleep', 'SleepQuality']]
    y_cls = user_data['ActivityLevel']
    
    rf_model = RandomForestClassifier(n_estimators=100, random_state=42)
    rf_model.fit(X_cls, y_cls)
    
    # Model 2: XGBoost Regressor to predict Health Score (just for ML requirement, effectively we have logic for it)
    X_reg = user_data[['TotalSteps', 'Calories', 'TotalMinutesAsleep', 'CalorieEfficiency']]
    y_reg = user_data['HealthScore']
    
    xgb_model = XGBRegressor(n_estimators=100, learning_rate=0.1, random_state=42)
    xgb_model.fit(X_reg, y_reg)

    # Save models
    joblib.dump(rf_model, 'models/rf_activity_model.pkl')
    joblib.dump(xgb_model, 'models/xgb_health_model.pkl')
    print("Models trained and saved to models/ directory")

if __name__ == "__main__":
    preprocess_and_train()
