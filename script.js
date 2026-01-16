// ===============================================
//   PLAYER CLASS WITH COMPLETE FEATURES
// ===============================================
class Player {
    constructor(name, age, position, id = null, goals = 0, assists = 0, lastUpdated = null, rating = 0, history = []) {
        this.id = id || Player.generateID();
        this.name = name;
        this.age = Number(age);
        this.position = position;
        this.goals = goals;
        this.assists = assists;
        this.lastUpdated = lastUpdated ? new Date(lastUpdated) : new Date();
        this.rating = rating;
        this.history = history || [];
        this.addToHistory(`تم إنشاء الملف - العمر: ${age}, المركز: ${position}`);
    }

    scoreGoal() {
        this.goals++;
        this.updateRating();
        this.updateTime();
        this.addToHistory(`⚽ سجل هدف (الإجمالي: ${this.goals})`);
    }

    removeGoal() {
        if (this.goals > 0) {
            this.goals--;
            this.updateRating();
            this.updateTime();
            this.addToHistory(`❌ حذف هدف (الإجمالي: ${this.goals})`);
            return true;
        }
        return false;
    }

    makeAssist() {
        this.assists++;
        this.updateRating();
        this.updateTime();
        this.addToHistory(`🎯 تمريرة حاسمة (الإجمالي: ${this.assists})`);
    }

    removeAssist() {
        if (this.assists > 0) {
            this.assists--;
            this.updateRating();
            this.updateTime();
            this.addToHistory(`❌ حذف تمريرة (الإجمالي: ${this.assists})`);
            return true;
        }
        return false;
    }

    updatePlayer(age, position) {
        const oldAge = this.age;
        const oldPosition = this.position;
        this.age = Number(age);
        this.position = position;
        this.updateTime();
        this.addToHistory(`تحديث البيانات: العمر من ${oldAge} إلى ${age}، المركز من ${oldPosition} إلى ${position}`);
    }

    updateRating() {
        const totalPerformance = this.goals + this.assists;
        this.rating = Math.min(5, Math.max(0, (totalPerformance / 10) * 5));
    }

    updateTime() {
        this.lastUpdated = new Date();
    }

    addToHistory(action) {
        this.history.push({
            action: action,
            timestamp: new Date().toLocaleString('ar-EG')
        });
        // احفظ آخر 50 حدث فقط
        if (this.history.length > 50) {
            this.history.shift();
        }
    }

    getStarRating() {
        const stars = Math.round(this.rating);
        return '⭐'.repeat(stars) + '☆'.repeat(5 - stars);
    }

    static generateID() {
        Player.lastID++;
        localStorage.setItem("playersLastID", Player.lastID);
        return Player.lastID;
    }
}

Player.lastID = Number(localStorage.getItem("playersLastID")) || 0;

// ===============================================
//   APP STATE & VARIABLES
// ===============================================
let players = [];
let deletedPlayer = null;
let currentSearchTerm = '';
let currentPositionFilter = '';
let currentSortType = 'default';
let matches = [];
let currentMatchId = null;

// DOM Elements
const elements = {
    // General
    container: document.querySelector('.container'),
    toast: document.getElementById('toast'),
    
    // Statistics
    totalPlayersCount: document.getElementById('totalPlayersCount'),
    totalGoals: document.getElementById('totalGoals'),
    totalAssists: document.getElementById('totalAssists'),
    averageRating: document.getElementById('averageRating'),
    
    // Form & Controls
    nameInput: document.getElementById('name'),
    ageInput: document.getElementById('age'),
    positionSelect: document.getElementById('position'),
    addBtn: document.getElementById('addBtn'),
    
    // Search & Filter
    searchInput: document.getElementById('searchInput'),
    searchResults: document.getElementById('searchResults'),
    positionFilter: document.getElementById('positionFilter'),
    sortSelect: document.getElementById('sortSelect'),
    
    // Players List
    playersList: document.getElementById('playersList'),
    
    // Undo
    undoContainer: document.getElementById('undoContainer'),
    undoBtn: document.getElementById('undoBtn'),
    
    // Dark Mode
    darkModeBtn: document.getElementById('darkModeToggle'),
    
    // Modals
    editModal: document.getElementById('editModal'),
    historyModal: document.getElementById('historyModal'),
    confirmModal: document.getElementById('confirmModal'),
    matchDetailsModal: document.getElementById('matchDetailsModal'),
    matchNotificationModal: document.getElementById('matchNotificationModal'),
    
    // Modal Elements
    editForm: document.getElementById('editForm'),
    editName: document.getElementById('editName'),
    editAge: document.getElementById('editAge'),
    editPosition: document.getElementById('editPosition'),
    historyContent: document.getElementById('historyContent'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    
    // Import/Export
    exportBtn: document.getElementById('exportBtn'),
    importBtn: document.getElementById('importBtn'),
    importFile: document.getElementById('importFile'),
    
    // Match Elements
    matchTitle: document.getElementById('matchTitle'),
    matchDateTime: document.getElementById('matchDateTime'),
    matchType: document.getElementById('matchType'),
    addMatchBtn: document.getElementById('addMatchBtn'),
    matchesList: document.getElementById('matchesList'),
    matchDetailsContent: document.getElementById('matchDetailsContent'),
    matchDetailsTitle: document.getElementById('matchDetailsTitle'),
    deleteMatchBtn: document.getElementById('deleteMatchBtn'),
    matchNotificationContent: document.getElementById('notificationContent'),
    notificationClose: document.getElementById('notificationClose'),
};

// ===============================================
//   MATCH TIPS & GUIDELINES
// ===============================================
const matchTips = {
    قبل: [
        '🏃 قم بتمرين احماء لمدة 10-15 دقيقة',
        '💧 اشرب كمية كافية من الماء',
        '🍽️ تناول وجبة خفيفة قبل ساعتين',
        '🧠 ركز عقليًا وتصور اللعب',
        '⏰ تأكد من حضورك في الوقت المحدد'
    ],
    أثناء: [
        '⚽ ركز على الكرة والتمريرات',
        '📍 خذ موقعك الصحيح بحسب مركزك',
        '🤝 تواصل مع فريقك باستمرار',
        '💪 حافظ على تركيزك للـ 90 دقيقة',
        '🏃 تحرك دفاعًا وهجومًا حسب الحاجة'
    ],
    بعد: [
        '💨 قم بتمرين تهدئة لمدة 5 دقائق',
        '💧 اشرب الماء لتعويض السوائل المفقودة',
        '🛀 استرخِ واستحم',
        '🧊 استخدم ثلج للعضلات المتعبة إن لزم',
        '🥗 تناول وجبة صحية غنية بالبروتين'
    ]
};

// ===============================================
//   MATCH CLASS
// ===============================================
class Match {
    constructor(title, dateTime, type, id = null) {
        this.id = id || Date.now();
        this.title = title;
        this.dateTime = new Date(dateTime);
        this.type = type;
        this.createdAt = new Date();
    }

    getStatus() {
        const now = new Date();
        const diff = this.dateTime - now;
        const minutes = Math.floor(diff / 60000);

        if (diff < 0) return 'passed';
        if (minutes <= 30) return 'soon';
        return 'upcoming';
    }

    getTimeString() {
        return this.dateTime.toLocaleString('ar-EG', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    getTimeRemaining() {
        const now = new Date();
        const diff = this.dateTime - now;

        if (diff < 0) return 'انتهت المباراة';

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);

        if (days > 0) return `${days} يوم و ${hours} ساعة`;
        if (hours > 0) return `${hours} ساعة و ${minutes} دقيقة`;
        return `${minutes} دقيقة`;
    }
}
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    loadMatches();
    initializeDarkMode();
    attachEventListeners();
    renderPlayers();
    renderMatches();
    updateStatistics();
    startMatchNotificationChecker();
});

// ===============================================
//   DARK MODE
// ===============================================
function initializeDarkMode() {
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        elements.darkModeBtn.textContent = '☀️';
    }
}

elements.darkModeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDarkMode = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDarkMode);
    elements.darkModeBtn.textContent = isDarkMode ? '☀️' : '🌙';
});

// ===============================================
//   EVENT LISTENERS
// ===============================================
function attachEventListeners() {
    // Add Player
    elements.addBtn.addEventListener('click', addPlayer);
    elements.nameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addPlayer();
    });

    // Search
    elements.searchInput.addEventListener('input', handleSearch);
    elements.searchInput.addEventListener('blur', () => {
        setTimeout(() => {
            elements.searchResults.classList.remove('active');
        }, 200);
    });

    // Filter & Sort
    elements.positionFilter.addEventListener('change', handleFilter);
    elements.sortSelect.addEventListener('change', handleSort);

    // Undo
    elements.undoBtn.addEventListener('click', undoDelete);

    // Modal Close
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });

    document.getElementById('confirmNo').addEventListener('click', () => {
        elements.confirmModal.style.display = 'none';
    });

    // Edit Form
    elements.editForm.addEventListener('submit', savePlayerEdit);

    // Import/Export
    elements.exportBtn.addEventListener('click', exportPlayers);
    elements.importBtn.addEventListener('click', () => elements.importFile.click());
    elements.importFile.addEventListener('change', importPlayers);

    // Click outside modal
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });

    // Match Events
    attachMatchEventListeners();
    elements.deleteMatchBtn.addEventListener('click', deleteMatch);
}

// ===============================================
//   ADD PLAYER WITH VALIDATION
// ===============================================
function addPlayer() {
    const name = elements.nameInput.value.trim();
    const age = elements.ageInput.value.trim();
    const position = elements.positionSelect.value;

    // Validation
    if (!name) {
        showToast('❌ يرجى إدخال اسم اللاعب', 'error');
        return;
    }

    if (!age) {
        showToast('❌ يرجى إدخال العمر', 'error');
        return;
    }

    const ageNum = Number(age);
    if (ageNum < 8 || ageNum > 50) {
        showToast('❌ العمر يجب أن يكون بين 15 و 50 سنة', 'error');
        return;
    }

    if (!position) {
        showToast('❌ يرجى اختيار المركز', 'error');
        return;
    }

    // Check if player already exists
    if (players.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        showToast('⚠️ هذا اللاعب موجود بالفعل', 'warning');
        return;
    }

    const player = new Player(name, ageNum, position);
    players.push(player);
    
    saveToLocalStorage();
    clearInputs();
    renderPlayers();
    updateStatistics();
    showToast(`✅ تم إضافة ${name} بنجاح`, 'success');
}

// ===============================================
//   SEARCH FUNCTIONALITY
// ===============================================
function handleSearch(e) {
    currentSearchTerm = e.target.value.toLowerCase().trim();
    
    if (!currentSearchTerm) {
        elements.searchResults.classList.remove('active');
        renderPlayers();
        return;
    }

    const filtered = players.filter(p => 
        p.name.toLowerCase().includes(currentSearchTerm)
    );

    if (filtered.length === 0) {
        elements.searchResults.innerHTML = '<div class="search-result-item">لم يتم العثور على نتائج</div>';
    } else {
        elements.searchResults.innerHTML = filtered.map(p => `
            <div class="search-result-item" onclick="selectPlayerFromSearch(${p.id})">
                ${p.name} - ${p.position}
            </div>
        `).join('');
    }

    elements.searchResults.classList.add('active');
    renderPlayers(filtered);
}

function selectPlayerFromSearch(playerId) {
    elements.searchInput.blur();
    const player = players.find(p => p.id === playerId);
    if (player) {
        showToast(`تم اختيار: ${player.name}`, 'info');
    }
}

// ===============================================
//   FILTER & SORT
// ===============================================
function handleFilter(e) {
    currentPositionFilter = e.target.value;
    applyFiltersAndSort();
}

function handleSort(e) {
    currentSortType = e.target.value;
    applyFiltersAndSort();
}

function applyFiltersAndSort() {
    let filtered = players;

    // Apply position filter
    if (currentPositionFilter) {
        filtered = filtered.filter(p => p.position === currentPositionFilter);
    }

    // Apply search filter
    if (currentSearchTerm) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(currentSearchTerm)
        );
    }

    // Apply sorting
    switch (currentSortType) {
        case 'rating':
            filtered.sort((a, b) => b.rating - a.rating);
            break;
        case 'goals':
            filtered.sort((a, b) => b.goals - a.goals);
            break;
        case 'age':
            filtered.sort((a, b) => a.age - b.age);
            break;
        case 'name':
            filtered.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
            break;
        default:
            // Keep original order
            break;
    }

    renderPlayers(filtered);
}

// ===============================================
//   RENDER PLAYERS
// ===============================================
function renderPlayers(playersToRender = players) {
    elements.playersList.innerHTML = '';

    if (playersToRender.length === 0) {
        elements.playersList.innerHTML = '<div style="text-align: center; padding: 40px; color: #999;">لا توجد لاعبين</div>';
        return;
    }

    playersToRender.forEach((player, index) => {
        const positionClass = {
            'حارس': 'goalkeeper',
            'دفاع': 'defense',
            'وسط': 'midfield',
            'مهاجم': 'striker'
        }[player.position] || '';

        const playerCard = document.createElement('div');
        playerCard.className = `player ${positionClass}`;
        playerCard.id = `player-${player.id}`;
        playerCard.draggable = true;

        playerCard.innerHTML = `
            <div class="player-header">
                <span class="player-name">${player.name}</span>
                <span class="player-rating">${player.getStarRating()}</span>
            </div>
            
            <div class="player-stats">
                <div class="stat-item">
                    <span class="stat-item-label">المركز</span>
                    <span class="stat-item-value">${player.position}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-item-label">العمر</span>
                    <span class="stat-item-value">${player.age}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-item-label">🎯 الأهداف</span>
                    <span class="stat-item-value">${player.goals}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-item-label">⚡ التمريرات</span>
                    <span class="stat-item-value">${player.assists}</span>
                </div>
            </div>

            <div class="player-actions">
                <button class="player-btn action-goal" onclick="addGoal(${player.id})">⚽ +هدف</button>
                <button class="player-btn action-goal-minus" onclick="removeGoal(${player.id})">🎯 -هدف</button>
                <button class="player-btn action-assist" onclick="addAssist(${player.id})">🎪 +تمريرة</button>
                <button class="player-btn action-assist-minus" onclick="removeAssist(${player.id})">❌ -تمريرة</button>
                <button class="player-btn action-edit" onclick="openEditModal(${player.id})">✏️ تعديل</button>
                <button class="player-btn action-history" onclick="showHistory(${player.id})">📜 السجل</button>
                <button class="player-btn action-delete" onclick="deletePlayer(${player.id})">🗑️ حذف</button>
            </div>
        `;

        // Drag & Drop events
        playerCard.addEventListener('dragstart', handleDragStart);
        playerCard.addEventListener('dragend', handleDragEnd);
        playerCard.addEventListener('dragover', handleDragOver);
        playerCard.addEventListener('drop', handleDrop);

        elements.playersList.appendChild(playerCard);
    });
}

// ===============================================
//   PLAYER ACTIONS
// ===============================================
function addGoal(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        player.scoreGoal();
        saveToLocalStorage();
        renderPlayers();
        updateStatistics();
        showToast(`⚽ ${player.name} سجل هدف!`, 'success');
    }
}

function removeGoal(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        if (player.removeGoal()) {
            saveToLocalStorage();
            renderPlayers();
            updateStatistics();
            showToast(`❌ تم حذف هدف من ${player.name}`, 'warning');
        } else {
            showToast(`⚠️ ${player.name} لم يسجل أي أهداف بعد`, 'warning');
        }
    }
}

function addAssist(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        player.makeAssist();
        saveToLocalStorage();
        renderPlayers();
        updateStatistics();
        showToast(`🎯 ${player.name} صنع تمريرة حاسمة!`, 'success');
    }
}

function removeAssist(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        if (player.removeAssist()) {
            saveToLocalStorage();
            renderPlayers();
            updateStatistics();
            showToast(`❌ تم حذف تمريرة من ${player.name}`, 'warning');
        } else {
            showToast(`⚠️ ${player.name} لم يسجل أي تمريرات بعد`, 'warning');
        }
    }
}

function openEditModal(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        document.getElementById('editId').value = player.id;
        elements.editName.value = player.name;
        elements.editAge.value = player.age;
        elements.editPosition.value = player.position;
        elements.editModal.style.display = 'flex';
    }
}

function savePlayerEdit(e) {
    e.preventDefault();
    
    const id = Number(document.getElementById('editId').value);
    const newName = elements.editName.value.trim();
    const newAge = elements.editAge.value.trim();
    const newPosition = elements.editPosition.value;

    // Validation
    if (!newName || !newAge || !newPosition) {
        showToast('❌ يرجى ملء جميع الحقول', 'error');
        return;
    }

    const ageNum = Number(newAge);
    if (ageNum < 8 || ageNum > 50) {
        showToast('❌ العمر يجب أن يكون بين 8 و 50 سنة', 'error');
        return;
    }

    const player = players.find(p => p.id === id);
    if (player) {
        player.updatePlayer(ageNum, newPosition);
        if (player.name !== newName) {
            player.addToHistory(`تغيير الاسم من ${player.name} إلى ${newName}`);
            player.name = newName;
        }
        saveToLocalStorage();
        renderPlayers();
        updateStatistics();
        elements.editModal.style.display = 'none';
        showToast('✅ تم تحديث بيانات اللاعب بنجاح', 'success');
    }
}

function showHistory(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        const historyHTML = player.history.length > 0 
            ? player.history.map(item => `
                <div class="history-item">
                    <span class="history-time">${item.timestamp}</span>
                    <span class="history-action">${item.action}</span>
                </div>
            `).join('')
            : '<div class="history-item">لا توجد عمليات سابقة</div>';
        
        elements.historyContent.innerHTML = `
            <h3>${player.name}</h3>
            ${historyHTML}
        `;
        elements.historyModal.style.display = 'flex';
    }
}

function deletePlayer(playerId) {
    const player = players.find(p => p.id === playerId);
    if (player) {
        elements.confirmTitle.textContent = '🗑️ تأكيد الحذف';
        elements.confirmMessage.textContent = `هل تريد حذف ${player.name}؟`;
        
        document.getElementById('confirmYes').onclick = () => {
            confirmDelete(playerId);
        };
        
        elements.confirmModal.style.display = 'flex';
    }
}

function confirmDelete(playerId) {
    const playerIndex = players.findIndex(p => p.id === playerId);
    if (playerIndex > -1) {
        deletedPlayer = players[playerIndex];
        players.splice(playerIndex, 1);
        
        saveToLocalStorage();
        renderPlayers();
        updateStatistics();
        elements.confirmModal.style.display = 'none';
        
        // Show undo button
        elements.undoContainer.style.display = 'block';
        showToast(`🗑️ تم حذف ${deletedPlayer.name}`, 'warning');

        // Auto-hide undo after 10 seconds
        setTimeout(() => {
            if (deletedPlayer) {
                deletedPlayer = null;
                elements.undoContainer.style.display = 'none';
            }
        }, 10000);
    }
}

function undoDelete() {
    if (deletedPlayer) {
        players.push(deletedPlayer);
        saveToLocalStorage();
        renderPlayers();
        updateStatistics();
        elements.undoContainer.style.display = 'none';
        deletedPlayer = null;
        showToast('↩️ تم استرجاع اللاعب بنجاح', 'success');
    }
}

// ===============================================
//   DRAG & DROP
// ===============================================
let draggedElement = null;

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (this !== draggedElement) {
        this.style.borderTop = '3px dashed var(--primary-color)';
    }
}

function handleDrop(e) {
    e.preventDefault();
    
    if (this !== draggedElement) {
        // Swap order
        const allCards = Array.from(elements.playersList.children);
        const draggedIndex = allCards.indexOf(draggedElement);
        const targetIndex = allCards.indexOf(this);
        
        [players[draggedIndex], players[targetIndex]] = [players[targetIndex], players[draggedIndex]];
        
        saveToLocalStorage();
        renderPlayers();
    }
    
    this.style.borderTop = '';
}

// ===============================================
//   IMPORT/EXPORT
// ===============================================
function exportPlayers() {
    const dataToExport = {
        version: '1.0',
        exportDate: new Date().toLocaleString('ar-EG'),
        players: players
    };

    const dataStr = JSON.stringify(dataToExport, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `فريق_كرة_القدم_${new Date().toLocaleDateString('ar-EG')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('✅ تم تصدير البيانات بنجاح', 'success');
}

function importPlayers(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            
            if (!importedData.players || !Array.isArray(importedData.players)) {
                showToast('❌ صيغة الملف غير صحيحة', 'error');
                return;
            }

            // Replace current players with imported ones
            players = importedData.players.map(p => 
                new Player(p.name, p.age, p.position, p.id, p.goals, p.assists, p.lastUpdated, p.rating, p.history)
            );

            // Update lastID
            const maxId = Math.max(...players.map(p => p.id), 0);
            Player.lastID = maxId;
            localStorage.setItem("playersLastID", Player.lastID);

            saveToLocalStorage();
            renderPlayers();
            updateStatistics();
            showToast('✅ تم استيراد البيانات بنجاح', 'success');
        } catch (error) {
            showToast('❌ خطأ في قراءة الملف', 'error');
            console.error(error);
        }
    };
    reader.readAsText(file);

    // Reset file input
    elements.importFile.value = '';
}

// ===============================================
//   STATISTICS
// ===============================================
function updateStatistics() {
    const totalPlayers = players.length;
    const totalGoals = players.reduce((sum, p) => sum + p.goals, 0);
    const totalAssists = players.reduce((sum, p) => sum + p.assists, 0);
    const averageRating = totalPlayers > 0 
        ? (players.reduce((sum, p) => sum + p.rating, 0) / totalPlayers).toFixed(1)
        : 0;

    elements.totalPlayersCount.textContent = totalPlayers;
    elements.totalGoals.textContent = totalGoals;
    elements.totalAssists.textContent = totalAssists;
    elements.averageRating.textContent = averageRating;
}

// ===============================================
//   STORAGE
// ===============================================
function saveToLocalStorage() {
    localStorage.setItem("playersData", JSON.stringify(players));
}

function loadFromLocalStorage() {
    const data = JSON.parse(localStorage.getItem("playersData")) || [];
    players = data.map(p => 
        new Player(p.name, p.age, p.position, p.id, p.goals, p.assists, p.lastUpdated, p.rating, p.history)
    );
}

function clearInputs() {
    elements.nameInput.value = '';
    elements.ageInput.value = '';
    elements.positionSelect.value = '';
    elements.nameInput.focus();
}

// ===============================================
//   NOTIFICATIONS
// ===============================================
function showToast(message, type = 'info') {
    elements.toast.textContent = message;
    elements.toast.className = `toast show ${type}`;

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// ===============================================
//   MATCH MANAGEMENT FUNCTIONS
// ===============================================
function attachMatchEventListeners() {
    elements.addMatchBtn.addEventListener('click', addMatch);
    elements.notificationClose.addEventListener('click', closeNotification);
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) modal.style.display = 'none';
        });
    });
}

function addMatch() {
    const title = elements.matchTitle.value.trim();
    const dateTime = elements.matchDateTime.value;
    const type = elements.matchType.value;

    if (!title) {
        showToast('❌ يرجى إدخال عنوان المباراة/التدريب', 'error');
        return;
    }

    if (!dateTime) {
        showToast('❌ يرجى اختيار التاريخ والوقت', 'error');
        return;
    }

    if (!type) {
        showToast('❌ يرجى اختيار نوع الحدث', 'error');
        return;
    }

    const match = new Match(title, dateTime, type);
    matches.push(match);
    saveMatches();
    renderMatches();

    // Clear inputs
    elements.matchTitle.value = '';
    elements.matchDateTime.value = '';
    elements.matchType.value = '';

    showToast(`✅ تم إضافة ${type} بنجاح!`, 'success');
}

function renderMatches() {
    if (matches.length === 0) {
        elements.matchesList.innerHTML = '<div class="no-matches">لا توجد مباريات قادمة 📋</div>';
        return;
    }

    // Sort matches by date
    const sorted = [...matches].sort((a, b) => a.dateTime - b.dateTime);

    elements.matchesList.innerHTML = sorted.map(match => {
        const status = match.getStatus();
        const statusEmoji = status === 'passed' ? '✅' : status === 'soon' ? '🔔' : '📅';
        const statusText = status === 'passed' ? 'انتهت' : status === 'soon' ? 'قريبة جداً' : 'قادمة';
        const typeIcon = match.type === 'مباراة' ? '⚽' : '🏋️';

        return `
            <div class="match-card ${match.type === 'مباراة' ? 'match' : 'training'}" onclick="showMatchDetails(${match.id})">
                <div class="match-card-header">
                    <span class="match-card-title">${match.title}</span>
                    <span class="match-type-badge ${match.type === 'مباراة' ? 'match' : 'training'}">${typeIcon} ${match.type}</span>
                </div>
                <div class="match-time">📅 ${match.getTimeString()}</div>
                <span class="match-status ${status}">${statusEmoji} ${statusText}</span>
                <div style="font-size: 0.9rem; color: #666; margin-top: 8px;">
                    ⏱️ ${match.getTimeRemaining()}
                </div>
            </div>
        `;
    }).join('');
}

function showMatchDetails(matchId) {
    const match = matches.find(m => m.id === matchId);
    if (!match) return;

    currentMatchId = matchId;
    elements.matchDetailsTitle.textContent = match.title;

    const tips = match.type === 'مباراة' ? matchTips : {
        قبل: ['🏃 قم بتمرين احماء شامل', '💪 ركز على تقوية العضلات', '🧠 تصور التمارين قبل البدء'],
        أثناء: ['⚽ اتبع تعليمات المدرب', '🤝 تعاون مع زملائك', '💪 أعطِ أقصى جهدك'],
        بعد: ['💨 قم بتمرين تهدئة', '💧 اشرب الماء', '🛀 استرخِ']
    };

    const detailsHTML = `
        <div class="match-detail-item">
            <span class="match-detail-label">📅 التاريخ والوقت:</span>
            <span class="match-detail-value">${match.getTimeString()}</span>
        </div>
        <div class="match-detail-item">
            <span class="match-detail-label">⏱️ الوقت المتبقي:</span>
            <span class="match-detail-value">${match.getTimeRemaining()}</span>
        </div>

        <div class="tips-section">
            <h4>🔥 ما يجب فعله قبل ${match.type}:</h4>
            <ul class="tips-list">
                ${tips.قبل.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>

        <div class="tips-section">
            <h4>⚽ أثناء ${match.type}:</h4>
            <ul class="tips-list">
                ${tips.أثناء.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>

        <div class="tips-section">
            <h4>🎉 بعد ${match.type}:</h4>
            <ul class="tips-list">
                ${tips.بعد.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>
    `;

    elements.matchDetailsContent.innerHTML = detailsHTML;
    elements.matchDetailsModal.style.display = 'flex';
}

function deleteMatch() {
    if (!currentMatchId) return;

    const index = matches.findIndex(m => m.id === currentMatchId);
    if (index > -1) {
        const matchTitle = matches[index].title;
        matches.splice(index, 1);
        saveMatches();
        renderMatches();
        elements.matchDetailsModal.style.display = 'none';
        currentMatchId = null;
        showToast(`🗑️ تم حذف ${matchTitle}`, 'warning');
    }
}

function saveMatches() {
    localStorage.setItem('matchesData', JSON.stringify(matches));
}

function loadMatches() {
    const data = JSON.parse(localStorage.getItem('matchesData')) || [];
    matches = data.map(m => new Match(m.title, m.dateTime, m.type, m.id));
}

// ===============================================
//   NOTIFICATION SYSTEM
// ===============================================
function startMatchNotificationChecker() {
    // Check every minute
    setInterval(() => {
        matches.forEach(match => {
            const now = new Date();
            const diff = match.dateTime - now;
            const minutes = Math.floor(diff / 60000);

            // Notify 30 minutes before
            if (minutes === 30 && !match.notified) {
                showMatchNotification(match);
                match.notified = true;
            }
        });
    }, 60000); // Check every 60 seconds
}

function showMatchNotification(match) {
    const tips = match.type === 'مباراة' ? matchTips.قبل : ['🏃 تمرين احماء', '💪 تركيز', '🧠 تصور'];

    const content = `
        <p style="font-size: 1.1rem; margin-bottom: 15px;">
            <strong>${match.title}</strong> بعد 30 دقيقة! ⏰
        </p>
        <div class="tips-section" style="margin: 15px 0;">
            <h4 style="margin-bottom: 10px;">استعد الآن:</h4>
            <ul class="tips-list" style="font-size: 0.95rem;">
                ${tips.slice(0, 3).map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>
    `;

    elements.matchNotificationContent.innerHTML = content;
    elements.matchNotificationModal.style.display = 'flex';

    // Auto-close after 15 seconds
    setTimeout(() => {
        elements.matchNotificationModal.style.display = 'none';
    }, 15000);
}

function closeNotification() {
    elements.matchNotificationModal.style.display = 'none';
}
