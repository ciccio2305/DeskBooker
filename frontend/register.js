const API_BASE_URL = 'http://localhost:5000/api';

let loading = false;
let errorState = false;
let errorMessage = '';

function sendRegister() {
    const name = document.getElementById('name').value.trim();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    if (!name || !username || !password) {
        showError('Compila tutti i campi');
        return;
    }
    
    if (password.length < 6) {
        showError('La password deve essere di almeno 6 caratteri');
        return;
    }
    
    loading = true;
    errorState = false;
    loginBlock(loading, errorState, '');
    
    try {
        fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                username: username,
                password: password
            })
        })
        .then(response => response.json())
        .then(data => {
            loading = false;
            if (data.message && data.message.includes('successful')) {
                alert('Registrazione completata! Il tuo account è in attesa di approvazione da parte dell\'amministratore.');
                window.location.href = 'login.html';
            } else {
                errorState = true;
                errorMessage = data.error || 'Errore durante la registrazione';
                loginBlock(loading, errorState, errorMessage);
            }
        })
        .catch(error => {
            loading = false;
            errorState = true;
            errorMessage = 'Errore di connessione. Verifica che il server sia avviato.';
            console.error(error);
            loginBlock(loading, errorState, errorMessage);
        });
    } catch (error) {
        loading = false;
        errorState = true;
        errorMessage = 'Errore durante la registrazione';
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

function showError(message) {
    const errorBanner = document.getElementsByClassName('errorBanner')[0];
    errorBanner.innerHTML = message;
    errorBanner.style.opacity = 1;
    setTimeout(() => {
        errorBanner.style.opacity = 0;
    }, 5000);
}

function gotoLogin() {
    window.location.href = 'login.html';
}
