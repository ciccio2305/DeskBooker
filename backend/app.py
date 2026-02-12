from flask import Flask, request, jsonify, session
from flask_cors import CORS
from datetime import datetime, date
import sqlite3
import os
import hashlib
from functools import wraps

app = Flask(__name__)
app.secret_key = os.urandom(24)  # Secret key per le sessioni

# CORS con supporto per credenziali (cookies)
CORS(app, supports_credentials=True, origins=['http://localhost:8000', 'http://127.0.0.1:8000'])

# Database configuration - SQLite per test locale
DB_PATH = os.path.join(os.path.dirname(__file__), 'desk_booking.db')

def get_db_connection():
    """Create and return a database connection"""
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row  # Permette di accedere alle colonne come dizionario
        return conn
    except sqlite3.Error as e:
        print(f"Error connecting to database: {e}")
        return None

def init_db():
    """Initialize database tables"""
    conn = get_db_connection()
    if not conn:
        return False
    
    try:
        cur = conn.cursor()
        
        # Enable foreign keys
        cur.execute("PRAGMA foreign_keys = ON")
        
        # Create desks table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS desks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(100) NOT NULL UNIQUE,
                location VARCHAR(200),
                is_active BOOLEAN DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Create users table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(100) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                name VARCHAR(100) NOT NULL,
                status VARCHAR(20) DEFAULT 'pending',
                is_admin BOOLEAN DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Create bookings table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                desk_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                user_name VARCHAR(100) NOT NULL,
                booking_date DATE NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (desk_id) REFERENCES desks(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE(desk_id, booking_date)
            )
        """)
        
        conn.commit()
        cur.close()
        conn.close()
        return True
    except sqlite3.Error as e:
        print(f"Error initializing database: {e}")
        conn.rollback()
        conn.close()
        return False

# Authentication helper functions
def hash_password(password):
    """Hash a password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password, password_hash):
    """Verify a password against a hash"""
    return hash_password(password) == password_hash

def login_required(f):
    """Decorator per proteggere gli endpoint che richiedono autenticazione"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Authentication required'}), 401
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    """Decorator per proteggere gli endpoint che richiedono privilegi admin"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Authentication required'}), 401
        if not session.get('is_admin', False):
            return jsonify({'error': 'Admin privileges required'}), 403
        return f(*args, **kwargs)
    return decorated_function

# Authentication Routes
@app.route('/api/login', methods=['POST'])
def login():
    """Login endpoint"""
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM users WHERE username = ?", (username,))
        user = cur.fetchone()
        
        if not user:
            cur.close()
            conn.close()
            return jsonify({'error': 'Invalid username or password'}), 401
        
        user_dict = dict(user)
        
        if not verify_password(password, user_dict['password_hash']):
            cur.close()
            conn.close()
            return jsonify({'error': 'Invalid username or password'}), 401
        
        # Verifica che l'utente sia approvato
        if user_dict['status'] != 'approved':
            cur.close()
            conn.close()
            return jsonify({'error': 'Account pending approval. Please wait for admin approval.'}), 403
        
        # Crea sessione
        session['user_id'] = user_dict['id']
        session['username'] = user_dict['username']
        session['user_name'] = user_dict['name']
        session['is_admin'] = bool(user_dict['is_admin'])
        
        cur.close()
        conn.close()
        return jsonify({
            'message': 'Logged in successfully',
            'user': {
                'id': user_dict['id'],
                'username': user_dict['username'],
                'name': user_dict['name'],
                'is_admin': bool(user_dict['is_admin'])
            }
        }), 200
    except sqlite3.Error as e:
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/logout', methods=['POST'])
def logout():
    """Logout endpoint"""
    session.clear()
    return jsonify({'message': 'Logged out successfully'}), 200

@app.route('/api/whoami', methods=['GET'])
def whoami():
    """Get current user info"""
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    return jsonify({
        'id': session['user_id'],
        'username': session.get('username'),
        'name': session['user_name'],
        'is_admin': session.get('is_admin', False)
    }), 200

@app.route('/api/register', methods=['POST'])
def register():
    """Register a new user - creates account in pending status"""
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    name = data.get('name')
    
    if not all([username, password, name]):
        return jsonify({'error': 'Username, password, and name are required'}), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        password_hash = hash_password(password)
        cur.execute(
            "INSERT INTO users (username, password_hash, name, status) VALUES (?, ?, ?, 'pending')",
            (username, password_hash, name)
        )
        user_id = cur.lastrowid
        cur.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        user = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        
        return jsonify({
            'message': 'Registration successful. Your account is pending approval.',
            'user': {
                'id': dict(user)['id'],
                'username': dict(user)['username'],
                'name': dict(user)['name'],
                'status': dict(user)['status']
            }
        }), 201
    except sqlite3.IntegrityError:
        conn.rollback()
        conn.close()
        return jsonify({'error': 'Username already exists'}), 400
    except sqlite3.Error as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

# Admin Routes
@app.route('/api/admin/pending-users', methods=['GET'])
@admin_required
def get_pending_users():
    """Get all pending users (admin only)"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, username, name, status, created_at FROM users WHERE status = 'pending' ORDER BY created_at")
        users = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify([dict(user) for user in users]), 200
    except sqlite3.Error as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/approve-user/<int:user_id>', methods=['POST'])
@admin_required
def approve_user(user_id):
    """Approve a pending user (admin only)"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute("UPDATE users SET status = 'approved' WHERE id = ?", (user_id,))
        if cur.rowcount == 0:
            cur.close()
            conn.close()
            return jsonify({'error': 'User not found'}), 404
        
        cur.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        user = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({
            'message': 'User approved successfully',
            'user': dict(user)
        }), 200
    except sqlite3.Error as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/reject-user/<int:user_id>', methods=['POST'])
@admin_required
def reject_user(user_id):
    """Reject/delete a pending user (admin only)"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute("DELETE FROM users WHERE id = ? AND status = 'pending'", (user_id,))
        if cur.rowcount == 0:
            cur.close()
            conn.close()
            return jsonify({'error': 'User not found or cannot be deleted'}), 404
        
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({'message': 'User rejected and deleted successfully'}), 200
    except sqlite3.Error as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

# API Routes

@app.route('/api/desks', methods=['GET'])
@login_required
def get_desks():
    """Get all desks"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM desks WHERE is_active = 1 ORDER BY name")
        desks = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify([dict(desk) for desk in desks]), 200
    except sqlite3.Error as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/desks', methods=['POST'])
@admin_required
def create_desk():
    """Create a new desk"""
    data = request.get_json()
    name = data.get('name')
    location = data.get('location', '')
    
    if not name:
        return jsonify({'error': 'Desk name is required'}), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO desks (name, location) VALUES (?, ?)",
            (name, location)
        )
        desk_id = cur.lastrowid
        cur.execute("SELECT * FROM desks WHERE id = ?", (desk_id,))
        desk = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(dict(desk)), 201
    except sqlite3.IntegrityError:
        conn.rollback()
        conn.close()
        return jsonify({'error': 'Desk name already exists'}), 400
    except sqlite3.Error as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/bookings', methods=['GET'])
@login_required
def get_bookings():
    """Get all bookings, optionally filtered by date"""
    booking_date = request.args.get('date')
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        if booking_date:
            cur.execute("""
                SELECT b.*, d.name as desk_name, d.location as desk_location
                FROM bookings b
                JOIN desks d ON b.desk_id = d.id
                WHERE b.booking_date = ?
                ORDER BY b.booking_date, d.name
            """, (booking_date,))
        else:
            cur.execute("""
                SELECT b.*, d.name as desk_name, d.location as desk_location
                FROM bookings b
                JOIN desks d ON b.desk_id = d.id
                ORDER BY b.booking_date DESC, d.name
            """)
        bookings = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify([dict(booking) for booking in bookings]), 200
    except sqlite3.Error as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/bookings', methods=['POST'])
@login_required
def create_booking():
    """Create a new booking"""
    data = request.get_json()
    desk_id = data.get('desk_id')
    booking_date = data.get('booking_date')
    
    # Usa il nome utente dalla sessione invece che dal body
    user_name = session.get('user_name')
    user_id = session.get('user_id')
    
    if not all([desk_id, booking_date]):
        return jsonify({'error': 'desk_id and booking_date are required'}), 400
    
    # Validate date format
    try:
        datetime.strptime(booking_date, '%Y-%m-%d')
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
    
    # Check if date is in the past
    if datetime.strptime(booking_date, '%Y-%m-%d').date() < date.today():
        return jsonify({'error': 'Cannot book a desk for a past date'}), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        
        # Check if desk exists
        cur.execute("SELECT id FROM desks WHERE id = ? AND is_active = 1", (desk_id,))
        if not cur.fetchone():
            cur.close()
            conn.close()
            return jsonify({'error': 'Desk not found or inactive'}), 404
        
        # Create booking
        cur.execute("""
            INSERT INTO bookings (desk_id, user_id, user_name, booking_date)
            VALUES (?, ?, ?, ?)
        """, (desk_id, user_id, user_name, booking_date))
        booking_id = cur.lastrowid
        cur.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,))
        booking = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify(dict(booking)), 201
    except sqlite3.IntegrityError:
        conn.rollback()
        conn.close()
        return jsonify({'error': 'Desk is already booked for this date'}), 400
    except sqlite3.Error as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/bookings/<int:booking_id>', methods=['DELETE'])
@login_required
def delete_booking(booking_id):
    """Delete a booking"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        # Check if booking exists first
        cur.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,))
        booking = cur.fetchone()
        
        if not booking:
            cur.close()
            conn.close()
            return jsonify({'error': 'Booking not found'}), 404
        
        cur.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({'message': 'Booking deleted successfully'}), 200
    except sqlite3.Error as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/availability', methods=['GET'])
@login_required
def check_availability():
    """Check desk availability for a specific date"""
    check_date = request.args.get('date')
    
    if not check_date:
        return jsonify({'error': 'Date parameter is required'}), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        cur.execute("""
            SELECT d.*, 
                   CASE WHEN b.id IS NOT NULL THEN 0 ELSE 1 END as is_available,
                   b.user_name as booked_by
            FROM desks d
            LEFT JOIN bookings b ON d.id = b.desk_id AND b.booking_date = ?
            WHERE d.is_active = 1
            ORDER BY d.name
        """, (check_date,))
        availability = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify([dict(item) for item in availability]), 200
    except sqlite3.Error as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("Initializing database...")
    if init_db():
        print("Database initialized successfully!")
    else:
        print("Warning: Database initialization failed. Check your connection.")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
