const API_BASE_URL = 'http://localhost:5000/api';
const TOKEN_STORAGE_KEY = 'campusOrbitToken';
const USER_STORAGE_KEY = 'campusOrbitUser';

document.addEventListener('DOMContentLoaded', () => {
    const carousel = document.getElementById('eventCarousel');
    const eventStatus = document.getElementById('eventStatus');
    const categoryButtons = document.querySelectorAll('.category-card[data-category]');
    const featuredTitle = document.querySelector('.featured-header h2');
    const createEventButton = document.getElementById('createEventButton');
    const loginButton = document.getElementById('loginButton');
    const myEventsLink = document.getElementById('myEventsLink');
    const exploreLink = document.querySelector('.nav-links a');

    const createModal = document.getElementById('createEventModal');
    const createForm = document.getElementById('createEventForm');
    const createStatus = document.getElementById('createEventStatus');
    const titleInput = document.getElementById('eventTitle');
    const clubInput = document.getElementById('clubName');
    const posterFileInput = document.getElementById('posterFileInput');
    const posterUrlInput = document.getElementById('posterUrlInput');
    const posterPreviewBox = document.getElementById('posterPreviewBox');
    const posterPreviewImg = document.getElementById('posterPreviewImg');
    const removePosterButton = document.getElementById('removePosterBtn');
    const categoryInput = document.getElementById('eventCategory');
    const priceTypeInput = document.getElementById('eventPriceType');
    const priceInput = document.getElementById('eventPrice');
    const modeInput = document.getElementById('eventMode');
    const dateInput = document.getElementById('eventDate');
    const venueInput = document.getElementById('eventVenue');

    const authModal = document.getElementById('authModal');
    const authForm = document.getElementById('authForm');
    const authTitle = document.getElementById('authTitle');
    const authDescription = document.getElementById('authDescription');
    const authName = document.getElementById('authName');
    const authEmail = document.getElementById('authEmail');
    const authPassword = document.getElementById('authPassword');
    const authStatus = document.getElementById('authStatus');
    const authSubmitButton = document.getElementById('authSubmitButton');
    const authModeButton = document.getElementById('authModeButton');

    const state = {
        user: readStoredUser(),
        events: [],
        view: 'all',
        category: '',
        authMode: 'login',
        uploadedPoster: ''
    };

    function readStoredUser() {
        try {
            const user = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || 'null');
            return user && user.id && user.role ? user : null;
        } catch {
            localStorage.removeItem(USER_STORAGE_KEY);
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            return null;
        }
    }

    function setSession(session) {
        localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
        state.user = session.user;
        updateLoginButton();
    }

    function clearSession() {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        state.user = null;
        updateLoginButton();
    }

    async function apiRequest(path, options) {
        const requestOptions = options || {};
        const headers = { ...requestOptions.headers };
        const token = localStorage.getItem(TOKEN_STORAGE_KEY);

        if (requestOptions.body) headers['Content-Type'] = 'application/json';
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...requestOptions,
            headers
        });
        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401 && token) clearSession();
            throw new Error(data.message || 'The server request failed.');
        }
        return data;
    }

    function setEventStatus(message) {
        if (!eventStatus) return;
        eventStatus.textContent = message;
        eventStatus.hidden = false;
    }

    function makeTag(text, className) {
        const tag = document.createElement('span');
        tag.className = `tag ${className}`;
        tag.textContent = text;
        return tag;
    }

    function formatEventDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'Date to be announced';
        return date.toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        });
    }

    function formatPrice(value) {
        const price = Number(value);
        if (!Number.isFinite(price) || price <= 0) return 'FREE';
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 2,
            minimumFractionDigits: 0
        }).format(price);
    }

    function createEventCard(event) {
        const card = document.createElement('article');
        card.className = 'event-card';

        const poster = document.createElement('img');
        poster.className = 'event-poster';
        poster.src = event.poster_url;
        poster.alt = `${event.title} poster`;
        poster.loading = 'lazy';

        const details = document.createElement('div');
        details.className = 'event-details';

        const tags = document.createElement('div');
        tags.className = 'tags-row';
        tags.append(
            makeTag(formatPrice(event.price), Number(event.price) > 0 ? 'tag-paid' : 'tag-free'),
            makeTag(event.mode.toUpperCase(), event.mode === 'Online' ? 'tag-online' : 'tag-offline'),
            makeTag(event.category, 'tag-category')
        );

        const title = document.createElement('h3');
        title.className = 'event-title';
        title.textContent = event.title;

        const organizer = document.createElement('p');
        organizer.className = 'event-club';
        organizer.textContent = `By ${event.organizer}`;

        const info = document.createElement('div');
        info.className = 'event-info';

        const date = document.createElement('span');
        date.textContent = `📅 ${formatEventDate(event.event_date)}`;

        const venue = document.createElement('span');
        venue.textContent = `📍 ${event.venue}`;
        info.append(date, venue);

        const registerButton = document.createElement('button');
        registerButton.className = 'btn-register';
        registerButton.type = 'button';
        registerButton.dataset.eventId = event.id;
        registerButton.textContent = state.view === 'my-events' ? 'Registered' : 'Register Now';
        registerButton.disabled = state.view === 'my-events';

        details.append(tags, title, organizer, info, registerButton);
        card.append(poster, details);
        return card;
    }

    function renderEvents() {
        if (!carousel) return;
        carousel.replaceChildren();

        const visibleEvents = state.category
            ? state.events.filter((event) => event.category === state.category)
            : state.events;

        if (visibleEvents.length === 0) {
            const message = document.createElement('p');
            message.className = 'event-status';
            message.textContent = state.category
                ? `No events found in ${state.category}.`
                : state.view === 'my-events'
                    ? 'You have not registered for any events yet.'
                    : 'No events are available yet.';
            carousel.append(message);
            return;
        }

        visibleEvents.forEach((event) => carousel.append(createEventCard(event)));
    }

    function updateCategoryButtons() {
        categoryButtons.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.category === state.category));
        });
    }

    function updateLoginButton() {
        if (!loginButton) return;
        loginButton.textContent = state.user ? 'Log out' : 'Login';
        loginButton.setAttribute('aria-label', state.user ? 'Log out of CampusOrbit' : 'Log in to CampusOrbit');
    }

    function showViewTitle() {
        if (featuredTitle) {
            featuredTitle.textContent = state.view === 'my-events' ? 'My Events' : 'Featured Events';
        }
    }

    async function loadEvents() {
        state.view = 'all';
        showViewTitle();
        setEventStatus('Loading events...');

        try {
            const query = state.category ? `?category=${encodeURIComponent(state.category)}` : '';
            state.events = await apiRequest(`/events${query}`);
            renderEvents();
        } catch (error) {
            setEventStatus(`Could not load events: ${error.message}`);
        }
    }

    async function loadMyEvents() {
        if (!state.user) {
            openAuthModal('login', 'Log in to see the events you have registered for.');
            return;
        }

        state.view = 'my-events';
        showViewTitle();
        setEventStatus('Loading your events...');
        try {
            state.events = await apiRequest(`/users/${state.user.id}/events`);
            renderEvents();
        } catch (error) {
            setEventStatus(`Could not load your events: ${error.message}`);
        }
    }

    function openAuthModal(mode, message) {
        if (!authModal) return;
        state.authMode = mode;
        const isRegister = mode === 'register';
        authTitle.textContent = isRegister ? 'Create a student account' : 'Log in to CampusOrbit';
        authDescription.textContent = isRegister
            ? 'Create an account to register for campus events.'
            : 'Use your account to register for events.';
        authName.hidden = !isRegister;
        authName.required = isRegister;
        authPassword.autocomplete = isRegister ? 'new-password' : 'current-password';
        authSubmitButton.textContent = isRegister ? 'Create account' : 'Log in';
        authModeButton.textContent = isRegister
            ? 'Already have an account? Log in'
            : 'New here? Create a student account';
        authStatus.textContent = message || '';
        authModal.style.display = 'flex';
        authModal.setAttribute('aria-hidden', 'false');
        if (isRegister) authName.focus();
        else authEmail.focus();
    }

    function closeAuthModal() {
        if (!authModal) return;
        authModal.style.display = 'none';
        authModal.setAttribute('aria-hidden', 'true');
        authStatus.textContent = '';
        authForm.reset();
    }

    function openCreateEventModal() {
        if (!state.user) {
            openAuthModal('login', 'Log in with an organizer account to create an event.');
            return;
        }
        if (state.user.role !== 'organizer') {
            window.alert('Only organizer accounts can create events. Ask a CampusOrbit administrator to update your account role.');
            return;
        }
        createStatus.textContent = '';
        createModal.style.display = 'flex';
        createModal.setAttribute('aria-hidden', 'false');
    }

    function closeCreateEventModal() {
        if (!createModal) return;
        createModal.style.display = 'none';
        createModal.setAttribute('aria-hidden', 'true');
        createStatus.textContent = '';
    }

    function resetPosterUpload() {
        state.uploadedPoster = '';
        posterFileInput.value = '';
        posterUrlInput.value = '';
        posterPreviewImg.src = '';
        posterPreviewBox.style.display = 'none';
    }

    function updatePriceField() {
        const isPaid = priceTypeInput.value === 'paid';
        priceInput.hidden = !isPaid;
        priceInput.required = isPaid;
        if (!isPaid) priceInput.value = '';
    }

    if (nextBtn && prevBtn && carousel) {
        nextBtn.addEventListener('click', () => {
            carousel.scrollBy({ top: 0, left: 320, behavior: 'smooth' });
        });
        prevBtn.addEventListener('click', () => {
            carousel.scrollBy({ top: 0, left: -320, behavior: 'smooth' });
        });
    }

    if (createEventButton) createEventButton.addEventListener('click', openCreateEventModal);
    if (loginButton) {
        loginButton.addEventListener('click', () => {
            if (!state.user) {
                openAuthModal('login');
                return;
            }
            clearSession();
            state.view = 'all';
            state.category = '';
            updateCategoryButtons();
            loadEvents();
        });
    }

    if (myEventsLink) {
        myEventsLink.addEventListener('click', (event) => {
            event.preventDefault();
            loadMyEvents();
        });
    }

    if (exploreLink) {
        exploreLink.addEventListener('click', (event) => {
            event.preventDefault();
            state.category = '';
            updateCategoryButtons();
            loadEvents();
        });
    }

    categoryButtons.forEach((button) => {
        button.addEventListener('click', () => {
            state.category = state.category === button.dataset.category ? '' : button.dataset.category;
            updateCategoryButtons();
            if (state.view === 'my-events') renderEvents();
            else loadEvents();
        });
    });

    if (authModeButton) {
        authModeButton.addEventListener('click', () => {
            openAuthModal(state.authMode === 'login' ? 'register' : 'login');
        });
    }

    document.getElementById('closeAuthModal')?.addEventListener('click', closeAuthModal);
    window.addEventListener('click', (event) => {
        if (event.target === authModal) closeAuthModal();
        if (event.target === createModal) closeCreateEventModal();
    });

    if (authForm) {
        authForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            authStatus.textContent = '';
            authSubmitButton.disabled = true;

            try {
                const isRegister = state.authMode === 'register';
                const path = isRegister ? '/auth/register' : '/auth/login';
                const body = {
                    email: authEmail.value.trim(),
                    password: authPassword.value
                };
                if (isRegister) body.name = authName.value.trim();

                const session = await apiRequest(path, {
                    method: 'POST',
                    body: JSON.stringify(body)
                });
                setSession(session);
                closeAuthModal();
                if (state.view === 'my-events') await loadMyEvents();
                window.alert(isRegister ? 'Your student account has been created.' : 'You are now logged in.');
            } catch (error) {
                authStatus.textContent = error.message;
            } finally {
                authSubmitButton.disabled = false;
            }
        });
    }

    if (posterFileInput) {
        posterFileInput.addEventListener('change', () => {
            const file = posterFileInput.files[0];
            if (!file) return;
            if (!file.type.startsWith('image/')) {
                window.alert('Please choose an image file.');
                posterFileInput.value = '';
                return;
            }
            if (file.size > 2 * 1024 * 1024) {
                window.alert('Please choose an image smaller than 2 MB.');
                posterFileInput.value = '';
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                state.uploadedPoster = reader.result;
                posterUrlInput.value = file.name;
                posterPreviewImg.src = state.uploadedPoster;
                posterPreviewBox.style.display = 'block';
            };
            reader.onerror = () => window.alert('The poster image could not be read. Please try another file.');
            reader.readAsDataURL(file);
        });
    }

    if (posterUrlInput) {
        posterUrlInput.addEventListener('input', () => {
            state.uploadedPoster = '';
            const url = posterUrlInput.value.trim();
            if (/^https?:\/\/\S+$/i.test(url)) {
                posterPreviewImg.src = url;
                posterPreviewBox.style.display = 'block';
            } else {
                posterPreviewImg.src = '';
                posterPreviewBox.style.display = 'none';
            }
        });
    }

    if (removePosterButton) removePosterButton.addEventListener('click', resetPosterUpload);
    if (priceTypeInput) priceTypeInput.addEventListener('change', updatePriceField);
    if (createModal) createModal.setAttribute('aria-hidden', 'true');
    if (authModal) authModal.setAttribute('aria-hidden', 'true');

    if (createForm) {
        createForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            createStatus.textContent = '';
            const submitButton = createForm.querySelector('button[type="submit"]');
            submitButton.disabled = true;

            try {
                const price = priceTypeInput.value === 'paid' ? Number(priceInput.value) : 0;
                const result = await apiRequest('/events', {
                    method: 'POST',
                    body: JSON.stringify({
                        title: titleInput.value.trim(),
                        organizer: clubInput.value.trim(),
                        poster_url: state.uploadedPoster || posterUrlInput.value.trim(),
                        category: categoryInput.value,
                        mode: modeInput.value,
                        price,
                        event_date: dateInput.value,
                        venue: venueInput.value.trim()
                    })
                });

                closeCreateEventModal();
                createForm.reset();
                resetPosterUpload();
                updatePriceField();
                await loadEvents();
                window.alert(result.message);
            } catch (error) {
                createStatus.textContent = error.message;
            } finally {
                submitButton.disabled = false;
            }
        });
    }

    if (carousel) {
        carousel.addEventListener('click', async (event) => {
            const button = event.target.closest('.btn-register');
            if (!button) return;
            if (!state.user) {
                openAuthModal('login', 'Log in to register for an event.');
                return;
            }
            if (state.user.role !== 'student') {
                window.alert('Only student accounts can register for events.');
                return;
            }

            button.disabled = true;
            try {
                const result = await apiRequest(`/events/${button.dataset.eventId}/register`, {
                    method: 'POST'
                });
                button.textContent = 'Registered';
                window.alert(result.message);
            } catch (error) {
                window.alert(error.message);
                button.disabled = false;
            }
        });
    }

    window.openCreateEventModal = openCreateEventModal;
    window.closeCreateEventModal = closeCreateEventModal;

    updateLoginButton();
    updatePriceField();
    updateCategoryButtons();
    loadEvents();
});
