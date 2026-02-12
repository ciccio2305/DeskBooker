const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
const datePicker = document.getElementById('datePicker');
const checkAvailabilityBtn = document.getElementById('checkAvailabilityBtn');
const availabilitySection = document.getElementById('availabilitySection');
const desksGrid = document.getElementById('desksGrid');
const bookingForm = document.getElementById('bookingForm');
const bookingDateInput = document.getElementById('bookingDate');
const deskSelect = document.getElementById('deskSelect');
const userFilterInput = document.getElementById('userFilter');
const loadBookingsBtn = document.getElementById('loadBookingsBtn');
const bookingsList = document.getElementById('bookingsList');
const messageModal = document.getElementById('messageModal');
const modalMessage = document.getElementById('modalMessage');
const closeModal = document.querySelector('.close');
const logoutBtn = document.getElementById('logoutBtn');
const userNameDisplay = document.getElementById('userNameDisplay');

// Current user info
let currentUser = null;

// Set today as minimum date
const today = new Date().toISOString().split('T')[0];
datePicker.min = today;
datePicker.value = today;
bookingDateInput.min = today;
bookingDateInput.value = today;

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
        if (data.error) {
            // Not authenticated, redirect to login
            window.location.href = 'login.html';
            return;
        }
        
        // User is authenticated
        currentUser = data;
        userNameDisplay.textContent = `Ciao, ${data.name}`;
        
        // Redirect admin to admin panel
        if (data.is_admin) {
            window.location.href = 'admin.html';
            return;
        }
        
        loadDesks();
        loadBookings();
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
        // Redirect anyway
        window.location.href = 'login.html';
    }
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
}

// Event Listeners
checkAvailabilityBtn.addEventListener('click', checkAvailability);
bookingForm.addEventListener('submit', handleBookingSubmit);
loadBookingsBtn.addEventListener('click', loadBookings);
closeModal.addEventListener('click', () => {
    messageModal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === messageModal) {
        messageModal.style.display = 'none';
    }
});

// Sync date pickers
datePicker.addEventListener('change', (e) => {
    bookingDateInput.value = e.target.value;
});

bookingDateInput.addEventListener('change', (e) => {
    datePicker.value = e.target.value;
});

// API Functions
async function fetchAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            credentials: 'include', // Include cookies for session
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        // If unauthorized, redirect to login
        if (response.status === 401) {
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
        if (error.message.includes('401') || error.message.includes('Authentication')) {
            window.location.href = 'login.html';
            return;
        }
        showMessage(`Errore: ${error.message}`, 'error');
        throw error;
    }
}

async function loadDesks() {
    try {
        const desks = await fetchAPI('/desks');
        populateDeskSelect(desks);
    } catch (error) {
        console.error('Error loading desks:', error);
    }
}

async function checkAvailability() {
    const selectedDate = datePicker.value;
    
    if (!selectedDate) {
        showMessage('Seleziona una data', 'error');
        return;
    }
    
    try {
        const availability = await fetchAPI(`/availability?date=${selectedDate}`);
        displayAvailability(availability, selectedDate);
        availabilitySection.style.display = 'block';
    } catch (error) {
        console.error('Error checking availability:', error);
    }
}

async function handleBookingSubmit(e) {
    e.preventDefault();
    
    const booking_date = bookingDateInput.value;
    const desk_id = parseInt(deskSelect.value);
    
    if (!booking_date || !desk_id) {
        showMessage('Compila tutti i campi', 'error');
        return;
    }
    
    try {
        await fetchAPI('/bookings', {
            method: 'POST',
            body: JSON.stringify({
                booking_date,
                desk_id
            })
        });
        
        showMessage('Prenotazione creata con successo!', 'success');
        bookingForm.reset();
        bookingDateInput.value = today;
        datePicker.value = today;
        loadDesks();
        loadBookings();
        
        // Refresh availability if section is visible
        if (availabilitySection.style.display !== 'none') {
            checkAvailability();
        }
    } catch (error) {
        console.error('Error creating booking:', error);
    }
}

async function loadBookings() {
    try {
        const bookings = await fetchAPI('/bookings');
        displayBookings(bookings);
    } catch (error) {
        console.error('Error loading bookings:', error);
    }
}

async function deleteBooking(bookingId) {
    if (!confirm('Sei sicuro di voler cancellare questa prenotazione?')) {
        return;
    }
    
    try {
        await fetchAPI(`/bookings/${bookingId}`, {
            method: 'DELETE'
        });
        
        showMessage('Prenotazione cancellata con successo!', 'success');
        loadBookings();
        
        // Refresh availability if section is visible
        if (availabilitySection.style.display !== 'none') {
            checkAvailability();
        }
    } catch (error) {
        console.error('Error deleting booking:', error);
    }
}

// Display Functions
function populateDeskSelect(desks) {
    deskSelect.innerHTML = '<option value="">Seleziona una scrivania</option>';
    desks.forEach(desk => {
        const option = document.createElement('option');
        option.value = desk.id;
        option.textContent = `${desk.name}${desk.location ? ` - ${desk.location}` : ''}`;
        deskSelect.appendChild(option);
    });
}

function displayAvailability(availability, selectedDate) {
    desksGrid.innerHTML = '';
    
    if (availability.length === 0) {
        desksGrid.innerHTML = '<div class="empty-state"><p>Nessuna scrivania disponibile</p></div>';
        return;
    }
    
    const formattedDate = formatDate(selectedDate);
    
    availability.forEach(item => {
        const deskCard = document.createElement('div');
        deskCard.className = `desk-card ${item.is_available ? 'available' : 'booked'}`;
        
        deskCard.innerHTML = `
            <h3>${item.name}</h3>
            ${item.location ? `<p><strong>Posizione:</strong> ${item.location}</p>` : ''}
            <p><strong>Data:</strong> ${formattedDate}</p>
            <div class="desk-status ${item.is_available ? 'status-available' : 'status-booked'}">
                ${item.is_available ? '✓ Disponibile' : `✗ Prenotata da ${item.booked_by}`}
            </div>
        `;
        
        desksGrid.appendChild(deskCard);
    });
}

function displayBookings(bookings) {
    bookingsList.innerHTML = '';
    
    const userFilter = userFilterInput.value.toLowerCase().trim();
    const filteredBookings = userFilter 
        ? bookings.filter(b => b.user_name.toLowerCase().includes(userFilter))
        : bookings;
    
    if (filteredBookings.length === 0) {
        bookingsList.innerHTML = '<div class="empty-state"><p>Nessuna prenotazione trovata</p></div>';
        return;
    }
    
    filteredBookings.forEach(booking => {
        const bookingItem = document.createElement('div');
        bookingItem.className = 'booking-item';
        
        const formattedDate = formatDate(booking.booking_date);
        const createdDate = formatDateTime(booking.created_at);
        
        bookingItem.innerHTML = `
            <div class="booking-item-info">
                <h3>${booking.desk_name}</h3>
                ${booking.desk_location ? `<p><strong>Posizione:</strong> ${booking.desk_location}</p>` : ''}
                <p class="booking-date"><strong>Data:</strong> ${formattedDate}</p>
                <p><strong>Prenotato da:</strong> ${booking.user_name}</p>
                <p><strong>Prenotato il:</strong> ${createdDate}</p>
            </div>
            <button class="btn btn-danger" onclick="deleteBooking(${booking.id})">
                Cancella
            </button>
        `;
        
        bookingsList.appendChild(bookingItem);
    });
}

function formatDate(dateString) {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString('it-IT', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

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
    
    // Auto close after 3 seconds for success messages
    if (type === 'success') {
        setTimeout(() => {
            messageModal.style.display = 'none';
        }, 3000);
    }
}

// Make deleteBooking available globally
window.deleteBooking = deleteBooking;
