(function() {
    'use strict';

    // ---------- ДАННЫЕ ----------
    const chatData = {
        chip: { title: 'Чип', messages: [{ from: 'Чип', text: 'Привет, команда!', time: '12:05' }] },
        dale: { title: 'Дейл', messages: [{ from: 'Дейл', text: 'Готовы к работе?', time: '12:10' }] },
        squirrel: { title: 'Бурундуки', messages: [{ from: 'Сэм', text: 'Все на месте!', time: '12:15' }] },
        smoke: { title: 'Курилка', messages: [{ from: 'Вася', text: 'Перекур 5 минут', time: '12:20' }] }
    };

    let members = ['Чип', 'Дейл', 'Сэм', 'Вася', 'Петя', 'Олег'];
    let currentChat = 'smoke';
    let isAdmin = false;

    // Карты
    let miniMapInstance = null;
    let fullMapInstance = null;

    const melodyPlayer = document.getElementById('melodyPlayer');

    // ---------- ЭКРАНЫ ----------
    const screens = {
        splash: document.getElementById('splash'),
        main: document.getElementById('main'),
        chatScreen: document.getElementById('chatScreen'),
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
        if (id === 'main') setTimeout(initMiniMap, 100);
        if (id === 'mapScreen') setTimeout(initFullMap, 150);
        if (id === 'chatScreen') renderChat(currentChat);
        if (id === 'adminPanel') renderMembers();
    }

    // ---------- НАВИГАЦИЯ ----------
    document.querySelectorAll('[data-screen]').forEach(btn => {
        btn.addEventListener('click', function(e) {
            const screen = this.dataset.screen;
            if (screen === 'adminPanel') {
                if (!isAdmin) {
                    alert('Доступ только для администратора! (дважды кликните по заголовку "Грузчики" для входа в админ-режим)');
                    return;
                }
                showScreen('adminPanel');
            } else if (['chipChat','daleChat','squirrelChat','smokeChat'].includes(screen)) {
                const map = { chipChat:'chip', daleChat:'dale', squirrelChat:'squirrel', smokeChat:'smoke' };
                currentChat = map[screen];
                showScreen('chatScreen');
            } else {
                showScreen(screen);
            }
        });
    });

    document.querySelectorAll('[data-back]').forEach(btn => {
        btn.addEventListener('click', function() {
            showScreen(this.dataset.back);
        });
    });

    // Вход
    document.getElementById('enterBtn').addEventListener('click', function() {
        showScreen('main');
        initMiniMap();
        updateQuickPreview();
    });

    // Выход
    document.getElementById('logoutBtn').addEventListener('click', function() {
        showScreen('splash');
    });

    // Админ-режим (двойной клик по заголовку)
    document.querySelector('#main .header h2').addEventListener('dblclick', function() {
        isAdmin = !isAdmin;
        const btn = document.getElementById('adminMenuBtn');
        if (isAdmin) {
            btn.style.display = 'flex';
            alert('Вы вошли как администратор! Кнопка Админ видна.');
        } else {
            btn.style.display = 'none';
            alert('Админ-режим отключён.');
        }
    });
    document.getElementById('adminMenuBtn').style.display = 'none';

    // ---------- ЧАТ ----------
    function renderChat(chatKey) {
        const data = chatData[chatKey];
        if (!data) return;
        document.getElementById('chatTitle').textContent = data.title;
        document.getElementById('chatBadge').textContent = 'Группа';

        const container = document.getElementById('chatMessages');
        container.innerHTML = '';
        data.messages.forEach(msg => {
            const div = document.createElement('div');
            div.className = 'chat-msg';
            if (msg.from === 'Вы') div.classList.add('self');
            div.innerHTML = `<span class="sender">${msg.from}</span> ${msg.text} <span class="time">${msg.time}</span>`;
            container.appendChild(div);
        });
        container.scrollTop = container.scrollHeight;
        updateQuickPreview();
    }

    document.getElementById('sendMsgBtn').addEventListener('click', function() {
        const input = document.getElementById('chatInput');
        const text = input.value.trim();
        if (!text) return;
        const data = chatData[currentChat];
        if (!data) return;
        const now = new Date();
        const time = now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0');
        data.messages.push({ from: 'Вы', text: text, time: time });
        input.value = '';
        renderChat(currentChat);
    });

    document.getElementById('chatInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') document.getElementById('sendMsgBtn').click();
    });

    document.querySelectorAll('#emojiPicker span').forEach(el => {
        el.addEventListener('click', function() {
            document.getElementById('chatInput').value += this.textContent;
        });
    });

    document.getElementById('callBtnChat').addEventListener('click', function() {
        showScreen('callScreen');
    });
    document.getElementById('photoBtnChat').addEventListener('click', function() {
        showScreen('photoScreen');
    });

    // ---------- АДМИНКА ----------
    function renderMembers() {
        const list = document.getElementById('memberList');
        list.innerHTML = '';
        members.forEach((name, idx) => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${name}</span> <button data-idx="${idx}">Удалить</button>`;
            list.appendChild(li);
        });
        list.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', function() {
                const idx = parseInt(this.dataset.idx);
                members.splice(idx, 1);
                renderMembers();
            });
        });
    }

    document.getElementById('addMemberBtn').addEventListener('click', function() {
        const input = document.getElementById('newMemberName');
        const name = input.value.trim();
        if (name && !members.includes(name)) {
            members.push(name);
            renderMembers();
            input.value = '';
        } else {
            alert('Введите уникальное имя');
        }
    });

    // ---------- КАРТЫ (Казань) ----------
    const KAZAN_COORDS = [55.796, 49.108];

    function initMiniMap() {
        const container = document.getElementById('miniMap');
        if (!container) return;
        if (miniMapInstance) {
            miniMapInstance.invalidateSize();
            return;
        }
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
        if (fullMapInstance) {
            fullMapInstance.invalidateSize();
            return;
        }
        fullMapInstance = L.map('fullMap').setView(KAZAN_COORDS, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap'
        }).addTo(fullMapInstance);
        // Добавим несколько маркеров по Казани
        L.marker([55.796, 49.108]).addTo(fullMapInstance).bindPopup('🏢 Склад Чип и Дейл');
        L.marker([55.810, 49.120]).addTo(fullMapInstance).bindPopup('🚚 Пункт выгрузки');
        L.marker([55.780, 49.095]).addTo(fullMapInstance).bindPopup('📦 Дополнительный склад');
        L.marker([55.790, 49.130]).addTo(fullMapInstance).bindPopup('🏭 Производство');
    }

    // ---------- ЗВОНКИ ----------
    document.getElementById('callNowBtn').addEventListener('click', function() {
        alert('📞 Вызов диспетчера... (симуляция)');
    });

    // ---------- ФОТО ----------
    document.getElementById('photoInput').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(ev) {
                document.getElementById('photoPreview').innerHTML = `<img src="${ev.target.result}" alt="Фото" style="max-width:100%; border-radius:16px;">`;
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('sendPhotoBtn').addEventListener('click', function() {
        const preview = document.getElementById('photoPreview');
        if (preview.innerHTML.trim() === '') {
            alert('Сначала выберите фото');
            return;
        }
        const data = chatData['smoke'];
        if (data) {
            data.messages.push({ from: 'Вы', text: '📷 Отправил фото', time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) });
            renderChat('smoke');
            preview.innerHTML = '';
            document.getElementById('photoInput').value = '';
            alert('Фото отправлено в Курилку!');
            updateQuickPreview();
        }
    });

    // ---------- МЕЛОДИИ ----------
    const melodies = {
        1: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        2: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        3: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        4: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
    };

    document.querySelectorAll('[data-melody]').forEach(btn => {
        btn.addEventListener('click', function() {
            const key = this.dataset.melody;
            const url = melodies[key];
            if (url) {
                melodyPlayer.src = url;
                melodyPlayer.play();
                document.getElementById('currentMelody').textContent = this.previousElementSibling.textContent.trim();
            }
        });
    });

    // ---------- ЭМОДЗИ (копирование) ----------
    document.querySelectorAll('#emojiScreen div[style*="grid"] span').forEach(el => {
        el.addEventListener('click', function() {
            const emoji = this.textContent;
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
    });

    // ---------- ОБНОВЛЕНИЕ ПРЕВЬЮ ----------
    function updateQuickPreview() {
        const smoke = chatData['smoke'];
        if (smoke && smoke.messages.length > 0) {
            const last = smoke.messages[smoke.messages.length - 1];
            document.getElementById('quickPreview').textContent = `${last.from}: ${last.text}`;
        } else {
            document.getElementById('quickPreview').textContent = 'Нет сообщений';
        }
    }

    // ---------- ИНИЦИАЛИЗАЦИЯ ----------
    showScreen('splash');
    window.addEventListener('load', function() {
        setTimeout(initMiniMap, 300);
    });
    window.addEventListener('resize', function() {
        if (miniMapInstance) miniMapInstance.invalidateSize();
        if (fullMapInstance) fullMapInstance.invalidateSize();
    });
})();