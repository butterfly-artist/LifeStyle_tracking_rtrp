# AI Lifestyle Analytics System

A full-stack web application built with React (frontend) and Python Flask (backend) that analyzes Fitbit tracker data (daily steps, sleep duration, calories burned) to generate personalized lifestyle health scores and actionable recommendations.



## Tech Stack
- **Frontend**: React (Vite), Tailwind CSS, Recharts for visualizations, Axios, Lucide React (Icons).
- **Backend**: Python Flask, Pandas, Scikit-Learn, XGBoost, Joblib, Flask-CORS.
- **Dataset**: Fitbit Kaggle CSV Dataset (Möbius). *Note: A script to generate a synthetic version of the dataset is included so the app works out of the box without needing Kaggle credentials.*

## Project Structure
- `/backend`: Python Flask API with SQLite database + JWT Authentication + Machine Learning inference logic.
- `/frontend`: React Dashboard application packed with React Router.

## Prerequisites
- Node.js (v18+)
- Python (3.9+)

## How to Run the App

### 1. Setup Backend
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate
   
   # macOS/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Generate the dataset and train the ML models:
   ```bash
   python generate_dummy_data.py
   python train_models.py
   ```
   *(If you wish to use the real Kaggle Fitbit Dataset, download `dailyActivity_merged.csv` and `sleepDay_merged.csv` into the `backend/data/` folder, then run `python train_models.py`)*

5. Run the Flask API Server:
   ```bash
   python app.py
   ```
   *The server will start on http://localhost:5000*

### 2. Setup Frontend
1. Open a **new** terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install JS dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   *The React app will start on http://localhost:5173 (or a similar port specified in the terminal). Open it in your browser.*

## Features

- **User Authentication**: Secure multi-user login and registration powered by JWT.
- **Daily Log Entry**: Interactive forms allowing users to report daily parameters intuitively (e.g., steps, custom sliders for sleep).
- **Personalized Dashboard**: Visual reports displaying custom metrics. The health scores compute independently over each user's unique logs.
- **My History logs**: Browse past logs color-coded based on individual health score achievements for the specific day.
- **Machine Learning**: 
  - Random Forest Classifier detects the specific Activity Category of the individual based on active minutes and sleep quality.
  - XGBoost Regressor infers advanced predictions for overall health tracking setup.
"# LifeStyle_tracking_rtrp" 
