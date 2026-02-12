# 🏢 Sistema di Prenotazione Scrivanie

Web application per la gestione delle prenotazioni delle scrivanie in ufficio.

## 🛠️ Stack Tecnologico

- **Backend**: Python 3.x con Flask
- **Database**: SQLite (locale per test) / PostgreSQL (per produzione con K8s o DB hostato)
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)

## 📋 Prerequisiti

- Python 3.8 o superiore
- pip (Python package manager)

**Nota**: Per ora viene usato SQLite (incluso in Python) per i test locali. Per produzione puoi configurare PostgreSQL su K8s o un DB hostato.

## 🚀 Installazione

### 1. Clona o scarica il progetto

### 2. Configura il Backend

```bash
cd backend
pip install -r requirements.txt
```

**Nota**: Il database SQLite viene creato automaticamente al primo avvio nella cartella `backend` come `desk_booking.db`. Non è necessaria alcuna configurazione aggiuntiva per i test locali.

### 3. Avvia il Backend

```bash
cd backend
python app.py
```

Il server Flask sarà disponibile su `http://localhost:5000`

**Nota**: Il database SQLite verrà creato automaticamente nella cartella `backend` come `desk_booking.db`.

### 4. (Opzionale) Popola il database con scrivanie di esempio

Dopo il primo avvio, puoi aggiungere scrivanie di esempio:

```bash
cd backend
python init_sample_data.py
```

Questo aggiungerà 8 scrivanie di esempio per iniziare a testare l'applicazione.

### 5. Apri il Frontend

Apri il file `frontend/index.html` nel tuo browser preferito.

**Nota**: Per evitare problemi CORS durante lo sviluppo, puoi anche servire il frontend con un semplice server HTTP:

```bash
# Con Python 3
cd frontend
python -m http.server 8000

# Oppure con Node.js (se installato)
npx http-server -p 8000
```

Poi apri `http://localhost:8000` nel browser.

## 📖 Funzionalità

- ✅ Visualizzazione disponibilità scrivanie per data
- ✅ Prenotazione scrivania con nome utente e data
- ✅ Visualizzazione tutte le prenotazioni
- ✅ Cancellazione prenotazioni
- ✅ Filtro prenotazioni per nome utente
- ✅ Interfaccia utente moderna e responsive

## 🗄️ Struttura Database

### Tabella `desks`
- `id`: ID univoco della scrivania
- `name`: Nome della scrivania (univoco)
- `location`: Posizione/area della scrivania
- `is_active`: Stato attivo/inattivo
- `created_at`: Data di creazione

### Tabella `bookings`
- `id`: ID univoco della prenotazione
- `desk_id`: Riferimento alla scrivania
- `user_name`: Nome dell'utente che prenota
- `booking_date`: Data della prenotazione
- `created_at`: Data di creazione della prenotazione

## 🔌 API Endpoints

- `GET /api/desks` - Ottieni tutte le scrivanie
- `POST /api/desks` - Crea una nuova scrivania
- `GET /api/bookings` - Ottieni tutte le prenotazioni (opzionale: `?date=YYYY-MM-DD`)
- `POST /api/bookings` - Crea una nuova prenotazione
- `DELETE /api/bookings/<id>` - Cancella una prenotazione
- `GET /api/availability?date=YYYY-MM-DD` - Verifica disponibilità per una data

## 📝 Esempio di Utilizzo API

### Creare una scrivania
```bash
curl -X POST http://localhost:5000/api/desks \
  -H "Content-Type: application/json" \
  -d '{"name": "Scrivania 1", "location": "Piano 1 - Area A"}'
```

### Creare una prenotazione
```bash
curl -X POST http://localhost:5000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "desk_id": 1,
    "user_name": "Mario Rossi",
    "booking_date": "2026-02-15"
  }'
```

## 🎨 Personalizzazione

Puoi personalizzare:
- Colori e stili modificando `frontend/styles.css`
- Comportamento dell'app modificando `frontend/app.js`
- Logica backend modificando `backend/app.py`

## 📝 Note

- Le prenotazioni non possono essere fatte per date passate
- Una scrivania può essere prenotata solo una volta per data
- Il database SQLite viene creato e inizializzato automaticamente al primo avvio del backend
- Il file `desk_booking.db` viene salvato nella cartella `backend`

## 🔄 Migrazione a PostgreSQL (per produzione)

Per usare PostgreSQL invece di SQLite (ad esempio su K8s o DB hostato):

1. Installa `psycopg2-binary`: `pip install psycopg2-binary`
2. Aggiungi `python-dotenv` alle dipendenze se necessario
3. Modifica `backend/app.py` per usare PostgreSQL invece di SQLite
4. Configura le variabili d'ambiente per la connessione al database

## 🐛 Troubleshooting

**Errore di connessione al database**: Per SQLite locale, verifica che la cartella `backend` abbia i permessi di scrittura per creare il file `desk_booking.db`.

**Errore CORS**: Assicurati che il frontend sia servito da un server HTTP (non solo aperto come file) o configura CORS nel backend.

**Porta già in uso**: Cambia la porta nel file `app.py` (riga finale) se la porta 5000 è già occupata.

## 📄 Licenza

Questo progetto è fornito come esempio per uso interno.
