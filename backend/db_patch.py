import sqlite3

def upgrade_db():
    conn = sqlite3.connect('d:/rtrp_lifestyle_analytic/backend/instance/database.db')
    cursor = conn.cursor()
    
    try:
        cursor.execute("ALTER TABLE daily_log ADD COLUMN avg_heart_rate INTEGER DEFAULT 0")
        print("Successfully added avg_heart_rate")
    except Exception as e:
        print("Notice on avg_heart_rate:", e)
        
    try:
        cursor.execute("ALTER TABLE daily_log ADD COLUMN active_minutes INTEGER DEFAULT 0")
        print("Successfully added active_minutes")
    except Exception as e:
        print("Notice on active_minutes:", e)
        
    conn.commit()
    conn.close()

if __name__ == "__main__":
    upgrade_db()
