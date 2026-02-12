"""
Script per creare utenti di esempio nel database
Esegui questo script per creare utenti di test
"""
import sqlite3
import os
import hashlib

DB_PATH = os.path.join(os.path.dirname(__file__), 'desk_booking.db')

def hash_password(password):
    """Hash a password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def init_sample_users():
    """Aggiunge utenti di esempio al database"""
    if not os.path.exists(DB_PATH):
        print("Errore: Il database non esiste. Avvia prima l'app Flask per crearlo.")
        return False
    
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    
    # Verifica se ci sono già utenti
    cur.execute("SELECT COUNT(*) FROM users")
    count = cur.fetchone()[0]
    
    if count > 0:
        print(f"Il database contiene già {count} utenti.")
        response = input("Vuoi aggiungere comunque gli utenti di esempio? (s/n): ")
        if response.lower() != 's':
            conn.close()
            return False
    
    # Utenti di esempio
    # Format: (username, password, name, is_admin, status)
    sample_users = [
        ("admin", "admin123", "Amministratore", True, "approved"),
        ("mario.rossi", "password123", "Mario Rossi", False, "approved"),
        ("luigi.verdi", "password123", "Luigi Verdi", False, "pending"),
    ]
    
    try:
        for username, password, name, is_admin, status in sample_users:
            password_hash = hash_password(password)
            cur.execute(
                "INSERT OR IGNORE INTO users (username, password_hash, name, is_admin, status) VALUES (?, ?, ?, ?, ?)",
                (username, password_hash, name, 1 if is_admin else 0, status)
            )
        
        conn.commit()
        print(f"✅ Aggiunti {len(sample_users)} utenti di esempio!")
        print("\nCredenziali di accesso:")
        print("=" * 50)
        for username, password, name, is_admin, status in sample_users:
            print(f"Username: {username}")
            print(f"Password: {password}")
            print(f"Nome: {name}")
            print(f"Admin: {'Sì' if is_admin else 'No'}")
            print(f"Stato: {status}")
            print("-" * 50)
        
        conn.close()
        return True
    except sqlite3.Error as e:
        print(f"Errore durante l'inserimento: {e}")
        conn.rollback()
        conn.close()
        return False

if __name__ == '__main__':
    print("=" * 50)
    print("Inizializzazione utenti di esempio")
    print("=" * 50)
    init_sample_users()
