(function () {
    'use strict';

    // =========================================================
    // 1. КОНФИГУРАЦИЯ FIREBASE (опционально)
    // Import the functions you need from the SDKs you need
    import { initializeApp } from "firebase/app";
    import { getAnalytics } from "firebase/analytics";
    // TODO: Add SDKs for Firebase products that you want to use
    // https://firebase.google.com/docs/web/setup#available-libraries

    // Your web app's Firebase configuration
    // For Firebase JS SDK v7.20.0 and later, measurementId is optional
    const firebaseConfig = {
        apiKey: "AIzaSyDkK6yJe3LXd4-wHooN_sm2mnCckVQfBlI",
        authDomain: "chip-and-dale-4d451.firebaseapp.com",
        projectId: "chip-and-dale-4d451",
        storageBucket: "chip-and-dale-4d451.firebasestorage.app",
        messagingSenderId: "149027090149",
        appId: "1:149027090149:web:c064ea962c5383a55bee0c",
        measurementId: "G-DSR13F0YDV"
    };

    // Initialize Firebase
    const app = initializeApp(firebaseConfig);
    const analytics = getAnalytics(app);
    let firebaseInitialized = false;
    try {
        if (!firebase.apps || !firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
            firebaseInitialized = true;
        }
    } catch (e) {
        console.warn('Firebase не инициализирован.');
    }

    const database = firebaseInitialized ? firebase.database() : null;
    const messaging = firebaseInitialized ? firebase.messaging() : null;

    // =========================================================
    // 2. РАЗБЛОКИРОВКА AUDIOCONTEXT + МЕЛОДИЯ НА СПЛЕШЕ
    // =========================================================
    let audioContextUnlocked = false;
    let melodyStarted = false;

    function startSplashMelody() {
        if (melodyStarted) return;
        melodyStarted = true;
        setTimeout(() => {
            if (isSoundOn) {
                playMelody('chip');
            }
        }, 300);
    }

    document.addEventListener('click', function unlockAudio() {
        if (audioContextUnlocked) return;
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            if (ctx.state === 'suspended') {
                ctx.resume();
            }
            audioContextUnlocked = true;
            if (!melodyStarted) {
                startSplashMelody();
            }
        } catch (e) { }
    }, { once: true });

    window.addEventListener('load', function () {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            if (ctx.state === 'running') {
                audioContextUnlocked = true;
                startSplashMelody();
            } else {
                setTimeout(() => {
                    if (!melodyStarted && ctx.state === 'running') {
                        audioContextUnlocked = true;
                        startSplashMelody();
                    }
                }, 1000);
            }
        } catch (e) { }
    });

    // =========================================================
    // 3. ЗВУКИ ДЛЯ КНОПОК
    // =========================================================
    function playClickSound(type = 'default') {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            if (type === 'admin') {
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(900, audioCtx.currentTime + 0.1);
                gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
            } else {
                oscillator.type = 'sine';
                oscillator.frequency.value = 800;
                gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            }

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            oscillator.start(audioCtx.currentTime);
            oscillator.stop(audioCtx.currentTime + (type === 'admin' ? 0.15 : 0.1));
        } catch (e) { }
    }

    function playNotificationSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc1 = audioCtx.createOscillator();
            const gain1 = audioCtx.createGain();
            osc1.frequency.value = 1000;
            gain1.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            osc1.connect(gain1);
            gain1.connect(audioCtx.destination);
            osc1.start(audioCtx.currentTime);
            osc1.stop(audioCtx.currentTime + 0.1);

            setTimeout(() => {
                const osc2 = audioCtx.createOscillator();
                const gain2 = audioCtx.createGain();
                osc2.frequency.value = 1200;
                gain2.gain.setValueAtTime(0.2, audioCtx.currentTime);
                gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
                osc2.connect(gain2);
                gain2.connect(audioCtx.destination);
                osc2.start(audioCtx.currentTime);
                osc2.stop(audioCtx.currentTime + 0.1);
            }, 150);
        } catch (e) { }
    }

    document.addEventListener('click', function (e) {
        const target = e.target.closest('.sound-enabled');
        if (target) {
            if (target.closest('.admin-panel') || target.closest('#adminPanel') ||
                target.closest('#orders') || target.classList.contains('btn-delete') ||
                target.classList.contains('btn-block') || target.classList.contains('btn-unblock') ||
                target.id === 'addMemberBtn' || target.id === 'addOrderBtn') {
                playClickSound('admin');
            } else {
                playClickSound('default');
            }
        }
    });

    // =========================================================
    // 4. ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ
    // =========================================================
    let currentUser = null;
    let appData = null;
    let miniMapInstance = null;
    let fullMapInstance = null;
    let routingControl = null;
    let userLatLng = null;
    let locationMarker = null;
    const melodyPlayer = document.getElementById('melodyPlayer');
    let isSoundOn = true;

    // =========================================================
    // 5. РАБОТА С ХРАНИЛИЩЕМ (localStorage)
    // =========================================================
    const STORAGE_KEY = 'chip_dale_app_data_v6';

    function getDefaultData() {
        return {
            users: [
                { name: 'Админ', isAdmin: true, isBlocked: false, group: 'common' },
                { name: 'Чип', isAdmin: false, isBlocked: false, group: 'chip_dale' },
                { name: 'Дейл', isAdmin: false, isBlocked: false, group: 'chip_dale' },
                { name: 'Сэм', isAdmin: false, isBlocked: false, group: 'squirrel' }
            ],
            messages: [
                { from: 'Система', text: 'Добро пожаловать в общий чат!', time: new Date().toLocaleTimeString() }
            ],
            chatChipDale: [
                { from: 'Чип', text: 'Привет, мы команда Чипа и Дейла!', time: new Date().toLocaleTimeString() }
            ],
            chatSquirrel: [
                { from: 'Сэм', text: 'Привет, мы бурундуки!', time: new Date().toLocaleTimeString() }
            ],
            orders: [
                { id: 1, description: 'Заказ #124 — 5 коробок, ул. Лесная 12', status: '✅ Выполнен' },
                { id: 2, description: 'Заказ #127 — 2 паллеты, пр. Мира 8', status: '⏳ В работе' }
            ],
            adminPassword: 'Ryslan9597',
            customMelodies: [] // массив { name, url }
        };
    }

    function loadLocalData() {
        let data = localStorage.getItem(STORAGE_KEY);
        if (!data) {
            data = getDefaultData();
            saveLocalData(data);
        } else {
            data = JSON.parse(data);
            const defaults = getDefaultData();
            for (let key in defaults) {
                if (!(key in data)) data[key] = defaults[key];
            }
            data.users.forEach(u => {
                if (!u.group) u.group = 'common';
            });
            if (!data.users.some(u => u.isAdmin)) {
                data.users.push({ name: 'Админ', isAdmin: true, isBlocked: false, group: 'common' });
            }
            saveLocalData(data);
        }
        return data;
    }

    function saveLocalData(data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    appData = loadLocalData();

    // =========================================================
    // 6. МЕЛОДИИ (встроенные + пользовательские)
    // =========================================================
    const builtInMelodies = {
        chip: 'https://zvukitop.com/wp-content/uploads/chip-i-deil-2.mp3',
        fun: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        work: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        calm: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
    };

    function getAllMelodies() {
        const custom = appData.customMelodies || [];
        const result = {};
        // Встроенные
        for (let key in builtInMelodies) {
            result[key] = builtInMelodies[key];
        }
        // Пользовательские
        custom.forEach((item, index) => {
            result['custom_' + index] = item.url;
        });
        return result;
    }

    function playMelody(key) {
        const all = getAllMelodies();
        const url = all[key];
        if (url && isSoundOn) {
            melodyPlayer.src = url;
            melodyPlayer.play().catch(err => {
                console.warn('Не удалось воспроизвести мелодию:', err);
                try {
                    const ctx = new (window.AudioContext || window.webkitAudioContext)();
                    ctx.resume();
                } catch (e) { }
            });
            // Показываем название
            const allKeys = Object.keys(all);
            const idx = allKeys.indexOf(key);
            let displayName = key;
            if (key.startsWith('custom_')) {
                const customIdx = parseInt(key.split('_')[1]);
                const custom = appData.customMelodies[customIdx];
                if (custom) displayName = custom.name;
            } else {
                const map = { chip: 'Чип и Дейл (тема)', fun: 'Весёлый грузчик', work: 'Рабочий ритм', calm: 'Спокойный вечер' };
                displayName = map[key] || key;
            }
            document.getElementById('currentMelody').textContent = displayName;
        }
    }

    function toggleSound() {
        isSoundOn = !isSoundOn;
        const icon = document.querySelector('#soundToggle i');
        if (isSoundOn) {
            icon.className = 'fas fa-volume-up';
            if (melodyPlayer.paused) {
                melodyPlayer.play().catch(e => { });
            }
        } else {
            icon.className = 'fas fa-volume-mute';
            melodyPlayer.pause();
        }
    }

    // =========================================================
    // 7. ЭМОДЗИ (50 штук)
    // =========================================================
    const emojiMap = {
        // Основные (17 штук)
        '🐿️': 'emoji01.png',
        '📦': 'emoji02.png',
        '🚚': 'emoji_03.png',
        '💪': 'emoji_04.png',
        '👍': 'emoji_05.png',
        '🛠️': 'emoji_06.png',
        '📞': 'emoji_07.png',
        '🔥': 'emoji_08.png',
        '☕': 'emoji_09.png',
        '📋': 'emoji_10.png',
        '✅': 'emoji_11.png',
        '⏳': 'emoji_12.png',
        '😎': 'emoji_13.png',
        '🤙': 'emoji_14.png',
        '📌': 'emoji_15.png',
        // Добавляем ещё 33 штуки (всего 50)
        '⭐': 'emoji_16.png',
        '😊': 'emoji_17.png',
        '😂': 'emoji_18.png',
        '🤔': 'emoji_19.png',
        '😡': 'emoji_20.png',
        '🎉': 'emoji_21.png',
        '🎁': 'emoji_22.png',
        '🍰': 'emoji_23.png',
        '🍺': 'emoji_24.png',
        '🔒': 'emoji_25.png',
        '🃏': 'emoji_26.png',
        '🤡': 'emoji_27.png',
        '🦍': 'emoji_28.png',
        '🐒': 'emoji_29.png',
        '🍫': 'emoji_30.png',
        '🐵': 'emoji_31.png',
        '🐄': 'emoji_32.png',
        '🐮': 'emoji_33.png',
        '💯': 'emoji_34.png',
        '🤝': 'emoji_35.png',
        '👊': 'emoji_36.png',
        '👆': 'emoji_37.png',
        '🍼': 'emoji_38.png',
        '👌': 'emoji_39.png',
        '🚛': 'emoji_40.png'

    };

    function replaceEmojiWithImages(text) {
        let result = text;
        for (let [emoji, file] of Object.entries(emojiMap)) {
            result = result.replaceAll(emoji, `<img src="emoji/${file}" alt="${emoji}" width="24" height="24" style="vertical-align:middle;">`);
        }
        return result;
    }

    // =========================================================
    // 8. ЧАТЫ
    // =========================================================
    function getContainerId(chatId) {
        const map = {
            'messages': 'groupChatMessages',
            'chatChipDale': 'chatChipDaleMessages',
            'chatSquirrel': 'chatSquirrelMessages'
        };
        return map[chatId];
    }

    function renderChat(chatId, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const messages = appData[chatId];
        if (!messages) return;
        container.innerHTML = '';
        messages.forEach(msg => {
            const div = document.createElement('div');
            div.className = 'chat-msg';
            if (msg.from === currentUser?.name) div.classList.add('self');

            if (msg.type === 'voice' && msg.voiceUrl) {
                const audio = document.createElement('audio');
                audio.controls = true;
                audio.src = msg.voiceUrl;
                audio.style.maxWidth = '200px';
                const formattedText = replaceEmojiWithImages(msg.text || '🎤 Голосовое сообщение');
                div.innerHTML = `<span class="sender">${msg.from}</span> ${formattedText} <span class="time">${msg.time}</span>`;
                div.appendChild(audio);
            } else {
                const formattedText = replaceEmojiWithImages(msg.text);
                div.innerHTML = `<span class="sender">${msg.from}</span> ${formattedText} <span class="time">${msg.time}</span>`;
            }
            container.appendChild(div);
        });
        container.scrollTop = container.scrollHeight;
        if (chatId === 'messages') updateQuickPreview();
    }

    function sendMessage(chatId, inputId, containerId) {
        const input = document.getElementById(inputId);
        const text = input.value.trim();
        if (!text || !currentUser) return;
        const now = new Date();
        const time = now.toLocaleTimeString();
        const message = { from: currentUser.name, text: text, time: time };
        appData[chatId].push(message);
        saveLocalData(appData);
        input.value = '';
        renderChat(chatId, containerId);
        if (firebaseInitialized) sendPushNotification(chatId, message);
    }

    // =========================================================
    // 9. ГОЛОСОВЫЕ СООБЩЕНИЯ
    // =========================================================
    let mediaRecorder = null;
    let audioChunks = [];

    function startRecording(targetChatId) {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            stopRecording(targetChatId);
            return;
        }
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(stream => {
                mediaRecorder = new MediaRecorder(stream);
                audioChunks = [];
                mediaRecorder.ondataavailable = event => {
                    audioChunks.push(event.data);
                };
                mediaRecorder.onstop = () => {
                    const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                    const audioUrl = URL.createObjectURL(audioBlob);
                    const now = new Date();
                    const time = now.toLocaleTimeString();
                    const message = {
                        from: currentUser.name,
                        text: '🎤 Голосовое сообщение',
                        type: 'voice',
                        voiceUrl: audioUrl,
                        time: time
                    };
                    appData[targetChatId].push(message);
                    saveLocalData(appData);
                    renderChat(targetChatId, getContainerId(targetChatId));
                    if (firebaseInitialized) sendPushNotification(targetChatId, message);
                    const btn = document.querySelector(`.voice-btn[data-target="${targetChatId}"]`) || document.getElementById('voiceRecordBtn');
                    if (btn) {
                        btn.innerHTML = '<i class="fas fa-microphone"></i>';
                        btn.style.background = '';
                    }
                };
                mediaRecorder.start();
                const btn = document.querySelector(`.voice-btn[data-target="${targetChatId}"]`) || document.getElementById('voiceRecordBtn');
                if (btn) {
                    btn.innerHTML = '<i class="fas fa-stop-circle"></i>';
                    btn.style.background = '#b33c3c';
                }
            })
            .catch(err => {
                alert('Не удалось получить доступ к микрофону: ' + err.message);
            });
    }

    function stopRecording(targetChatId) {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
            mediaRecorder.stream.getTracks().forEach(track => track.stop());
        }
    }

    // =========================================================
    // 10. PUSH-УВЕДОМЛЕНИЯ (Firebase)
    // =========================================================
    function requestNotificationPermission() {
        if (!firebaseInitialized || !messaging) return;
        if (!('Notification' in window)) return;
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                messaging.getToken({ vapidKey: 'ВАШ_VAPID_КЛЮЧ' }).then(token => {
                    console.log('FCM Token:', token);
                    if (currentUser && database) {
                        database.ref('users/' + currentUser.name + '/fcmToken').set(token);
                    }
                }).catch(err => console.log('Ошибка получения токена:', err));
            }
        });
    }

    if (firebaseInitialized && messaging) {
        messaging.onMessage(payload => {
            console.log('Получено сообщение:', payload);
            const notification = payload.notification;
            if (notification && Notification.permission === 'granted') {
                new Notification(notification.title, {
                    body: notification.body,
                    icon: notification.icon || 'favicon.ico'
                });
            }
            if (payload.data && payload.data.chatId) {
                const chatId = payload.data.chatId;
                const from = payload.data.from || 'Система';
                const text = payload.data.text || notification?.body || 'Новое сообщение';
                const time = new Date().toLocaleTimeString();
                if (appData[chatId]) {
                    appData[chatId].push({ from, text, time });
                    saveLocalData(appData);
                    renderChat(chatId, getContainerId(chatId));
                    playNotificationSound();
                }
            }
        });

        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/firebase-messaging-sw.js')
                .then(registration => {
                    console.log('Service Worker зарегистрирован');
                    messaging.useServiceWorker(registration);
                })
                .catch(err => console.log('Ошибка регистрации SW:', err));
        }
    }

    function sendPushNotification(chatId, message) {
        if (!firebaseInitialized || !database) return;
        const notificationRef = database.ref('notifications').push();
        notificationRef.set({
            chatId: chatId,
            from: message.from,
            text: message.text,
            time: message.time,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });
    }

    // =========================================================
    // 11. КАРТЫ И ГЕОЛОКАЦИЯ
    // =========================================================
    const KAZAN_COORDS = [55.796, 49.108];

    function initMiniMap() {
        const container = document.getElementById('miniMap');
        if (!container) return;
        if (miniMapInstance) { miniMapInstance.invalidateSize(); return; }
        miniMapInstance = L.map('miniMap', {
            zoomControl: false,
            attributionControl: false,
            dragging: false,
            touchZoom: false,
            scrollWheelZoom: false
        }).setView(KAZAN_COORDS, 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap'
        }).addTo(miniMapInstance);
        L.marker(KAZAN_COORDS).addTo(miniMapInstance).bindPopup('📍 Склад Чип и Дейл');
    }

    function initFullMap() {
        const container = document.getElementById('fullMap');
        if (!container) return;
        if (fullMapInstance) { fullMapInstance.invalidateSize(); return; }
        fullMapInstance = L.map('fullMap').setView(KAZAN_COORDS, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap'
        }).addTo(fullMapInstance);
        L.marker(KAZAN_COORDS).addTo(fullMapInstance).bindPopup('🏢 Склад Чип и Дейл');
        L.marker([55.810, 49.120]).addTo(fullMapInstance).bindPopup('🚚 Пункт выгрузки');
        L.marker([55.780, 49.095]).addTo(fullMapInstance).bindPopup('📦 Дополнительный склад');
        L.marker([55.790, 49.130]).addTo(fullMapInstance).bindPopup('🏭 Производство');
    }

    function locateUser() {
        if (!navigator.geolocation) {
            alert('Ваш браузер не поддерживает геолокацию.');
            return;
        }
        const btn = document.getElementById('locateBtn');
        const originalHtml = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Определение...';
        btn.disabled = true;

        navigator.geolocation.getCurrentPosition(
            position => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                userLatLng = L.latLng(lat, lng);
                if (fullMapInstance) {
                    fullMapInstance.setView(userLatLng, 15);
                    if (window.locationMarker) {
                        fullMapInstance.removeLayer(window.locationMarker);
                    }
                    window.locationMarker = L.marker(userLatLng, {
                        icon: L.divIcon({
                            className: 'custom-div-icon',
                            html: '<i class="fas fa-circle" style="color:#2d7a2d; font-size:24px; text-shadow: 0 0 10px white;"></i>',
                            iconSize: [24, 24],
                            iconAnchor: [12, 12]
                        })
                    }).addTo(fullMapInstance).bindPopup('📍 Вы здесь');
                }
                btn.innerHTML = originalHtml;
                btn.disabled = false;
            },
            error => {
                alert('Не удалось определить местоположение: ' + error.message);
                btn.innerHTML = originalHtml;
                btn.disabled = false;
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
    }

    function buildRoute(address) {
        if (!fullMapInstance) initFullMap();
        if (routingControl) {
            fullMapInstance.removeControl(routingControl);
            routingControl = null;
        }
        const geocoder = L.Control.Geocoder.nominatim();
        geocoder.geocode(address, function (results) {
            if (results.length === 0) {
                alert('Адрес не найден. Попробуйте ввести более точно.');
                return;
            }
            const latlng = results[0].center;
            let startPoint = KAZAN_COORDS;
            if (userLatLng) {
                startPoint = [userLatLng.lat, userLatLng.lng];
            }
            routingControl = L.Routing.control({
                waypoints: [L.latLng(startPoint[0], startPoint[1]), latlng],
                routeWhileDragging: false,
                showAlternatives: false,
                fitSelectedRoutes: true,
                lineOptions: { styles: [{ color: '#2d7a2d', weight: 6 }] },
                createMarker: function (i, wp) {
                    if (i === 0) {
                        return L.marker(wp.latLng).bindPopup(userLatLng ? 'Ваше местоположение' : 'Склад');
                    } else {
                        return L.marker(wp.latLng).bindPopup('📍 ' + address);
                    }
                },
                show: true,
                collapsible: true,
                summaryTemplate: '<div class="routing-summary">{totalDistance}  {totalTime}</div>'
            }).addTo(fullMapInstance);
            routingControl.on('routesfound', function (e) {
                const routes = e.routes;
                if (routes.length > 0) {
                    const instructions = routes[0].instructions;
                    const container = document.getElementById('instructionsContent');
                    container.innerHTML = '';
                    instructions.forEach(step => {
                        const div = document.createElement('div');
                        div.className = 'instruction-step';
                        div.textContent = step.text + ' (' + step.distance + ' м)';
                        container.appendChild(div);
                    });
                    document.getElementById('routeInstructions').classList.add('show');
                }
            });
        });
    }

    // =========================================================
    // 12. ЭМОДЗИ-ПИКЕРЫ (автоматически строятся из 50 эмодзи)
    // =========================================================
    function initEmojiPickers() {
        const pickerIds = ['emojiPicker', 'emojiPickerChipDale', 'emojiPickerSquirrel'];
        pickerIds.forEach(id => {
            const container = document.getElementById(id);
            if (!container) return;
            container.innerHTML = '';
            const emojis = Object.keys(emojiMap);
            emojis.forEach(emoji => {
                const img = document.createElement('img');
                img.src = `emoji/${emojiMap[emoji]}`;
                img.alt = emoji;
                img.width = 32;
                img.height = 32;
                img.style.cursor = 'pointer';
                img.addEventListener('click', function () {
                    const chatScreen = container.closest('.screen');
                    const input = chatScreen.querySelector('.chat-input-row input');
                    if (input) {
                        input.value += emoji;
                        input.focus();
                    }
                });
                container.appendChild(img);
            });
        });
    }

    function renderEmojiScreen() {
        const container = document.getElementById('emojiGrid');
        if (!container) return;
        container.innerHTML = '';
        for (let [emoji, file] of Object.entries(emojiMap)) {
            const img = document.createElement('img');
            img.src = `emoji/${file}`;
            img.alt = emoji;
            img.width = 48;
            img.height = 48;
            img.style.cursor = 'pointer';
            img.addEventListener('click', function () {
                navigator.clipboard.writeText(emoji).then(() => {
                    alert('Эмодзи скопирован: ' + emoji);
                }).catch(() => {
                    const input = document.createElement('input');
                    input.value = emoji;
                    document.body.appendChild(input);
                    input.select();
                    document.execCommand('copy');
                    document.body.removeChild(input);
                    alert('Эмодзи скопирован: ' + emoji);
                });
            });
            container.appendChild(img);
        }
    }

    // =========================================================
    // 13. АДМИНКА
    // =========================================================
    function callUser(userName) {
        const user = appData.users.find(u => u.name === userName);
        if (!user) {
            alert('Пользователь не найден.');
            return;
        }
        if (user.isBlocked) {
            alert('Пользователь заблокирован.');
            return;
        }
        playNotificationSound();
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.value = 500;
            gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(audioCtx.currentTime);
            osc.stop(audioCtx.currentTime + 0.8);
        } catch (e) { }

        if (Notification.permission === 'granted') {
            new Notification('📞 Входящий вызов', {
                body: `Администратор звонит ${userName}`,
                icon: 'favicon.ico'
            });
        }

        const now = new Date();
        const time = now.toLocaleTimeString();
        appData.messages.push({
            from: 'Система',
            text: `📞 Администратор позвонил участнику ${userName}`,
            time: time
        });
        saveLocalData(appData);
        updateQuickPreview();
        alert(`📞 Звонок участнику ${userName}... (симуляция)`);
    }

    function renderMembers() {
        const list = document.getElementById('memberList');
        list.innerHTML = '';
        const users = appData.users.filter(u => !u.isAdmin);
        document.getElementById('memberCount').textContent = users.length;
        users.forEach((user, idx) => {
            const li = document.createElement('li');
            const status = user.isBlocked ? '🚫' : '✅';
            const groupEmoji = {
                'common': '🗣️',
                'chip_dale': '🐿️',
                'squirrel': '🐿️🐿️🐿️'
            }[user.group] || '❓';
            const groupLabel = {
                'common': 'Общий',
                'chip_dale': 'Чип и Дейл',
                'squirrel': 'Бурундуки'
            }[user.group] || 'Общий';
            li.innerHTML = `<span>${user.name} (${groupEmoji} ${groupLabel}) ${status}</span>`;
            const actions = document.createElement('div');
            actions.className = 'actions';

            const groupSelect = document.createElement('select');
            groupSelect.className = 'group-select';
            const groups = [
                { value: 'common', label: '🗣️ Общий' },
                { value: 'chip_dale', label: '🐿️ Чип и Дейл' },
                { value: 'squirrel', label: '🐿️🐿️🐿️ Бурундуки' }
            ];
            groups.forEach(g => {
                const opt = document.createElement('option');
                opt.value = g.value;
                opt.textContent = g.label;
                if (g.value === user.group) opt.selected = true;
                groupSelect.appendChild(opt);
            });
            groupSelect.addEventListener('change', function () {
                user.group = this.value;
                saveLocalData(appData);
                renderMembers();
            });
            actions.appendChild(groupSelect);

            const callBtn = document.createElement('button');
            callBtn.className = 'btn-call sound-enabled';
            callBtn.textContent = '📞 Позвонить';
            callBtn.style.background = '#2d7a2d';
            callBtn.style.border = 'none';
            callBtn.style.color = 'white';
            callBtn.style.borderRadius = '30px';
            callBtn.style.padding = '2px 14px';
            callBtn.style.cursor = 'pointer';
            callBtn.style.fontSize = '0.75rem';
            callBtn.addEventListener('click', function () {
                callUser(user.name);
            });
            actions.appendChild(callBtn);

            const delBtn = document.createElement('button');
            delBtn.className = 'btn-delete sound-enabled';
            delBtn.textContent = 'Удалить';
            delBtn.addEventListener('click', function () {
                if (confirm(`Удалить пользователя ${user.name}?`)) {
                    appData.users = appData.users.filter(u => u.name !== user.name);
                    saveLocalData(appData);
                    renderMembers();
                }
            });
            actions.appendChild(delBtn);
            const blockBtn = document.createElement('button');
            if (user.isBlocked) {
                blockBtn.className = 'btn-unblock sound-enabled';
                blockBtn.textContent = 'Разблокировать';
                blockBtn.addEventListener('click', function () {
                    user.isBlocked = false;
                    saveLocalData(appData);
                    renderMembers();
                });
            } else {
                blockBtn.className = 'btn-block sound-enabled';
                blockBtn.textContent = 'Заблокировать';
                blockBtn.addEventListener('click', function () {
                    if (confirm(`Заблокировать пользователя ${user.name}?`)) {
                        user.isBlocked = true;
                        saveLocalData(appData);
                        renderMembers();
                    }
                });
            }
            actions.appendChild(blockBtn);
            li.appendChild(actions);
            list.appendChild(li);
        });
    }

    document.getElementById('addMemberBtn').addEventListener('click', function () {
        const input = document.getElementById('newMemberName');
        const name = input.value.trim();
        if (!name) return;
        if (appData.users.some(u => u.name.toLowerCase() === name.toLowerCase())) {
            alert('Пользователь с таким именем уже существует.');
            return;
        }
        const groupSelect = document.getElementById('newMemberGroup');
        const group = groupSelect ? groupSelect.value : 'common';
        appData.users.push({ name: name, isAdmin: false, isBlocked: false, group: group });
        saveLocalData(appData);
        input.value = '';
        renderMembers();
    });

    // =========================================================
    // 14. ЗАКАЗЫ
    // =========================================================
    function renderOrders() {
        const container = document.getElementById('orderList');
        container.innerHTML = '';
        appData.orders.forEach(order => {
            const div = document.createElement('div');
            div.className = 'order-item';
            div.innerHTML = `
                <div><strong>${order.description}</strong> <span style="float:right;">${order.status}</span></div>
                <div class="order-actions">
                    <button data-id="${order.id}" class="complete-order sound-enabled">Выполнен</button>
                    <button data-id="${order.id}" class="delete-order sound-enabled">Удалить</button>
                </div>
            `;
            container.appendChild(div);
        });
        container.querySelectorAll('.complete-order').forEach(btn => {
            btn.addEventListener('click', function () {
                const id = parseInt(this.dataset.id);
                const order = appData.orders.find(o => o.id === id);
                if (order) { order.status = '✅ Выполнен'; saveLocalData(appData); renderOrders(); }
            });
        });
        container.querySelectorAll('.delete-order').forEach(btn => {
            btn.addEventListener('click', function () {
                const id = parseInt(this.dataset.id);
                if (confirm('Удалить заказ?')) {
                    appData.orders = appData.orders.filter(o => o.id !== id);
                    saveLocalData(appData);
                    renderOrders();
                }
            });
        });
    }

    document.getElementById('addOrderBtn').addEventListener('click', function () {
        const input = document.getElementById('newOrderDesc');
        const desc = input.value.trim();
        if (!desc) return;
        const newId = appData.orders.length ? Math.max(...appData.orders.map(o => o.id)) + 1 : 1;
        appData.orders.push({ id: newId, description: desc, status: '🔄 В работе' });
        saveLocalData(appData);
        input.value = '';
        renderOrders();
        playNotificationSound();
    });

    // =========================================================
    // 15. ЭКСТРЕННЫЙ ВЫЗОВ
    // =========================================================
    function emergencyCall(group) {
        let users = [];
        if (group === 'all') {
            users = appData.users.filter(u => !u.isAdmin);
        } else {
            users = appData.users.filter(u => !u.isAdmin && u.group === group);
        }
        if (users.length === 0) {
            alert('В выбранной группе нет участников.');
            return;
        }

        playNotificationSound();
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.value = 600;
            gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.5);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(audioCtx.currentTime);
            osc.stop(audioCtx.currentTime + 1.5);
        } catch (e) { }

        const names = users.map(u => u.name).join(', ');
        if (Notification.permission === 'granted') {
            new Notification('📞 Экстренный вызов', {
                body: `Вызов всем участникам группы (${users.length} чел.): ${names}`,
                icon: 'favicon.ico'
            });
        }

        const now = new Date();
        const time = now.toLocaleTimeString();
        const msg = {
            from: 'Система',
            text: `🔔 Администратор совершил экстренный вызов для группы: ${group === 'all' ? 'всех участников' : group}.`,
            time: time
        };
        appData.messages.push(msg);
        saveLocalData(appData);

        if (group !== 'all') {
            const chatMap = {
                'common': 'messages',
                'chip_dale': 'chatChipDale',
                'squirrel': 'chatSquirrel'
            };
            const chatId = chatMap[group];
            if (chatId && appData[chatId]) {
                appData[chatId].push({
                    from: 'Система',
                    text: '🔔 Экстренный вызов от администратора!',
                    time: time
                });
                saveLocalData(appData);
                renderChat(chatId, getContainerId(chatId));
            }
        }

        alert(`📞 Экстренный вызов отправлен участникам: ${names}`);
        updateQuickPreview();
    }

    // =========================================================
    // 16. ЗАГРУЗКА СВОИХ МЕЛОДИЙ
    // =========================================================
    function loadCustomMelody(file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const name = prompt('Введите название мелодии:', file.name);
            if (!name) return;
            const url = e.target.result;
            appData.customMelodies.push({ name, url });
            saveLocalData(appData);
            renderMelodiesList();
            alert('Мелодия добавлена!');
        };
        reader.readAsDataURL(file);
    }

    function renderMelodiesList() {
        const container = document.querySelector('.melody-list');
        if (!container) return;
        // Сохраняем существующие элементы (встроенные мелодии) и добавляем пользовательские
        // Проще перестроить всё заново
        const all = getAllMelodies();
        container.innerHTML = '';
        // Встроенные (первые 4)
        const builtInKeys = ['chip', 'fun', 'work', 'calm'];
        const builtInNames = {
            chip: '🎵 Чип и Дейл (тема)',
            fun: '🎵 Весёлый грузчик',
            work: '🎵 Рабочий ритм',
            calm: '🎵 Спокойный вечер'
        };
        builtInKeys.forEach(key => {
            const div = document.createElement('div');
            div.className = 'melody-item';
            div.innerHTML = `<span>${builtInNames[key]}</span> <button data-melody="${key}" class="sound-enabled">Слушать</button>`;
            container.appendChild(div);
        });
        // Пользовательские
        const custom = appData.customMelodies || [];
        custom.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'melody-item';
            div.innerHTML = `<span>🎵 ${item.name}</span> <button data-melody="custom_${index}" class="sound-enabled">Слушать</button>`;
            container.appendChild(div);
        });
        // Добавляем кнопку загрузки
        const uploadDiv = document.createElement('div');
        uploadDiv.className = 'melody-item';
        uploadDiv.style.border = '2px dashed #2d7a2d';
        uploadDiv.innerHTML = `
            <span>➕ Загрузить свою мелодию (MP3)</span>
            <input type="file" id="melodyUploadInput" accept="audio/mpeg" style="display:none;" />
            <button class="sound-enabled" id="melodyUploadBtn" style="background:#2d7a2d; border:none; color:white; padding:6px 18px; border-radius:40px; cursor:pointer;">Выбрать файл</button>
        `;
        container.appendChild(uploadDiv);

        // Обработчик для кнопки загрузки
        const uploadBtn = document.getElementById('melodyUploadBtn');
        const uploadInput = document.getElementById('melodyUploadInput');
        if (uploadBtn && uploadInput) {
            uploadBtn.addEventListener('click', function () {
                uploadInput.click();
            });
            uploadInput.addEventListener('change', function (e) {
                if (this.files.length > 0) {
                    loadCustomMelody(this.files[0]);
                    this.value = '';
                }
            });
        }

        // Переназначаем обработчики для кнопок "Слушать"
        container.querySelectorAll('[data-melody]').forEach(btn => {
            btn.addEventListener('click', function () {
                playMelody(this.dataset.melody);
            });
        });
    }

    // =========================================================
    // 17. ЭКРАНЫ И НАВИГАЦИЯ
    // =========================================================
    const screens = {
        splash: document.getElementById('splash'),
        main: document.getElementById('main'),
        groupChat: document.getElementById('groupChat'),
        chatChipDale: document.getElementById('chatChipDale'),
        chatSquirrel: document.getElementById('chatSquirrel'),
        adminPanel: document.getElementById('adminPanel'),
        orders: document.getElementById('orders'),
        mapScreen: document.getElementById('mapScreen'),
        callScreen: document.getElementById('callScreen'),
        photoScreen: document.getElementById('photoScreen'),
        melodyScreen: document.getElementById('melodyScreen'),
        emojiScreen: document.getElementById('emojiScreen')
    };

    function showScreen(id) {
        Object.keys(screens).forEach(key => {
            screens[key].classList.toggle('active', key === id);
        });
        if (id === 'main') {
            updateMainUI();
            setTimeout(initMiniMap, 100);
            updateQuickPreview();
        }
        if (id === 'mapScreen') {
            setTimeout(() => {
                initFullMap();
                document.getElementById('routeInstructions').classList.remove('show');
                const locateBtn = document.getElementById('locateBtn');
                if (locateBtn && !locateBtn._listenerAdded) {
                    locateBtn.addEventListener('click', locateUser);
                    locateBtn._listenerAdded = true;
                }
            }, 150);
        }
        if (id === 'groupChat') renderChat('messages', 'groupChatMessages');
        if (id === 'chatChipDale') renderChat('chatChipDale', 'chatChipDaleMessages');
        if (id === 'chatSquirrel') renderChat('chatSquirrel', 'chatSquirrelMessages');
        if (id === 'adminPanel') renderMembers();
        if (id === 'orders') renderOrders();
        if (id === 'emojiScreen') renderEmojiScreen();
        if (id === 'melodyScreen') renderMelodiesList();
        if (id === 'callScreen') {
            const adminSection = document.getElementById('adminCallSection');
            if (currentUser && currentUser.isAdmin) {
                adminSection.style.display = 'block';
            } else {
                adminSection.style.display = 'none';
            }
        }
    }

    function updateMainUI() {
        const adminBtns = document.querySelectorAll('.admin-only');
        if (currentUser && currentUser.isAdmin) {
            adminBtns.forEach(btn => btn.style.display = 'flex');
        } else {
            adminBtns.forEach(btn => btn.style.display = 'none');
        }

        if (currentUser) {
            const chatBtns = document.querySelectorAll('.grid-menu .menu-btn[data-screen^="chat"]');
            if (currentUser.isAdmin) {
                chatBtns.forEach(btn => btn.style.display = 'flex');
            } else {
                const group = currentUser.group || 'common';
                chatBtns.forEach(btn => {
                    const screen = btn.dataset.screen;
                    if (group === 'common') {
                        btn.style.display = screen === 'groupChat' ? 'flex' : 'none';
                    } else if (group === 'chip_dale') {
                        btn.style.display = (screen === 'groupChat' || screen === 'chatChipDale') ? 'flex' : 'none';
                    } else if (group === 'squirrel') {
                        btn.style.display = (screen === 'groupChat' || screen === 'chatSquirrel') ? 'flex' : 'none';
                    }
                });
            }

            document.getElementById('greeting').textContent = currentUser.isAdmin ? 'Админ' : currentUser.name;
            const groupSpan = document.getElementById('userGroup');
            if (!currentUser.isAdmin) {
                const groupEmoji = {
                    'common': '🗣️',
                    'chip_dale': '🐿️',
                    'squirrel': '🐿️🐿️🐿️'
                }[currentUser.group] || '❓';
                const groupLabels = {
                    'common': 'Общий чат',
                    'chip_dale': 'Чип и Дейл',
                    'squirrel': 'Бурундуки'
                };
                const groupName = groupLabels[currentUser.group] || 'Общий чат';
                groupSpan.textContent = groupEmoji + ' ' + groupName;
            } else {
                groupSpan.textContent = '🔑 Админ';
            }
        }

        const adminSection = document.getElementById('adminCallSection');
        if (adminSection) {
            if (currentUser && currentUser.isAdmin) {
                adminSection.style.display = 'block';
            } else {
                adminSection.style.display = 'none';
            }
        }
    }

    function updateQuickPreview() {
        const msgs = appData.messages;
        if (msgs.length > 0) {
            const last = msgs[msgs.length - 1];
            document.getElementById('quickPreview').textContent = `${last.from}: ${last.text}`;
        } else {
            document.getElementById('quickPreview').textContent = 'Нет сообщений';
        }
    }

    // =========================================================
    // 18. НАВИГАЦИЯ ПО КНОПКАМ
    // =========================================================
    document.querySelectorAll('[data-screen]').forEach(btn => {
        btn.addEventListener('click', function (e) {
            const screen = this.dataset.screen;
            if (screen === 'adminPanel' || screen === 'orders') {
                if (!currentUser || !currentUser.isAdmin) {
                    alert('Доступ запрещён. Только для администратора.');
                    return;
                }
            }
            showScreen(screen);
        });
    });

    document.querySelectorAll('[data-back]').forEach(btn => {
        btn.addEventListener('click', function () {
            showScreen(this.dataset.back);
        });
    });

    // =========================================================
    // 19. АВТОРИЗАЦИЯ
    // =========================================================
    document.getElementById('loginBtn').addEventListener('click', function () {
        const nameInput = document.getElementById('loginName');
        const name = nameInput.value.trim();
        const errorDiv = document.getElementById('loginError');
        errorDiv.textContent = '';
        if (!name) { errorDiv.textContent = 'Введите имя'; return; }

        let user = appData.users.find(u => u.name.toLowerCase() === name.toLowerCase());
        if (!user) {
            user = { name: name, isAdmin: false, isBlocked: false, group: 'common' };
            appData.users.push(user);
            saveLocalData(appData);
        } else if (user.isBlocked) {
            errorDiv.textContent = 'Ваш аккаунт заблокирован администратором.';
            return;
        }

        if (user.isAdmin) {
            const pwd = prompt('Введите пароль администратора:');
            if (pwd !== appData.adminPassword) {
                errorDiv.textContent = 'Неверный пароль.';
                return;
            }
        }

        currentUser = user;
        document.getElementById('greeting').textContent = user.isAdmin ? 'Админ' : user.name;
        showScreen('main');
        requestNotificationPermission();
    });

    document.getElementById('loginName').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') document.getElementById('loginBtn').click();
    });

    document.getElementById('logoutBtn').addEventListener('click', function () {
        currentUser = null;
        melodyPlayer.pause();
        showScreen('splash');
        document.getElementById('loginName').value = '';
        document.getElementById('loginError').textContent = '';
    });

    // =========================================================
    // 20. ОТПРАВКА СООБЩЕНИЙ ИЗ ЧАТОВ
    // =========================================================
    document.getElementById('sendGroupMsgBtn').addEventListener('click', function () {
        sendMessage('messages', 'groupChatInput', 'groupChatMessages');
    });
    document.getElementById('groupChatInput').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') document.getElementById('sendGroupMsgBtn').click();
    });

    document.getElementById('sendChipDaleMsgBtn').addEventListener('click', function () {
        sendMessage('chatChipDale', 'chatChipDaleInput', 'chatChipDaleMessages');
    });
    document.getElementById('chatChipDaleInput').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') document.getElementById('sendChipDaleMsgBtn').click();
    });

    document.getElementById('sendSquirrelMsgBtn').addEventListener('click', function () {
        sendMessage('chatSquirrel', 'chatSquirrelInput', 'chatSquirrelMessages');
    });
    document.getElementById('chatSquirrelInput').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') document.getElementById('sendSquirrelMsgBtn').click();
    });

    document.getElementById('callBtnChat').addEventListener('click', function () {
        showScreen('callScreen');
    });
    document.getElementById('photoBtnChat').addEventListener('click', function () {
        showScreen('photoScreen');
    });

    // =========================================================
    // 21. КНОПКИ ЗАПИСИ ГОЛОСА
    // =========================================================
    document.querySelectorAll('.voice-btn').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            const targetChatId = this.dataset.target;
            if (!targetChatId) return;
            if (!currentUser) { alert('Сначала войдите'); return; }
            startRecording(targetChatId);
        });
    });
    document.getElementById('voiceRecordBtn').addEventListener('click', function (e) {
        e.preventDefault();
        if (!currentUser) { alert('Сначала войдите'); return; }
        startRecording('messages');
    });

    // =========================================================
    // 22. КНОПКИ КАРТЫ
    // =========================================================
    document.getElementById('buildRouteBtn').addEventListener('click', function () {
        const address = document.getElementById('routeAddress').value.trim();
        if (!address) { alert('Введите адрес'); return; }
        buildRoute(address);
    });
    document.getElementById('routeAddress').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') document.getElementById('buildRouteBtn').click();
    });
    document.getElementById('clearRouteBtn').addEventListener('click', function () {
        if (routingControl && fullMapInstance) {
            fullMapInstance.removeControl(routingControl);
            routingControl = null;
        }
        document.getElementById('routeInstructions').classList.remove('show');
        document.getElementById('instructionsContent').innerHTML = '';
        document.getElementById('routeAddress').value = '';
    });

    // =========================================================
    // 23. ОСТАЛЬНЫЕ КНОПКИ
    // =========================================================
    document.getElementById('callNowBtn').addEventListener('click', function () {
        alert('📞 Вызов диспетчера (администратора)... (симуляция)');
    });

    document.getElementById('photoInput').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function (ev) {
                document.getElementById('photoPreview').innerHTML = `<img src="${ev.target.result}" alt="Фото" style="max-width:100%; border-radius:16px;">`;
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('sendPhotoBtn').addEventListener('click', function () {
        const preview = document.getElementById('photoPreview');
        if (preview.innerHTML.trim() === '') { alert('Сначала выберите фото'); return; }
        const now = new Date();
        const time = now.toLocaleTimeString();
        appData.messages.push({ from: currentUser ? currentUser.name : 'Пользователь', text: '📷 Отправил фото', time: time });
        saveLocalData(appData);
        preview.innerHTML = '';
        document.getElementById('photoInput').value = '';
        alert('Фото отправлено в общий чат!');
        renderChat('messages', 'groupChatMessages');
        updateQuickPreview();
    });

    document.getElementById('soundToggle').addEventListener('click', toggleSound);

    // =========================================================
    // 24. ОБРАБОТЧИКИ ЭКСТРЕННОГО ВЫЗОВА
    // =========================================================
    document.getElementById('emergencyCallBtn').addEventListener('click', function () {
        if (!currentUser || !currentUser.isAdmin) {
            alert('Доступ только для администратора.');
            return;
        }
        const group = document.getElementById('emergencyGroup').value;
        emergencyCall(group);
    });

    document.getElementById('emergencyCallBtn2').addEventListener('click', function () {
        if (!currentUser || !currentUser.isAdmin) {
            alert('Доступ только для администратора.');
            return;
        }
        const group = document.getElementById('emergencyGroupCall').value;
        emergencyCall(group);
    });

    // =========================================================
    // 25. ИНИЦИАЛИЗАЦИЯ
    // =========================================================
    window.addEventListener('load', function () {
        initEmojiPickers();
        renderEmojiScreen();
        showScreen('splash');
        setTimeout(() => {
            if (!melodyStarted && isSoundOn) {
                startSplashMelody();
            }
        }, 1500);
    });

    window.addEventListener('resize', function () {
        if (miniMapInstance) miniMapInstance.invalidateSize();
        if (fullMapInstance) fullMapInstance.invalidateSize();
    });

})();