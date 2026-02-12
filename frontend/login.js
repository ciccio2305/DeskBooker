const API_BASE_URL = 'http://localhost:5000/api';

let loading = false;
let errorState = false;
let errorMessage = '';

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});

async function checkAuth() {
    try {
        const response = await fetch(`${API_BASE_URL}/whoami`, {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        if (!data.error) {
            // User is already logged in, redirect to main page
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.log('Not authenticated');
    }
}

async function sendLogin() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        showError('Inserisci username e password');
        return;
    }
    
    loading = true;
    errorState = false;
    loginBlock(loading, errorState, '');
    
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (response.ok && data.message && data.message.includes('Logged')) {
            // Login successful, redirect based on admin status
            if (data.user && data.user.is_admin) {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'index.html';
            }
        } else {
            loading = false;
            errorState = true;
            errorMessage = data.error || 'Errore durante il login';
            loginBlock(loading, errorState, errorMessage);
        }
    } catch (error) {
        loading = false;
        errorState = true;
        errorMessage = 'Errore di connessione. Verifica che il server sia avviato.';
        console.error(error);
        loginBlock(loading, errorState, errorMessage);
    }
}

function loginBlock(loading, errorState, errorMessage) {
    const loader = document.getElementById('loader');
    const cover = document.getElementById('cover');
    const errorBanner = document.getElementsByClassName('errorBanner')[0];
    
    if (loading) {
        loader.style.display = 'block';
        if (!cover) {
            let div = document.createElement('div');
            div.setAttribute('id', 'cover');
            document.getElementsByClassName('login_container')[0].appendChild(div);
        }
    } else {
        loader.style.display = 'none';
        if (cover) {
            cover.remove();
        }
    }
    
    if (errorState && errorMessage) {
        errorBanner.innerHTML = errorMessage;
        errorBanner.style.opacity = 1;
        setTimeout(() => {
            errorBanner.style.opacity = 0;
        }, 5000);
    }
}

function gotoRegister() {
    window.location.href = 'register.html';
}

function gotoHomepage() {
    window.location.href = 'index.html';
}

// Allow Enter key to submit
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('username').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('password').focus();
        }
    });
    
    document.getElementById('password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendLogin();
        }
    });
});
