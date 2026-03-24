const firebaseConfig = {
    apiKey: "AIzaSyAu2n1UsfZSai1ZypV8U5yvRNJ0_WlO6iM",
    authDomain: "lightflow-94ddf.firebaseapp.com",
    projectId: "lightflow-94ddf",
    storageBucket: "lightflow-94ddf.firebasestorage.app",
    messagingSenderId: "300956632452",
    appId: "1:300956632452:web:9d3340eb5364abf51449d1"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

document.addEventListener('DOMContentLoaded', () => {
    // State
    const state = {
        zones: [
            { id: 1, name: 'Zone 1', lights: Array(25).fill(false) },
            { id: 2, name: 'Zone 2', lights: Array(25).fill(false) },
            { id: 3, name: 'Zone 3', lights: Array(25).fill(false) },
            { id: 4, name: 'Zone 4', lights: Array(25).fill(false) },
        ],
        currentZoneId: null,
    };

    // DOM Elements
    const screens = {
        login: document.getElementById('login-screen'),
        signup: document.getElementById('signup-screen'),
        forgotPassword: document.getElementById('forgot-password-screen'),
        dashboard: document.getElementById('dashboard-screen'),
        zoneDetail: document.getElementById('zone-detail-screen')
    };

    // Screens logic
    function showScreen(screenName) {
        Object.values(screens).forEach(s => {
            s.classList.remove('active');
            s.classList.add('hidden');
        });
        screens[screenName].classList.remove('hidden');
        // small delay to allow display block to apply before opacity transition
        setTimeout(() => screens[screenName].classList.add('active'), 10);
    }

    // Auth Navigation
    document.getElementById('link-signup').addEventListener('click', (e) => { e.preventDefault(); showScreen('signup'); });
    document.getElementById('link-forgot-password').addEventListener('click', (e) => { e.preventDefault(); showScreen('forgotPassword'); });
    document.getElementById('link-back-login').addEventListener('click', (e) => { e.preventDefault(); showScreen('login'); });
    document.getElementById('link-back-login-2').addEventListener('click', (e) => { e.preventDefault(); showScreen('login'); });

    // Helper to save state
    async function saveStateToFirestore() {
        const user = auth.currentUser;
        if (user) {
            try {
                // Converting nested arrays to simple arrays for Firestore
                const plainZones = state.zones.map(z => ({
                    id: z.id,
                    name: z.name,
                    lights: [...z.lights]
                }));
                await db.collection("users").doc(user.uid).set({
                    zones: plainZones
                });
            } catch (error) {
                console.error("Error saving state:", error);
            }
        }
    }

    // --- UI Helpers ---
    function getFriendlyErrorMessage(error) {
        const code = error.code;
        if (!code) return error.message || "An unknown error occurred.";
        switch (code) {
            case 'auth/user-not-found':
            case 'auth/wrong-password':
            case 'auth/invalid-credential':
                return "Invalid email or password.";
            case 'auth/email-already-in-use':
                return "This email is already registered.";
            case 'auth/weak-password':
                return "Password should be at least 6 characters.";
            case 'auth/invalid-email':
                return "Please enter a valid email address.";
            case 'auth/network-request-failed':
                return "Network error. Please check your connection.";
            default:
                return "Authentication failed. Please try again.";
        }
    }

    function showMessage(elementId, text, type) {
        const el = document.getElementById(elementId);
        if (!el) return;
        el.textContent = text;
        el.className = `message-box message-${type} visible`;
    }

    function hideMessage(elementId) {
        const el = document.getElementById(elementId);
        if (el) el.classList.remove('visible');
    }

    function showInlineError(inputId, errorId, text) {
        const input = document.getElementById(inputId);
        const error = document.getElementById(errorId);
        if (input) input.classList.add('input-error');
        if (error) {
            error.textContent = text;
            error.classList.add('visible');
        }
    }

    function clearInlineErrors(formId) {
        const form = document.getElementById(formId);
        if (!form) return;
        form.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
        form.querySelectorAll('.inline-error.visible').forEach(el => el.classList.remove('visible'));
    }

    function setLoading(btnId, isLoading) {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        if (isLoading) {
            btn.classList.add('loading');
        } else {
            btn.classList.remove('loading');
        }
    }
    // --- End UI Helpers ---

    // Auth Forms
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        hideMessage('login-message');
        clearInlineErrors('login-form');
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('password').value;
        
        // Basic validation
        let hasError = false;
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            showInlineError('login-email', 'login-email-error', 'Please enter a valid email address.');
            hasError = true;
        }
        if (password.length < 6) {
            showInlineError('password', 'login-password-error', 'Password must be at least 6 characters.');
            hasError = true;
        }
        if (hasError) return;

        setLoading('login-submit-btn', true);
        try {
            await auth.signInWithEmailAndPassword(email, password);
        } catch (error) {
            showMessage('login-message', getFriendlyErrorMessage(error), 'error');
        } finally {
            setLoading('login-submit-btn', false);
        }
    });

    document.getElementById('signup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        hideMessage('signup-message');
        clearInlineErrors('signup-form');

        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const confirmContent = document.getElementById('signup-confirm').value;

        let hasError = false;
        if (!name.trim()) {
            showInlineError('signup-name', 'signup-name-error', 'Full Name is required.');
            hasError = true;
        }
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            showInlineError('signup-email', 'signup-email-error', 'Please enter a valid email address.');
            hasError = true;
        }
        if (password.length < 6) {
            showInlineError('signup-password', 'signup-password-error', 'Password must be at least 6 characters.');
            hasError = true;
        }
        if (password !== confirmContent) {
            showInlineError('signup-confirm', 'signup-confirm-error', 'Passwords do not match.');
            hasError = true;
        }

        if (hasError) return;

        setLoading('signup-submit-btn', true);
        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            if (userCredential.user) {
                await userCredential.user.updateProfile({ displayName: name });
            }
            await saveStateToFirestore(); // Initialize DB on signup
            
            showMessage('signup-message', 'Account created successfully! Redirecting...', 'success');
        } catch (error) {
            showMessage('signup-message', getFriendlyErrorMessage(error), 'error');
            setLoading('signup-submit-btn', false);
        }
    });

    document.getElementById('forgot-password-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        hideMessage('forgot-message');
        clearInlineErrors('forgot-password-form');
        
        const email = document.getElementById('reset-email').value;
        
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            showInlineError('reset-email', 'reset-email-error', 'Please enter a valid email address.');
            return;
        }

        setLoading('forgot-submit-btn', true);
        try {
            await auth.sendPasswordResetEmail(email);
            showMessage('forgot-message', 'Password reset link sent to your email.', 'success');
            setTimeout(() => {
                showScreen('login');
                document.getElementById('reset-email').value = '';
                hideMessage('forgot-message');
            }, 3000);
        } catch (error) {
            showMessage('forgot-message', getFriendlyErrorMessage(error), 'error');
        } finally {
            setLoading('forgot-submit-btn', false);
        }
    });

    document.getElementById('logout-btn').addEventListener('click', async () => {
        await auth.signOut();
    });

    // Google Auth Logic
    async function handleGoogleAuth(btnId) {
        setLoading(btnId, true);
        const provider = new firebase.auth.GoogleAuthProvider();
        try {
            await auth.signInWithPopup(provider);
            await saveStateToFirestore(); // Ensure DB initializes for new google users
        } catch (error) {
            const screen = document.querySelector('.screen.active');
            let msgId = 'login-message';
            if (screen && screen.id === 'signup-screen') msgId = 'signup-message';
            showMessage(msgId, getFriendlyErrorMessage(error), 'error');
        } finally {
            setLoading(btnId, false);
        }
    }

    document.getElementById('google-login-btn').addEventListener('click', () => handleGoogleAuth('google-login-btn'));
    document.getElementById('google-signup-btn').addEventListener('click', () => handleGoogleAuth('google-signup-btn'));

    // Auth State Observer
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // Load latest state from DB
            try {
                const docRef = await db.collection("users").doc(user.uid).get();
                if (docRef.exists) {
                    state.zones = docRef.data().zones;
                }
            } catch (error) {
                console.error("Error loading state:", error);
            }
            showScreen('dashboard');
            renderDashboard();
        } else {
            showScreen('login');
        }
    });

    // Dashboard Helpers
    function getOnCount() {
        return state.zones.reduce((sum, zone) => sum + zone.lights.filter(l => l).length, 0);
    }

    function isZoneOn(zone) {
        return zone.lights.some(l => l);
    }

    // Total master power
    let masterPowerState = false;
    document.getElementById('master-power-btn').addEventListener('click', () => {
        masterPowerState = !masterPowerState;
        state.zones.forEach(z => z.lights.fill(masterPowerState));
        renderDashboard();
        saveStateToFirestore();
    });

    document.getElementById('all-on-btn').addEventListener('click', () => {
        state.zones.forEach(z => z.lights.fill(true));
        masterPowerState = true;
        renderDashboard();
        saveStateToFirestore();
    });

    document.getElementById('all-off-btn').addEventListener('click', () => {
        state.zones.forEach(z => z.lights.fill(false));
        masterPowerState = false;
        renderDashboard();
        saveStateToFirestore();
    });

    function renderDashboard() {
        const totalConnected = state.zones.reduce((sum, z) => sum + z.lights.length, 0);
        const totalOn = getOnCount();
        const powerPerLight = 5; // 5W per light
        const totalPower = totalOn * powerPerLight;

        document.getElementById('total-connected-lights').textContent = totalConnected;
        document.getElementById('total-power-usage').textContent = totalPower + 'W';
        
        // Update master button
        const masterBtn = document.getElementById('master-power-btn');
        const masterText = document.getElementById('master-status-text');
        if (masterPowerState) {
            masterBtn.className = 'btn btn-massive state-on';
            masterText.textContent = 'System is ON';
            masterText.style.color = 'var(--success-color)';
        } else {
            masterBtn.className = 'btn btn-massive state-off';
            masterText.textContent = 'System is OFF';
            masterText.style.color = 'var(--danger-color)';
        }

        // Random mock battery for demonstration: using 25% to test warning, etc.
        const batterySpan = document.getElementById('status-battery');
        const batteryVal = 25; // 25% to trigger the yellow warning class
        batterySpan.textContent = batteryVal + '%';
        batterySpan.className = 'status-value ' + (batteryVal < 30 ? 'warning' : 'success');

        const container = document.getElementById('zones-container');
        container.innerHTML = '';

        state.zones.forEach(zone => {
            const isZoneActive = isZoneOn(zone);
            const onCount = zone.lights.filter(l => l).length;
            const zonePower = onCount * powerPerLight;
            // Mock last updated
            const currentTime = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

            const card = document.createElement('div');
            card.className = 'zone-card' + (isZoneActive ? ' active-zone' : '');
            card.innerHTML = `
                <div class="zone-info" style="flex: 1; padding-right: 16px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <h4 class="zone-name">${zone.name}</h4>
                        <span style="font-size: 0.75rem; color: var(--text-secondary);">Updated: ${currentTime}</span>
                    </div>
                    <p class="zone-meta" style="display: flex; justify-content: space-between; margin-top: 4px;">
                        <span><strong style="color:var(--text-primary)">${onCount} / ${zone.lights.length}</strong> ON</span>
                        <span style="color: ${isZoneActive ? 'var(--warning-color)' : 'var(--text-secondary)'}; font-weight: 600;">${zonePower}W</span>
                    </p>
                </div>
                <div class="zone-actions">
                    <div class="zone-toggle-wrapper">
                        <button class="toggle-btn ${isZoneActive ? 'active' : ''}" data-zone="${zone.id}">
                            <div class="toggle-track"></div>
                            <div class="toggle-thumb"></div>
                        </button>
                    </div>
                </div>
            `;

            // Navigate to detail
            card.addEventListener('click', (e) => {
                if (e.target.closest('.toggle-btn')) return; // ignore if clicking toggle
                openZoneDetail(zone.id);
            });

            // Toggle Zone
            const toggleBtn = card.querySelector('.toggle-btn');
            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const newState = !isZoneActive;
                zone.lights.fill(newState);
                
                if (!newState && getOnCount() === 0) masterPowerState = false;
                if (newState) masterPowerState = true;

                renderDashboard();
                saveStateToFirestore();
            });

            container.appendChild(card);
        });
    }

    // Zone Detail
    function openZoneDetail(zoneId) {
        state.currentZoneId = zoneId;
        showScreen('zoneDetail');
        renderZoneDetail();
    }

    document.getElementById('back-to-dashboard').addEventListener('click', () => {
        showScreen('dashboard');
        renderDashboard();
    });

    function renderZoneDetail() {
        const zone = state.zones.find(z => z.id === state.currentZoneId);
        if (!zone) return;

        document.getElementById('detail-zone-title').textContent = zone.name;
        document.getElementById('detail-zone-name').textContent = zone.name;
        document.getElementById('detail-zone-count').textContent = zone.lights.length;

        const masterToggleBtn = document.getElementById('zone-master-toggle');
        const isZoneActive = isZoneOn(zone);
        if (isZoneActive) masterToggleBtn.classList.add('active');
        else masterToggleBtn.classList.remove('active');

        // Master toggle event
        masterToggleBtn.onclick = () => {
            const newState = !isZoneOn(zone);
            zone.lights.fill(newState);
            renderZoneDetail();
            saveStateToFirestore();
        };

        const container = document.getElementById('lights-container');
        container.innerHTML = '';

        zone.lights.forEach((isOn, index) => {
            const btn = document.createElement('button');
            btn.className = `light-bulb-btn ${isOn ? 'active' : ''}`;
            btn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="${isOn ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <span class="light-index">${index + 1}</span>
            `;

            btn.addEventListener('click', () => {
                zone.lights[index] = !zone.lights[index];
                renderZoneDetail();
                saveStateToFirestore();
            });

            container.appendChild(btn);
        });
    }

    // Initialize Dashboard rendering (hidden initially, populated anyway)
    renderDashboard();
});
