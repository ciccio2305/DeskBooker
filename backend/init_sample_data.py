"""
Script per popolare il database con dati di esempio
Esegui questo script dopo il primo avvio dell'app per avere scrivanie di test
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'desk_booking.db')

def init_sample_data():
    """Aggiunge scrivanie di esempio al database"""
    if not os.path.exists(DB_PATH):
        print("Errore: Il database non esiste. Avvia prima l'app Flask per crearlo.")
        return False
    
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    
    # Verifica se ci sono già scrivanie
    cur.execute("SELECT COUNT(*) FROM desks")
    count = cur.fetchone()[0]
    
    if count > 0:
        print(f"Il database contiene già {count} scrivanie.")
        response = input("Vuoi aggiungere comunque le scrivanie di esempio? (s/n): ")
        if response.lower() != 's':
            conn.close()
            return False
    
    # Scrivanie di esempio
    sample_desks = [
        ("Scrivania 1", "Piano 1 - Area A"),
        ("Scrivania 2", "Piano 1 - Area A"),
        ("Scrivania 3", "Piano 1 - Area B"),
        ("Scrivania 4", "Piano 1 - Area B"),
        ("Scrivania 5", "Piano 2 - Area C"),
        ("Scrivania 6", "Piano 2 - Area C"),
        ("Scrivania 7", "Piano 2 - Area D"),
        ("Scrivania 8", "Piano 2 - Area D"),
    ]
    
    try:
        for name, location in sample_desks:
            cur.execute(
                "INSERT OR IGNORE INTO desks (name, location) VALUES (?, ?)",
                (name, location)
            )
        
        conn.commit()
        print(f"✅ Aggiunte {len(sample_desks)} scrivanie di esempio!")
        print("\nScrivanie create:")
        for name, location in sample_desks:
            print(f"  - {name} ({location})")
        
        conn.close()
        return True
    except sqlite3.Error as e:
        print(f"Errore durante l'inserimento: {e}")
        conn.rollback()
        conn.close()
        return False

if __name__ == '__main__':
    print("=" * 50)
    print("Inizializzazione dati di esempio")
    print("=" * 50)
    init_sample_data()
