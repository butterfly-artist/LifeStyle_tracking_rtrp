import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from datetime import datetime, timedelta
import math
import numpy as np

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'super-secret-key-for-ai-lifestyle'

db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)

# MODELS
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Goals
    daily_steps_goal = db.Column(db.Integer, default=10000)
    sleep_goal_hours = db.Column(db.Float, default=7.5)
    daily_calories_goal = db.Column(db.Integer, default=2000)
    daily_water_goal = db.Column(db.Integer, default=8)

class DailyLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    date = db.Column(db.String(10), nullable=False)
    steps = db.Column(db.Integer, nullable=False)
    calories_burned = db.Column(db.Integer, nullable=False)
    
    # Sleep
    sleep_start_time = db.Column(db.String(5), nullable=True) # "HH:MM"
    sleep_end_time = db.Column(db.String(5), nullable=True)
    sleep_hours = db.Column(db.Float, nullable=False, default=0.0)
    sleep_quality = db.Column(db.Integer, nullable=True) # 1-5
    
    # Wellness
    water_glasses = db.Column(db.Integer, nullable=False, default=0)
    mood = db.Column(db.String(20), nullable=True) # great/good/okay/bad
    notes = db.Column(db.Text, nullable=True)
    
    avg_heart_rate = db.Column(db.Integer, default=0)
    active_minutes = db.Column(db.Integer, default=0)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    __table_args__ = (db.UniqueConstraint('user_id', 'date', name='uq_user_date'),)

with app.app_context():
    db.create_all()

# HELPER
def calculate_sleep_hours(start_str, end_str):
    if not start_str or not end_str:
        return 0.0
    try:
        sh, sm = map(int, start_str.split(':')[:2])
        eh, em = map(int, end_str.split(':')[:2])
        start_min = sh * 60 + sm
        end_min = eh * 60 + em
        if end_min < start_min: # Overnight
            end_min += 24 * 60
        return round((end_min - start_min) / 60.0, 2)
    except:
        return 0.0

def calculate_health_metrics(logs, user):
    if not logs:
        return {
            "HealthScore": 0, "ActivityLevel": "No Data",
            "AvgSteps": 0, "AvgSleep": 0, "AvgCalories": 0, "AvgSleepQuality": 0
        }
    
    total_steps = sum(log.steps for log in logs)
    total_sleep = sum(log.sleep_hours for log in logs)
    total_calories = sum(log.calories_burned for log in logs)
    
    qualities = [log.sleep_quality for log in logs if log.sleep_quality]
    avg_sleep_quality = sum(qualities)/len(qualities) if qualities else 3.0
    
    n = len(logs)
    avg_steps = total_steps / n
    avg_sleep = total_sleep / n
    avg_calories = total_calories / n
    
    # normalization using goals
    steps_goal = user.daily_steps_goal if user.daily_steps_goal > 0 else 10000
    sleep_goal = user.sleep_goal_hours if user.sleep_goal_hours > 0 else 7.5
    cal_goal = user.daily_calories_goal if user.daily_calories_goal > 0 else 2000
    
    step_norm = min(avg_steps / steps_goal, 1.0)
    sleep_norm = min(avg_sleep / sleep_goal, 1.0)
    cal_norm = min(avg_calories / cal_goal, 1.0)
    qual_norm = min(avg_sleep_quality / 5.0, 1.0)
    
    # Steps 35% + Sleep 35% + Calories 20% + Sleep Quality 10%
    health_score = (step_norm * 0.35 + sleep_norm * 0.35 + cal_norm * 0.20 + qual_norm * 0.10) * 100
    
    # Activity level
    if avg_steps < 5000:
        act_level = 'sedentary'
    elif avg_steps < 8000:
        act_level = 'lightly active'
    elif avg_steps < 12000:
        act_level = 'fairly active'
    else:
        act_level = 'very active'
        
    return {
        "HealthScore": round(health_score, 2),
        "ActivityLevel": act_level,
        "AvgSteps": int(avg_steps),
        "AvgSleep": round(avg_sleep, 2),
        "AvgCalories": int(avg_calories),
        "AvgSleepQuality": round(avg_sleep_quality, 1)
    }

# AUTH ENDPOINTS
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    if User.query.filter_by(email=data['email']).first():
        return jsonify({"msg": "Email already exists"}), 400
        
    hashed_password = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    new_user = User(name=data['name'], email=data['email'], password=hashed_password)
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({"msg": "User created successfully"}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(email=data['email']).first()
    if user and bcrypt.check_password_hash(user.password, data['password']):
        access_token = create_access_token(identity=str(user.id))
        return jsonify(access_token=access_token, user_name=user.name), 200
    return jsonify({"msg": "Invalid email or password"}), 401

@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_me():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    return jsonify({
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "daily_steps_goal": user.daily_steps_goal,
        "sleep_goal_hours": user.sleep_goal_hours,
        "daily_calories_goal": user.daily_calories_goal,
        "daily_water_goal": user.daily_water_goal
    })

# GOALS
@app.route('/api/user/goals', methods=['GET', 'PUT'])
@jwt_required()
def handle_goals():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if request.method == 'GET':
        return jsonify({
            "daily_steps_goal": user.daily_steps_goal,
            "sleep_goal_hours": user.sleep_goal_hours,
            "daily_calories_goal": user.daily_calories_goal,
            "daily_water_goal": user.daily_water_goal
        })
    else:
        data = request.json
        user.daily_steps_goal = data.get('daily_steps_goal', user.daily_steps_goal)
        user.sleep_goal_hours = data.get('sleep_goal_hours', user.sleep_goal_hours)
        user.daily_calories_goal = data.get('daily_calories_goal', user.daily_calories_goal)
        user.daily_water_goal = data.get('daily_water_goal', user.daily_water_goal)
        db.session.commit()
        return jsonify({"msg": "Goals updated"})

# DAILY LOG ENDPOINTS
@app.route('/api/log', methods=['POST'])
@jwt_required()
def save_log():
    user_id = get_jwt_identity()
    data = request.json
    date = data.get('date', datetime.utcnow().strftime('%Y-%m-%d'))
    
    sleep_start = data.get('sleep_start_time', '')
    sleep_end = data.get('sleep_end_time', '')
    sleep_hours = calculate_sleep_hours(sleep_start, sleep_end)
    
    existing_log = DailyLog.query.filter_by(user_id=user_id, date=date).first()
    if existing_log:
        existing_log.steps = data.get('steps', existing_log.steps)
        existing_log.sleep_start_time = sleep_start if 'sleep_start_time' in data else existing_log.sleep_start_time
        existing_log.sleep_end_time = sleep_end if 'sleep_end_time' in data else existing_log.sleep_end_time
        existing_log.sleep_hours = sleep_hours if ('sleep_start_time' in data and 'sleep_end_time' in data) else existing_log.sleep_hours
        existing_log.sleep_quality = data.get('sleep_quality', existing_log.sleep_quality)
        existing_log.calories_burned = data.get('calories_burned', existing_log.calories_burned)
        existing_log.water_glasses = data.get('water_glasses', existing_log.water_glasses)
        existing_log.mood = data.get('mood', existing_log.mood)
        existing_log.notes = data.get('notes', existing_log.notes)
        existing_log.avg_heart_rate = data.get('avg_heart_rate', existing_log.avg_heart_rate)
        existing_log.active_minutes = data.get('active_minutes', existing_log.active_minutes)
        db.session.commit()
        return jsonify({"msg": "Log updated successfully!"}), 200

    new_log = DailyLog(
        user_id=user_id,
        date=date,
        steps=data.get('steps', 0),
        sleep_start_time=sleep_start,
        sleep_end_time=sleep_end,
        sleep_hours=sleep_hours,
        sleep_quality=data.get('sleep_quality', 3),
        calories_burned=data.get('calories_burned', 0),
        water_glasses=data.get('water_glasses', 0),
        mood=data.get('mood', 'okay'),
        notes=data.get('notes', ''),
        avg_heart_rate=data.get('avg_heart_rate', 0),
        active_minutes=data.get('active_minutes', 0)
    )
    db.session.add(new_log)
    db.session.commit()
    return jsonify({"msg": "Log created successfully!"}), 201

@app.route('/api/log/today', methods=['GET'])
@jwt_required()
def get_log_today():
    user_id = get_jwt_identity()
    date_str = datetime.utcnow().strftime('%Y-%m-%d')
    log = DailyLog.query.filter_by(user_id=user_id, date=date_str).first()
    if log:
        return jsonify({
            "id": log.id,
            "date": log.date,
            "steps": log.steps,
            "sleep_start_time": log.sleep_start_time,
            "sleep_end_time": log.sleep_end_time,
            "sleep_hours": log.sleep_hours,
            "sleep_quality": log.sleep_quality,
            "calories_burned": log.calories_burned,
            "water_glasses": log.water_glasses,
            "mood": log.mood,
            "notes": log.notes,
            "avg_heart_rate": log.avg_heart_rate,
            "active_minutes": log.active_minutes
        })
    return jsonify({"msg": "No log for today yet"}), 404

@app.route('/api/log/history', methods=['GET'])
@jwt_required()
def get_log_history():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    logs = DailyLog.query.filter_by(user_id=user_id).order_by(DailyLog.date.desc()).all()
    out = []
    for log in logs:
        metrics = calculate_health_metrics([log], user)
        # Calculate goal met booleans
        goals_met = 0
        if log.steps >= user.daily_steps_goal: goals_met += 1
        if log.sleep_hours >= user.sleep_goal_hours: goals_met += 1
        if log.calories_burned >= user.daily_calories_goal: goals_met += 1
        
        status = "red"
        if goals_met == 3: status = "green"
        elif goals_met > 0: status = "amber"
        
        out.append({
            "id": log.id,
            "date": log.date,
            "steps": log.steps,
            "sleep_hours": log.sleep_hours,
            "calories_burned": log.calories_burned,
            "health_score": metrics["HealthScore"],
            "mood": log.mood,
            "notes": log.notes,
            "status": status,
            "avg_heart_rate": log.avg_heart_rate,
            "active_minutes": log.active_minutes
        })
    return jsonify({"history": out})

# ANALYTIC ENDPOINTS
@app.route('/api/analytics/summary', methods=['GET'])
@jwt_required()
def get_analytics_summary():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    logs = DailyLog.query.filter_by(user_id=user_id).order_by(DailyLog.date.desc()).limit(30).all()
    metrics = calculate_health_metrics(logs, user)
    return jsonify(metrics)

@app.route('/api/analytics/sleep', methods=['GET'])
@jwt_required()
def get_analytics_sleep():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    logs = DailyLog.query.filter_by(user_id=user_id).order_by(DailyLog.date.desc()).limit(30).all()
    logs.reverse() # chronological
    
    if not logs:
        return jsonify({
            "avg_sleep_hours": 0,
            "sleep_goal_hours": user.sleep_goal_hours,
            "sleep_debt": 0,
            "sleep_consistency_score": 0,
            "days_goal_met": 0,
            "best_sleep_day": None,
            "worst_sleep_day": None,
            "weekly_sleep_data": []
        })

    avg_sleep = sum(l.sleep_hours for l in logs) / len(logs)
    sleep_debt = user.sleep_goal_hours - avg_sleep
    if sleep_debt < 0: sleep_debt = 0
    
    days_goal_met = sum(1 for l in logs if l.sleep_hours >= user.sleep_goal_hours)
    
    best_log = max(logs, key=lambda l: l.sleep_hours)
    worst_log = min(logs, key=lambda l: l.sleep_hours)
    
    # Bedtime consistency (std dev of bedtimes in hours)
    # Convert '23:30' -> 23.5. If time < 12, add 24 (e.g. 01:00 -> 25.0).
    consistency_score = 0
    if len(logs) >= 5:
        bedtimes = []
        for l in logs:
            if l.sleep_start_time:
                try:
                    h, m = map(int, l.sleep_start_time.split(':'))
                    t = h + m/60.0
                    if t < 12: t += 24
                    bedtimes.append(t)
                except:
                    pass
        if len(bedtimes) >= 5:
            std_dev = np.std(bedtimes)
            consistency_score = max(0, 100 - (std_dev * 10))
            
    weekly_data = []
    for l in logs[-7:]:
        weekly_data.append({
            "date": l.date,
            "hours": l.sleep_hours
        })
        
    return jsonify({
        "avg_sleep_hours": round(avg_sleep, 1),
        "sleep_goal_hours": user.sleep_goal_hours,
        "sleep_debt": round(sleep_debt, 1),
        "sleep_consistency_score": int(consistency_score),
        "days_goal_met": days_goal_met,
        "best_sleep_day": {"date": best_log.date, "hours": round(best_log.sleep_hours, 1)},
        "worst_sleep_day": {"date": worst_log.date, "hours": round(worst_log.sleep_hours, 1)},
        "weekly_sleep_data": weekly_data
    })

@app.route('/api/analytics/streak', methods=['GET'])
@jwt_required()
def get_analytics_streak():
    user_id = get_jwt_identity()
    logs = DailyLog.query.filter_by(user_id=user_id).order_by(DailyLog.date.desc()).all()
    if not logs:
        return jsonify({"current_streak": 0, "longest_streak": 0, "last_log_date": None})
    
    # Calculate streaks
    dates = [datetime.strptime(l.date, '%Y-%m-%d').date() for l in logs]
    dates = sorted(list(set(dates)), reverse=True)
    
    current_streak = 0
    longest_streak = 0
    temp_streak = 1
    
    today = datetime.utcnow().date()
    yesterday = today - timedelta(days=1)
    
    if dates[0] == today or dates[0] == yesterday:
        current_streak = 1
        for i in range(1, len(dates)):
            if (dates[i-1] - dates[i]).days == 1:
                current_streak += 1
            else:
                break
    
    if dates:
        temp = 1
        longest = 1
        for i in range(1, len(dates)):
            if (dates[i-1] - dates[i]).days == 1:
                temp += 1
                longest = max(longest, temp)
            else:
                temp = 1
        longest_streak = longest

    return jsonify({
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "last_log_date": dates[0].strftime('%Y-%m-%d')
    })

@app.route('/api/analytics/weekly', methods=['GET'])
@jwt_required()
def get_analytics_weekly():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    today = datetime.utcnow().date()
    week_ago = today - timedelta(days=7)
    two_weeks_ago = today - timedelta(days=14)
    
    logs = DailyLog.query.filter_by(user_id=user_id).order_by(DailyLog.date.desc()).all()
    this_week = []
    last_week = []
    
    # Simple list collection depending on date string logic
    weekly_trends = [] # For bottom section bar chart
    
    for l in logs:
        ldate = datetime.strptime(l.date, '%Y-%m-%d').date()
        if week_ago < ldate <= today:
            this_week.append(l)
        elif two_weeks_ago < ldate <= week_ago:
            last_week.append(l)
            
    # For bottom sections 7 bar chart
    for i in range(6, -1, -1):
        target = today - timedelta(days=i)
        target_str = target.strftime('%Y-%m-%d')
        found = next((x for x in this_week if x.date == target_str), None)
        weekly_trends.append({
            "date": target_str,
            "steps": found.steps if found else 0,
            "sleepHours": found.sleep_hours if found else 0.0,
            "calories": found.calories_burned if found else 0
        })

    m1 = calculate_health_metrics(this_week, user)
    m2 = calculate_health_metrics(last_week, user)
    
    def calc_change(curr, prev):
        if prev == 0: return 0
        return round(((curr - prev) / prev) * 100, 1)

    return jsonify({
        "this_week": m1,
        "last_week": m2,
        "changes": {
            "steps": calc_change(m1['AvgSteps'], m2['AvgSteps']),
            "sleep": calc_change(m1['AvgSleep'], m2['AvgSleep']),
            "calories": calc_change(m1['AvgCalories'], m2['AvgCalories']),
            "score": calc_change(m1['HealthScore'], m2['HealthScore'])
        },
        "weekly_trends": weekly_trends
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
