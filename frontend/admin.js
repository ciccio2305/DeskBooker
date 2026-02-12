const API_BASE_URL = 'http://localhost:5000/api';

let currentUser = null;

// DOM Elements
const userNameDisplay = document.getElementById('userNameDisplay');
const logoutBtn = document.getElementById('logoutBtn');
const pendingUsersList = document.getElementById('pendingUsersList');
const desksList = document.getElementById('desksList');
const createDeskBtn = document.getElementById('createDeskBtn');
const deskModal = document.getElementById('deskModal');
const deskForm = document.getElementById('deskForm');
const messageModal = document.getElementById('messageModal');
const modalMessage = document.getElementById('modalMessage');
const closeButtons = document.querySelectorAll('.close');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuthAndInit();
});

// Check authentication and initialize
async function checkAuthAndInit() {
    try {
        const response = await fetch(`${API_BASE_URL}/whoami`, {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        if (data.error || !data.is_admin) {
            // Not authenticated or not admin, redirect to login
            window.location.href = 'login.html';
            return;
        }
        
        // User is authenticated and is admin
        currentUser = data;
        userNameDisplay.textContent = `Ciao, ${data.name}`;
        loadPendingUsers();
        loadDesks();
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = 'login.html';
    }
}

// Logout function
async function logout() {
    try {
        await fetch(`${API_BASE_URL}/logout`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = 'login.html';
    }
}

// API Functions
async function fetchAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (response.status === 401 || response.status === 403) {
            window.location.href = 'login.html';
            return;
        }
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Errore nella richiesta');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        showMessage(`Errore: ${error.message}`, 'error');
        throw error;
    }
}

// Load pending users
async function loadPendingUsers() {
    try {
        const users = await fetchAPI('/admin/pending-users');
        displayPendingUsers(users);
    } catch (error) {
        console.error('Error loading pending users:', error);
    }
}

// Display pending users
function displayPendingUsers(users) {
    pendingUsersList.innerHTML = '';
    
    if (users.length === 0) {
        pendingUsersList.innerHTML = '<div class="empty-state"><p>Nessun utente in attesa di approvazione</p></div>';
        return;
    }
    
    users.forEach(user => {
        const userItem = document.createElement('div');
        userItem.className = 'pending-user-item';
        
        const createdDate = formatDateTime(user.created_at);
        
        userItem.innerHTML = `
            <div class="user-info-item">
                <h3>${user.name}</h3>
                <p><strong>Username:</strong> ${user.username}</p>
                <p><strong>Registrato il:</strong> ${createdDate}</p>
            </div>
            <div class="action-buttons">
                <button class="btn-approve" onclick="approveUser(${user.id})">Approva</button>
                <button class="btn-reject" onclick="rejectUser(${user.id})">Rifiuta</button>
            </div>
        `;
        
        pendingUsersList.appendChild(userItem);
    });
}

// Approve user
async function approveUser(userId) {
    if (!confirm('Sei sicuro di voler approvare questo utente?')) {
        return;
    }
    
    try {
        await fetchAPI(`/admin/approve-user/${userId}`, {
            method: 'POST'
        });
        showMessage('Utente approvato con successo!', 'success');
        loadPendingUsers();
    } catch (error) {
        console.error('Error approving user:', error);
    }
}

// Reject user
async function rejectUser(userId) {
    if (!confirm('Sei sicuro di voler rifiutare questo utente? L\'utente verrà eliminato.')) {
        return;
    }
    
    try {
        await fetchAPI(`/admin/reject-user/${userId}`, {
            method: 'POST'
        });
        showMessage('Utente rifiutato ed eliminato', 'success');
        loadPendingUsers();
    } catch (error) {
        console.error('Error rejecting user:', error);
    }
}

// Load desks
async function loadDesks() {
    try {
        const desks = await fetchAPI('/desks');
        displayDesks(desks);
    } catch (error) {
        console.error('Error loading desks:', error);
    }
}

// Display desks
function displayDesks(desks) {
    desksList.innerHTML = '';
    
    if (desks.length === 0) {
        desksList.innerHTML = '<div class="empty-state"><p>Nessuna scrivania disponibile</p></div>';
        return;
    }
    
    desks.forEach(desk => {
        const deskItem = document.createElement('div');
        deskItem.className = 'desk-item';
        
        deskItem.innerHTML = `
            <div class="desk-info-item">
                <h3>${desk.name}</h3>
                ${desk.location ? `<p><strong>Posizione:</strong> ${desk.location}</p>` : ''}
                <p><strong>Stato:</strong> ${desk.is_active ? 'Attiva' : 'Inattiva'}</p>
            </div>
            <div class="action-buttons">
                <button class="btn-delete-desk" onclick="deleteDesk(${desk.id})">Elimina</button>
            </div>
        `;
        
        desksList.appendChild(deskItem);
    });
}

// Delete desk
async function deleteDesk(deskId) {
    if (!confirm('Sei sicuro di voler eliminare questa scrivania? Tutte le prenotazioni associate verranno eliminate.')) {
        return;
    }
    
    try {
        // Per ora non abbiamo endpoint DELETE per desk, possiamo aggiungerlo o disattivarlo
        showMessage('Funzionalità di eliminazione desk da implementare', 'info');
    } catch (error) {
        console.error('Error deleting desk:', error);
    }
}

// Modal functions
createDeskBtn.addEventListener('click', () => {
    deskModal.style.display = 'block';
});

closeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        if (e.target.closest('.modal-content')) {
            e.target.closest('.modal').style.display = 'none';
        }
    });
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});

// Create desk form
deskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('deskName').value.trim();
    const location = document.getElementById('deskLocation').value.trim();
    
    if (!name) {
        showMessage('Il nome della scrivania è obbligatorio', 'error');
        return;
    }
    
    try {
        await fetchAPI('/desks', {
            method: 'POST',
            body: JSON.stringify({
                name: name,
                location: location
            })
        });
        
        showMessage('Scrivania creata con successo!', 'success');
        deskForm.reset();
        deskModal.style.display = 'none';
        loadDesks();
    } catch (error) {
        console.error('Error creating desk:', error);
    }
});

// Utility functions
function formatDateTime(dateTimeString) {
    const date = new Date(dateTimeString);
    return date.toLocaleString('it-IT', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showMessage(message, type = 'info') {
    modalMessage.textContent = message;
    modalMessage.style.color = type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#333';
    messageModal.style.display = 'block';
    
    if (type === 'success') {
        setTimeout(() => {
            messageModal.style.display = 'none';
        }, 3000);
    }
}

// Make functions available globally
window.approveUser = approveUser;
window.rejectUser = rejectUser;
window.deleteDesk = deleteDesk;

if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
}
