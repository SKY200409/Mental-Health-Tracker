// Mental Health Tracker JavaScript

// Global variables
let moodData = [];
let symptomData = [];
let journalData = [];
let goalsData = [];
let selectedMood = null;
let selectedTags = [];
let breathingInterval = null;
let isDarkMode = localStorage.getItem('darkMode') === 'true';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    setupEventListeners();
    updateDashboard();
    initializeCharts();
    applyDarkMode();
    setupReminders();
});

// Load data from localStorage
function loadData() {
    moodData = JSON.parse(localStorage.getItem('moodData')) || [];
    symptomData = JSON.parse(localStorage.getItem('symptomData')) || [];
    journalData = JSON.parse(localStorage.getItem('journalData')) || [];
    goalsData = JSON.parse(localStorage.getItem('goalsData')) || [];
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('moodData', JSON.stringify(moodData));
    localStorage.setItem('symptomData', JSON.stringify(symptomData));
    localStorage.setItem('journalData', JSON.stringify(journalData));
    localStorage.setItem('goalsData', JSON.stringify(goalsData));
}

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const section = this.getAttribute('data-section');
            showSection(section);
        });
    });

    // Mood tracker
    document.querySelectorAll('.mood-option').forEach(option => {
        option.addEventListener('click', function() {
            selectMood(this);
        });
    });

    document.getElementById('save-mood').addEventListener('click', saveMoodEntry);

    // Symptoms
    document.getElementById('save-symptoms').addEventListener('click', saveSymptomEntry);

    // Journal
    document.querySelectorAll('.tag-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            toggleTag(this);
        });
    });

    document.getElementById('save-journal').addEventListener('click', saveJournalEntry);

    // Goals
    document.getElementById('save-goal').addEventListener('click', saveGoal);

    // Import file
    document.getElementById('import-file').addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            importData(e.target.files[0]);
        }
    });

    // Reminder settings
    document.getElementById('enable-reminders').addEventListener('change', function() {
        localStorage.setItem('remindersEnabled', this.checked);
    });

    document.getElementById('reminder-time').addEventListener('change', function() {
        localStorage.setItem('reminderTime', this.value);
    });
}

// Navigation function
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Remove active class from all nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected section
    document.getElementById(sectionName).classList.add('active');

    // Add active class to corresponding nav button
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

    // Update charts if analytics section
    if (sectionName === 'analytics') {
        updateAnalytics();
    }
    
    // Update goals if goals section
    if (sectionName === 'goals') {
        updateGoalsList();
    }
}

// Mood selection
function selectMood(moodElement) {
    // Remove selection from all mood options
    document.querySelectorAll('.mood-option').forEach(option => {
        option.classList.remove('selected');
    });

    // Add selection to clicked option
    moodElement.classList.add('selected');
    selectedMood = {
        value: parseInt(moodElement.getAttribute('data-mood')),
        emoji: moodElement.getAttribute('data-emoji'),
        label: moodElement.querySelector('.mood-label').textContent
    };
}

// Save mood entry
function saveMoodEntry() {
    if (!selectedMood) {
        showNotification('Please select a mood first!', 'error');
        return;
    }

    const notes = document.getElementById('mood-notes').value;
    const entry = {
        id: Date.now(),
        date: new Date().toISOString(),
        mood: selectedMood.value,
        emoji: selectedMood.emoji,
        label: selectedMood.label,
        notes: notes
    };

    moodData.push(entry);
    saveData();
    updateDashboard();
    
    // Reset form
    document.querySelectorAll('.mood-option').forEach(option => {
        option.classList.remove('selected');
    });
    document.getElementById('mood-notes').value = '';
    selectedMood = null;

    showNotification('Mood entry saved successfully!', 'success');
}

// Save symptom entry
function saveSymptomEntry() {
    const selectedSymptoms = [];
    const notes = document.getElementById('symptom-notes').value;

    document.querySelectorAll('input[name="symptom"]:checked').forEach(checkbox => {
        const symptomName = checkbox.value;
        const severitySelect = checkbox.closest('.symptom-item').querySelector('.severity-select');
        const severity = severitySelect.value;

        if (severity) {
            selectedSymptoms.push({
                name: symptomName,
                severity: parseInt(severity)
            });
        }
    });

    if (selectedSymptoms.length === 0) {
        showNotification('Please select at least one symptom!', 'error');
        return;
    }

    const entry = {
        id: Date.now(),
        date: new Date().toISOString(),
        symptoms: selectedSymptoms,
        notes: notes
    };

    symptomData.push(entry);
    saveData();
    updateDashboard();

    // Reset form
    document.querySelectorAll('input[name="symptom"]').forEach(checkbox => {
        checkbox.checked = false;
    });
    document.querySelectorAll('.severity-select').forEach(select => {
        select.value = '';
    });
    document.getElementById('symptom-notes').value = '';

    showNotification('Symptom entry saved successfully!', 'success');
}

// Toggle journal tags
function toggleTag(tagElement) {
    const tag = tagElement.getAttribute('data-tag');
    const index = selectedTags.indexOf(tag);

    if (index > -1) {
        selectedTags.splice(index, 1);
        tagElement.classList.remove('selected');
    } else {
        selectedTags.push(tag);
        tagElement.classList.add('selected');
    }
}

// Save journal entry
function saveJournalEntry() {
    const title = document.getElementById('journal-title').value.trim();
    const content = document.getElementById('journal-content').value.trim();

    if (!title || !content) {
        showNotification('Please fill in both title and content!', 'error');
        return;
    }

    const entry = {
        id: Date.now(),
        date: new Date().toISOString(),
        title: title,
        content: content,
        tags: [...selectedTags]
    };

    journalData.push(entry);
    saveData();
    updateDashboard();
    updateJournalList();

    // Reset form
    document.getElementById('journal-title').value = '';
    document.getElementById('journal-content').value = '';
    selectedTags = [];
    document.querySelectorAll('.tag-btn').forEach(btn => {
        btn.classList.remove('selected');
    });

    showNotification('Journal entry saved successfully!', 'success');
}

// Update dashboard
function updateDashboard() {
    updateTodayMood();
    updateRecentEntries();
    updateWeeklyChart();
    updateCopingStrategies();
    updateMoodTriggers();
}

// Update today's mood display
function updateTodayMood() {
    const today = new Date().toDateString();
    const todayMood = moodData.find(entry => 
        new Date(entry.date).toDateString() === today
    );

    const moodDisplay = document.getElementById('today-mood');
    
    if (todayMood) {
        moodDisplay.innerHTML = `
            <span class="mood-emoji">${todayMood.emoji}</span>
            <p>${todayMood.label}</p>
        `;
    } else {
        moodDisplay.innerHTML = `
            <span class="mood-emoji">😐</span>
            <p>No mood recorded today</p>
        `;
    }
}

// Update recent entries
function updateRecentEntries() {
    const recentEntries = document.getElementById('recent-entries');
    const allEntries = [...moodData, ...symptomData, ...journalData]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

    if (allEntries.length === 0) {
        recentEntries.innerHTML = '<p>No recent entries</p>';
        return;
    }

    const entriesHTML = allEntries.map(entry => {
        const date = new Date(entry.date).toLocaleDateString();
        let type, title;

        if (entry.mood) {
            type = 'Mood';
            title = `${entry.label} - ${entry.emoji}`;
        } else if (entry.symptoms) {
            type = 'Symptoms';
            title = `${entry.symptoms.length} symptoms tracked`;
        } else {
            type = 'Journal';
            title = entry.title;
        }

        return `<div class="recent-entry">
            <strong>${type}:</strong> ${title}<br>
            <small>${date}</small>
        </div>`;
    }).join('');

    recentEntries.innerHTML = entriesHTML;
}

// Update weekly chart
function updateWeeklyChart() {
    const ctx = document.getElementById('weekly-chart');
    if (!ctx) return;

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last7Days.push(date.toDateString());
    }

    const moodValues = last7Days.map(date => {
        const entry = moodData.find(mood => 
            new Date(mood.date).toDateString() === date
        );
        return entry ? entry.mood : null;
    });

    const chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: last7Days.map(date => new Date(date).toLocaleDateString('en-US', { weekday: 'short' })),
            datasets: [{
                label: 'Mood Score',
                data: moodValues,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 5,
                    ticks: {
                        stepSize: 1
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Update journal list
function updateJournalList() {
    const journalList = document.getElementById('journal-list');
    const recentJournals = journalData
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10);

    if (recentJournals.length === 0) {
        journalList.innerHTML = '<p>No journal entries yet</p>';
        return;
    }

    const journalsHTML = recentJournals.map(entry => {
        const date = new Date(entry.date).toLocaleDateString();
        const tagsHTML = entry.tags.map(tag => 
            `<span class="entry-tag">${tag}</span>`
        ).join('');

        return `<div class="journal-entry">
            <h4>${entry.title}</h4>
            <div class="entry-date">${date}</div>
            <div class="entry-content">${entry.content.substring(0, 150)}${entry.content.length > 150 ? '...' : ''}</div>
            <div class="entry-tags">${tagsHTML}</div>
        </div>`;
    }).join('');

    journalList.innerHTML = journalsHTML;
}

// Initialize charts
function initializeCharts() {
    updateJournalList();
}

// Update analytics
function updateAnalytics() {
    updateMoodTrendChart();
    updateSymptomChart();
    updateStatistics();
}

// Update mood trend chart
function updateMoodTrendChart() {
    const ctx = document.getElementById('mood-trend-chart');
    if (!ctx) return;

    const last30Days = [];
    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last30Days.push(date.toDateString());
    }

    const moodValues = last30Days.map(date => {
        const entry = moodData.find(mood => 
            new Date(mood.date).toDateString() === date
        );
        return entry ? entry.mood : null;
    });

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: last30Days.map(date => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
            datasets: [{
                label: 'Mood Score',
                data: moodValues,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 5,
                    ticks: {
                        stepSize: 1
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Update symptom chart
function updateSymptomChart() {
    const ctx = document.getElementById('symptom-chart');
    if (!ctx) return;

    const symptomCounts = {};
    symptomData.forEach(entry => {
        entry.symptoms.forEach(symptom => {
            symptomCounts[symptom.name] = (symptomCounts[symptom.name] || 0) + 1;
        });
    });

    const labels = Object.keys(symptomCounts);
    const data = Object.values(symptomCounts);

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#667eea',
                    '#764ba2',
                    '#f093fb',
                    '#f5576c',
                    '#4facfe',
                    '#00f2fe'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Update statistics
function updateStatistics() {
    // Average mood
    const moodScores = moodData.map(entry => entry.mood);
    const avgMood = moodScores.length > 0 
        ? (moodScores.reduce((a, b) => a + b, 0) / moodScores.length).toFixed(1)
        : '-';
    
    document.getElementById('avg-mood').textContent = avgMood;

    // Total entries
    const totalEntries = moodData.length + symptomData.length + journalData.length;
    document.getElementById('entries-count').textContent = totalEntries;

    // Streak days
    const streakDays = calculateStreak();
    document.getElementById('streak-days').textContent = streakDays;
}

// Calculate streak days
function calculateStreak() {
    if (moodData.length === 0) return 0;

    const sortedMoodData = moodData
        .map(entry => new Date(entry.date).toDateString())
        .sort()
        .reverse();

    let streak = 0;
    let currentDate = new Date();

    for (let i = 0; i < 365; i++) {
        const dateString = currentDate.toDateString();
        if (sortedMoodData.includes(dateString)) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        } else {
            break;
        }
    }

    return streak;
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Export data function (for future use)
function exportData() {
    const data = {
        moodData,
        symptomData,
        journalData,
        exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mental-health-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Import data function (for future use)
function importData(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            moodData = data.moodData || [];
            symptomData = data.symptomData || [];
            journalData = data.journalData || [];
            goalsData = data.goalsData || [];
            saveData();
            updateDashboard();
            updateJournalList();
            updateGoalsList();
            showNotification('Data imported successfully!', 'success');
        } catch (error) {
            showNotification('Error importing data!', 'error');
        }
    };
    reader.readAsText(file);
}

// Goals Functions
function saveGoal() {
    const title = document.getElementById('goal-title').value.trim();
    const description = document.getElementById('goal-description').value.trim();
    const category = document.getElementById('goal-category').value;
    const deadline = document.getElementById('goal-deadline').value;

    if (!title || !description || !deadline) {
        showNotification('Please fill in all fields!', 'error');
        return;
    }

    const goal = {
        id: Date.now(),
        title: title,
        description: description,
        category: category,
        deadline: deadline,
        createdAt: new Date().toISOString(),
        completed: false,
        progress: 0
    };

    goalsData.push(goal);
    saveData();
    updateGoalsList();

    // Reset form
    document.getElementById('goal-title').value = '';
    document.getElementById('goal-description').value = '';
    document.getElementById('goal-category').value = 'mood';
    document.getElementById('goal-deadline').value = '';

    showNotification('Goal added successfully!', 'success');
}

function updateGoalsList() {
    const goalsContainer = document.getElementById('goals-container');
    
    if (goalsData.length === 0) {
        goalsContainer.innerHTML = '<p>No goals set yet. Add your first goal!</p>';
        return;
    }

    const goalsHTML = goalsData.map(goal => {
        const deadline = new Date(goal.deadline);
        const today = new Date();
        const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
        const isOverdue = daysLeft < 0;
        
        return `
            <div class="goal-item">
                <h4>${goal.title}</h4>
                <span class="goal-category">${goal.category}</span>
                <p>${goal.description}</p>
                <div class="goal-deadline">
                    ${isOverdue ? 'Overdue' : `${daysLeft} days left`}
                </div>
                <div class="goal-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${goal.progress}%"></div>
                    </div>
                    <small>${goal.progress}% complete</small>
                </div>
                <button onclick="updateGoalProgress(${goal.id})" class="btn-secondary">Update Progress</button>
                <button onclick="completeGoal(${goal.id})" class="btn-primary">Complete</button>
            </div>
        `;
    }).join('');

    goalsContainer.innerHTML = goalsHTML;
}

function updateGoalProgress(goalId) {
    const goal = goalsData.find(g => g.id === goalId);
    if (goal) {
        const newProgress = Math.min(goal.progress + 25, 100);
        goal.progress = newProgress;
        saveData();
        updateGoalsList();
        showNotification('Progress updated!', 'success');
    }
}

function completeGoal(goalId) {
    const goal = goalsData.find(g => g.id === goalId);
    if (goal) {
        goal.completed = true;
        goal.progress = 100;
        saveData();
        updateGoalsList();
        showNotification('Goal completed! Congratulations!', 'success');
    }
}

// Coping Strategies
function updateCopingStrategies() {
    const copingContainer = document.getElementById('coping-strategies');
    const todayMood = moodData.find(entry => 
        new Date(entry.date).toDateString() === new Date().toDateString()
    );

    if (!todayMood) {
        copingContainer.innerHTML = '<p>Log your mood to get personalized suggestions</p>';
        return;
    }

    const strategies = getCopingStrategies(todayMood.mood);
    const strategiesHTML = strategies.map(strategy => 
        `<div class="coping-item">
            <h4>${strategy.title}</h4>
            <p>${strategy.description}</p>
        </div>`
    ).join('');

    copingContainer.innerHTML = strategiesHTML;
}

function getCopingStrategies(moodScore) {
    const strategies = {
        1: [
            { title: 'Deep Breathing', description: 'Take 10 deep breaths to calm your nervous system' },
            { title: 'Reach Out', description: 'Call a friend or family member for support' },
            { title: 'Self-Care', description: 'Take a warm bath or shower to relax' }
        ],
        2: [
            { title: 'Light Exercise', description: 'Go for a short walk to boost your mood' },
            { title: 'Gratitude Practice', description: 'Write down 3 things you\'re grateful for' },
            { title: 'Music Therapy', description: 'Listen to your favorite uplifting music' }
        ],
        3: [
            { title: 'Mindfulness', description: 'Practice 5 minutes of mindful breathing' },
            { title: 'Creative Activity', description: 'Draw, write, or engage in a hobby' },
            { title: 'Nature Connection', description: 'Spend time outdoors if possible' }
        ],
        4: [
            { title: 'Goal Setting', description: 'Set a small, achievable goal for today' },
            { title: 'Social Connection', description: 'Plan to meet with a friend' },
            { title: 'Learning', description: 'Read something interesting or learn something new' }
        ],
        5: [
            { title: 'Share Joy', description: 'Spread your positive energy to others' },
            { title: 'Celebrate', description: 'Acknowledge and celebrate your good mood' },
            { title: 'Future Planning', description: 'Use this energy to plan something exciting' }
        ]
    };

    return strategies[moodScore] || strategies[3];
}

// Mood Triggers Analysis
function updateMoodTriggers() {
    const triggersContainer = document.getElementById('mood-triggers');
    
    if (moodData.length < 3) {
        triggersContainer.innerHTML = '<p>Track your mood to identify patterns</p>';
        return;
    }

    const triggers = analyzeMoodTriggers();
    const triggersHTML = triggers.map(trigger => 
        `<div class="trigger-item">
            <h4>${trigger.title}</h4>
            <p>${trigger.description}</p>
        </div>`
    ).join('');

    triggersContainer.innerHTML = triggersHTML;
}

function analyzeMoodTriggers() {
    const recentMoods = moodData.slice(-10);
    const lowMoods = recentMoods.filter(mood => mood.mood <= 2);
    const highMoods = recentMoods.filter(mood => mood.mood >= 4);
    
    const triggers = [];
    
    if (lowMoods.length > 0) {
        triggers.push({
            title: 'Low Mood Pattern',
            description: `You've had ${lowMoods.length} low mood days recently. Consider what might be contributing.`
        });
    }
    
    if (highMoods.length > 0) {
        triggers.push({
            title: 'Positive Trend',
            description: `You've had ${highMoods.length} good mood days recently. Keep up what's working!`
        });
    }
    
    return triggers;
}

// Breathing Exercise
function startBreathingExercise() {
    const modal = document.getElementById('breathing-modal');
    const breathingText = document.querySelector('.breathing-text');
    let isInhaling = true;
    
    modal.style.display = 'block';
    
    breathingInterval = setInterval(() => {
        if (isInhaling) {
            breathingText.textContent = 'Breathe In';
            breathingText.style.color = '#4CAF50';
        } else {
            breathingText.textContent = 'Breathe Out';
            breathingText.style.color = '#FF9800';
        }
        isInhaling = !isInhaling;
    }, 2000);
}

function closeBreathingExercise() {
    const modal = document.getElementById('breathing-modal');
    modal.style.display = 'none';
    
    if (breathingInterval) {
        clearInterval(breathingInterval);
        breathingInterval = null;
    }
}

// Dark Mode
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    localStorage.setItem('darkMode', isDarkMode);
    applyDarkMode();
    showNotification(`Dark mode ${isDarkMode ? 'enabled' : 'disabled'}!`, 'success');
}

function applyDarkMode() {
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
}

// Reminder System
function setupReminders() {
    const remindersEnabled = localStorage.getItem('remindersEnabled') === 'true';
    const reminderTime = localStorage.getItem('reminderTime') || '20:00';
    
    document.getElementById('enable-reminders').checked = remindersEnabled;
    document.getElementById('reminder-time').value = reminderTime;
    
    if (remindersEnabled) {
        scheduleReminder(reminderTime);
    }
}

function scheduleReminder(time) {
    const [hours, minutes] = time.split(':');
    const now = new Date();
    const reminderTime = new Date();
    reminderTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (reminderTime <= now) {
        reminderTime.setDate(reminderTime.getDate() + 1);
    }
    
    const timeUntilReminder = reminderTime - now;
    
    setTimeout(() => {
        if (localStorage.getItem('remindersEnabled') === 'true') {
            showNotification('Time to check in with your mood!', 'success');
            scheduleReminder(time); // Schedule next reminder
        }
    }, timeUntilReminder);
}
