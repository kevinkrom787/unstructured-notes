// ========================================
// STATE MANAGEMENT
// ========================================

class TodoApp {
  constructor() {
    this.todos = [];
    this.categories = [];
    this.selectedCategoryId = null;
    this.currentView = 'todos'; // 'todos' or 'notes'
    this.callNotes = '';

    // DOM elements
    this.elements = {
      todoInput: document.getElementById('todoInput'),
      addBtn: document.getElementById('addBtn'),
      pinBtn: document.getElementById('pinBtn'),
      todoList: document.getElementById('todoList'),
      emptyState: document.getElementById('emptyState'),
      completedCount: document.getElementById('completedCount'),
      todayCount: document.getElementById('todayCount'),
      confettiCanvas: document.getElementById('confettiCanvas'),
      timerSection: document.getElementById('timerSection'),
      toggleTimer: document.getElementById('toggleTimer'),
      showTimer: document.getElementById('showTimer'),
      timerDisplay: document.getElementById('timerDisplay'),
      timerStatus: document.getElementById('timerStatus'),
      timerProgressCircle: document.getElementById('timerProgressCircle'),
      timerStart: document.getElementById('timerStart'),
      timerReset: document.getElementById('timerReset'),
      sessionsCount: document.getElementById('sessionsCount'),
      darkModeToggle: document.getElementById('darkModeToggle'),
      soundToggle: document.getElementById('soundToggle'),
      clearCompleted: document.getElementById('clearCompleted'),
      undoNotification: document.getElementById('undoNotification'),
      undoBtn: document.getElementById('undoBtn'),
      undoMessage: document.getElementById('undoMessage'),
      categorySelect: document.getElementById('categorySelect'),
      categoryFilterTabs: document.getElementById('categoryFilterTabs'),
      exportBtn: document.getElementById('exportBtn'),
      exportModal: document.getElementById('exportModal'),
      exportModalOverlay: document.getElementById('exportModalOverlay'),
      exportPreview: document.getElementById('exportPreview'),
      exportCopyBtn: document.getElementById('exportCopyBtn'),
      exportCancelBtn: document.getElementById('exportCancelBtn'),
      exportCloseBtn: document.getElementById('exportCloseBtn'),
      exportIncludeCompleted: document.getElementById('exportIncludeCompleted'),
      exportIncludeActive: document.getElementById('exportIncludeActive'),
      exportIncludePinned: document.getElementById('exportIncludePinned'),
      categoriesBtn: document.getElementById('categoriesBtn'),
      categoriesModal: document.getElementById('categoriesModal'),
      categoriesModalOverlay: document.getElementById('categoriesModalOverlay'),
      categoriesEditList: document.getElementById('categoriesEditList'),
      categoriesSaveBtn: document.getElementById('categoriesSaveBtn'),
      categoriesCancelBtn: document.getElementById('categoriesCancelBtn'),
      categoriesCloseBtn: document.getElementById('categoriesCloseBtn'),
      viewTodos: document.getElementById('viewTodos'),
      viewNotes: document.getElementById('viewNotes'),
      todosView: document.getElementById('todosView'),
      notesView: document.getElementById('notesView'),
      callNotesTextarea: document.getElementById('callNotesTextarea'),
      copyNotesBtn: document.getElementById('copyNotesBtn'),
      resetNotesBtn: document.getElementById('resetNotesBtn')
    };

    this.pinNextTodo = false;
    this.lastDeletedTodo = null;
    this.undoTimeout = null;
    this.currentFilter = 'all';
    this.soundEnabled = true;
    this.darkMode = false;

    // Timer state
    this.timer = {
      duration: 25 * 60, // 25 minutes in seconds
      timeRemaining: 25 * 60,
      isRunning: false,
      isPaused: false,
      interval: null,
      sessionsToday: 0
    };

    this.init();
  }

  // ========================================
  // INITIALIZATION
  // ========================================

  async init() {
    // Migrate data if needed (e.g., initialize categories)
    await this.migrateDataIfNeeded();

    // Load todos and settings from storage
    await this.loadTodos();
    await this.loadCategories();
    await this.loadCallNotes();
    await this.loadSettings();

    // Setup event listeners
    this.setupEventListeners();

    // Setup keyboard shortcuts
    this.setupKeyboardShortcuts();

    // Listen for storage changes from other windows/tabs
    this.setupStorageListener();

    // Initialize timer
    this.initTimer();

    // Initialize view (default to todos)
    this.switchView('todos');

    // Render initial UI
    this.render();
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(['darkMode', 'soundEnabled', 'timerSessions']);
      this.darkMode = result.darkMode || false;
      this.soundEnabled = result.soundEnabled !== undefined ? result.soundEnabled : true;

      // Load timer sessions count for today
      const today = new Date().toDateString();
      const timerSessions = result.timerSessions || {};
      this.timer.sessionsToday = timerSessions[today] || 0;

      // Apply dark mode
      if (this.darkMode) {
        document.body.classList.add('dark-mode');
      }

      // Update sound button
      if (!this.soundEnabled) {
        this.elements.soundToggle.classList.add('sound-off');
      }

      // Update sessions display
      this.elements.sessionsCount.textContent = this.timer.sessionsToday;
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  async saveSettings() {
    try {
      // Save timer sessions
      const today = new Date().toDateString();
      const result = await chrome.storage.local.get(['timerSessions']);
      const timerSessions = result.timerSessions || {};
      timerSessions[today] = this.timer.sessionsToday;

      await chrome.storage.local.set({
        darkMode: this.darkMode,
        soundEnabled: this.soundEnabled,
        timerSessions: timerSessions
      });
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }

  async migrateDataIfNeeded() {
    try {
      const result = await chrome.storage.local.get(['migrationVersion', 'categories']);
      if (!result.migrationVersion || result.migrationVersion < 1) {
        // Initialize 4 default categories
        const defaultCategories = [
          { id: 'cat-1', name: 'Outbound selling', color: '#6366f1', icon: '📞', order: 0 },
          { id: 'cat-2', name: 'Teradata project Management', color: '#10b981', icon: '📊', order: 1 },
          { id: 'cat-3', name: 'existing POCs', color: '#f59e0b', icon: '🔧', order: 2 },
          { id: 'cat-4', name: 'Home projects', color: '#ef4444', icon: '🏠', order: 3 }
        ];

        await chrome.storage.local.set({
          categories: defaultCategories,
          migrationVersion: 1
        });
      }
    } catch (error) {
      console.error('Error migrating data:', error);
    }
  }

  async loadCategories() {
    try {
      const result = await chrome.storage.local.get(['categories']);
      this.categories = result.categories || [];
    } catch (error) {
      console.error('Error loading categories:', error);
      this.categories = [];
    }
  }

  async saveCategories() {
    try {
      await chrome.storage.local.set({ categories: this.categories });
    } catch (error) {
      console.error('Error saving categories:', error);
    }
  }

  setupStorageListener() {
    // Listen for changes to storage from other extension instances
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.todos) {
        // Update our local todos array with the new data
        this.todos = changes.todos.newValue || [];
        // Re-render to show the changes
        this.render();
      }
    });
  }

  // ========================================
  // TIMER FUNCTIONALITY
  // ========================================

  initTimer() {
    this.updateTimerDisplay();
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  updateTimerDisplay() {
    this.elements.timerDisplay.textContent = this.formatTime(this.timer.timeRemaining);

    // Update progress circle
    const circumference = 339.292; // 2 * PI * radius (54)
    const progress = this.timer.timeRemaining / this.timer.duration;
    const offset = circumference * (1 - progress);
    this.elements.timerProgressCircle.style.strokeDashoffset = offset;
  }

  startTimer() {
    if (this.timer.isRunning) {
      // Pause
      this.pauseTimer();
      return;
    }

    // Start or resume
    this.timer.isRunning = true;
    this.timer.isPaused = false;

    // Update UI
    this.elements.timerSection.classList.add('timer-running');
    this.elements.timerSection.classList.remove('timer-paused');
    this.elements.timerStart.classList.remove('paused');
    this.elements.timerStart.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <rect x="6" y="4" width="4" height="16"/>
        <rect x="14" y="4" width="4" height="16"/>
      </svg>
      <span>Pause</span>
    `;
    this.elements.timerStatus.textContent = 'Click to finish early ✓';
    this.elements.timerStatus.classList.add('clickable');

    // Start countdown
    this.timer.interval = setInterval(() => {
      this.timer.timeRemaining--;
      this.updateTimerDisplay();

      if (this.timer.timeRemaining <= 0) {
        this.completeTimer();
      }
    }, 1000);
  }

  pauseTimer() {
    this.timer.isRunning = false;
    this.timer.isPaused = true;

    clearInterval(this.timer.interval);

    // Update UI
    this.elements.timerSection.classList.remove('timer-running');
    this.elements.timerSection.classList.add('timer-paused');
    this.elements.timerStart.classList.add('paused');
    this.elements.timerStart.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z"/>
      </svg>
      <span>Resume</span>
    `;
    this.elements.timerStatus.textContent = 'Click to finish early ✓';
    // Keep clickable class when paused
  }

  resetTimer() {
    this.timer.isRunning = false;
    this.timer.isPaused = false;
    this.timer.timeRemaining = this.timer.duration;

    clearInterval(this.timer.interval);

    // Update UI
    this.elements.timerSection.classList.remove('timer-running', 'timer-paused');
    this.elements.timerStart.classList.remove('paused');
    this.elements.timerStart.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z"/>
      </svg>
      <span>Start</span>
    `;
    this.elements.timerStatus.textContent = 'Ready to focus';
    this.elements.timerStatus.classList.remove('clickable');

    this.updateTimerDisplay();
  }

  completeTimer() {
    clearInterval(this.timer.interval);
    this.timer.isRunning = false;
    this.timer.isPaused = false;

    // Increment sessions
    this.timer.sessionsToday++;
    this.elements.sessionsCount.textContent = this.timer.sessionsToday;
    this.saveSettings();

    // Play completion sound
    this.playCompletionSound();

    // Show completion message
    this.elements.timerStatus.textContent = 'Session complete!';
    this.elements.timerStatus.classList.remove('clickable');
    this.elements.timerSection.classList.remove('timer-running', 'timer-paused');

    // Trigger celebration
    this.celebrate();

    // Reset for next session
    setTimeout(() => {
      this.resetTimer();
    }, 2000);
  }

  completeTimerEarly() {
    // Complete the timer session even if time remains
    this.completeTimer();
  }

  playCompletionSound() {
    if (!this.soundEnabled) return;

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    // Play three ascending tones
    [440, 554, 659].forEach((freq, index) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(freq, audioContext.currentTime + index * 0.15);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime + index * 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + index * 0.15 + 0.3);

      oscillator.start(audioContext.currentTime + index * 0.15);
      oscillator.stop(audioContext.currentTime + index * 0.15 + 0.3);
    });
  }

  setTimerDuration(minutes) {
    if (this.timer.isRunning) return; // Don't change if running

    this.timer.duration = minutes * 60;
    this.timer.timeRemaining = minutes * 60;
    this.updateTimerDisplay();

    // Update active preset button
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.classList.remove('active');
      if (parseInt(btn.dataset.duration) === minutes) {
        btn.classList.add('active');
      }
    });
  }

  hideTimer() {
    this.elements.timerSection.classList.add('hidden');
    this.elements.showTimer.classList.remove('hidden');
  }

  showTimerSection() {
    this.elements.timerSection.classList.remove('hidden');
    this.elements.showTimer.classList.add('hidden');
  }

  togglePinMode() {
    this.pinNextTodo = !this.pinNextTodo;

    if (this.pinNextTodo) {
      this.elements.pinBtn.classList.add('active');
      this.elements.todoInput.placeholder = 'Add a pinned task (stays at top)...';
    } else {
      this.elements.pinBtn.classList.remove('active');
      this.elements.todoInput.placeholder = 'What needs to be done?';
    }
  }

  toggleDarkMode() {
    this.darkMode = !this.darkMode;
    document.body.classList.toggle('dark-mode');
    this.saveSettings();
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    this.elements.soundToggle.classList.toggle('sound-off');
    this.saveSettings();

    // Play a sound to confirm
    if (this.soundEnabled) {
      this.playSound();
    }
  }

  playSound() {
    if (!this.soundEnabled) return;

    // Create a simple completion sound using Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
  }

  async clearCompleted() {
    const completedTodos = this.todos.filter(t => t.completed);
    if (completedTodos.length === 0) return;

    // Only clear completed tasks older than 7 days to preserve recent accomplishments for weekly reports
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const oldCompleted = completedTodos.filter(t => {
      if (!t.completedAt) return true; // Clear if no timestamp
      return new Date(t.completedAt).getTime() < sevenDaysAgo;
    });

    if (oldCompleted.length === 0) {
      alert('No old completed tasks to clear. Tasks completed in the last 7 days are kept for weekly reports.');
      return;
    }

    if (!confirm(`Clear ${oldCompleted.length} completed task(s) older than 7 days?\n\nRecent tasks (last 7 days) will be kept for your weekly Slack exports.`)) return;

    this.todos = this.todos.filter(t => !oldCompleted.includes(t));
    await this.saveTodos();
    this.render();
  }

  undoDelete() {
    if (!this.lastDeletedTodo) return;

    // Clear the timeout
    if (this.undoTimeout) {
      clearTimeout(this.undoTimeout);
      this.undoTimeout = null;
    }

    // Restore the todo
    this.todos.push(this.lastDeletedTodo);
    this.lastDeletedTodo = null;

    // Hide notification
    this.elements.undoNotification.classList.add('hidden');

    this.saveTodos();
    this.render();
  }

  showUndoNotification(todoText) {
    this.elements.undoMessage.textContent = `Deleted: "${todoText}"`;
    this.elements.undoNotification.classList.remove('hidden');

    // Auto-hide after 5 seconds
    if (this.undoTimeout) {
      clearTimeout(this.undoTimeout);
    }

    this.undoTimeout = setTimeout(() => {
      this.elements.undoNotification.classList.add('hidden');
      this.lastDeletedTodo = null;
    }, 5000);
  }

  getTodayCompletedCount() {
    const today = new Date().toDateString();
    return this.todos.filter(t => {
      if (!t.completed || !t.completedAt) return false;
      const completedDate = new Date(t.completedAt).toDateString();
      return completedDate === today;
    }).length;
  }

  getTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Cmd/Ctrl + Enter to add todo
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        this.addTodo();
      }

      // Escape to clear input
      if (e.key === 'Escape' && document.activeElement === this.elements.todoInput) {
        this.elements.todoInput.value = '';
        this.elements.todoInput.blur();
      }
    });
  }

  setupEventListeners() {
    // Add todo via button
    this.elements.addBtn.addEventListener('click', () => this.addTodo());

    // Add todo via Enter key (Shift+Enter for new line)
    this.elements.todoInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        // Shift+Enter: Allow new line
        if (e.shiftKey) {
          return; // Let textarea handle it
        }
        // Just Enter: Add todo
        e.preventDefault();
        this.addTodo();
      }
    });

    // Auto-resize textarea as user types
    this.elements.todoInput.addEventListener('input', () => {
      this.elements.todoInput.style.height = 'auto';
      this.elements.todoInput.style.height = this.elements.todoInput.scrollHeight + 'px';
    });

    // Pin button toggle
    this.elements.pinBtn.addEventListener('click', () => this.togglePinMode());

    // Dark mode toggle
    this.elements.darkModeToggle.addEventListener('click', () => this.toggleDarkMode());

    // Sound toggle
    this.elements.soundToggle.addEventListener('click', () => this.toggleSound());

    // Clear completed
    this.elements.clearCompleted.addEventListener('click', () => this.clearCompleted());

    // Undo button
    this.elements.undoBtn.addEventListener('click', () => this.undoDelete());

    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.currentFilter = e.target.dataset.filter;
        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        this.render();
      });
    });

    // Empty state suggestions
    document.querySelectorAll('.suggestion-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.elements.todoInput.value = e.target.dataset.text;
        this.addTodo();
      });
    });

    // Timer controls
    this.elements.timerStart.addEventListener('click', () => this.startTimer());
    this.elements.timerReset.addEventListener('click', () => this.resetTimer());
    this.elements.toggleTimer.addEventListener('click', () => this.hideTimer());
    this.elements.showTimer.addEventListener('click', () => this.showTimerSection());

    // Make timer status clickable to complete early
    this.elements.timerStatus.addEventListener('click', () => {
      if (this.timer.isRunning || this.timer.isPaused) {
        this.completeTimerEarly();
      }
    });

    // Timer presets
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const duration = parseInt(e.target.dataset.duration);
        this.setTimerDuration(duration);
      });
    });

    // Category dropdown
    if (this.elements.categorySelect) {
      this.elements.categorySelect.addEventListener('change', (e) => {
        this.selectedCategoryId = e.target.value || null;
      });
    }

    // Export button and modal
    if (this.elements.exportBtn) {
      this.elements.exportBtn.addEventListener('click', () => this.showExportModal());
    }

    if (this.elements.exportCopyBtn) {
      this.elements.exportCopyBtn.addEventListener('click', () => this.handleExportCopy());
    }

    if (this.elements.exportCancelBtn) {
      this.elements.exportCancelBtn.addEventListener('click', () => this.hideExportModal());
    }

    if (this.elements.exportCloseBtn) {
      this.elements.exportCloseBtn.addEventListener('click', () => this.hideExportModal());
    }

    if (this.elements.exportModalOverlay) {
      this.elements.exportModalOverlay.addEventListener('click', () => this.hideExportModal());
    }

    // Export modal checkboxes
    if (this.elements.exportIncludeCompleted) {
      this.elements.exportIncludeCompleted.addEventListener('change', () => this.updateExportPreview());
    }
    if (this.elements.exportIncludeActive) {
      this.elements.exportIncludeActive.addEventListener('change', () => this.updateExportPreview());
    }
    if (this.elements.exportIncludePinned) {
      this.elements.exportIncludePinned.addEventListener('change', () => this.updateExportPreview());
    }

    // Categories modal
    if (this.elements.categoriesBtn) {
      this.elements.categoriesBtn.addEventListener('click', () => this.showCategoriesModal());
    }

    if (this.elements.categoriesSaveBtn) {
      this.elements.categoriesSaveBtn.addEventListener('click', () => this.saveCategoryChanges());
    }

    if (this.elements.categoriesCancelBtn) {
      this.elements.categoriesCancelBtn.addEventListener('click', () => this.hideCategoriesModal());
    }

    if (this.elements.categoriesCloseBtn) {
      this.elements.categoriesCloseBtn.addEventListener('click', () => this.hideCategoriesModal());
    }

    if (this.elements.categoriesModalOverlay) {
      this.elements.categoriesModalOverlay.addEventListener('click', () => this.hideCategoriesModal());
    }

    // Escape key to close modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.elements.exportModal && !this.elements.exportModal.classList.contains('hidden')) {
          this.hideExportModal();
        }
        if (this.elements.categoriesModal && !this.elements.categoriesModal.classList.contains('hidden')) {
          this.hideCategoriesModal();
        }
      }
    });

    // View switcher
    if (this.elements.viewTodos) {
      this.elements.viewTodos.addEventListener('click', () => this.switchView('todos'));
    }
    if (this.elements.viewNotes) {
      this.elements.viewNotes.addEventListener('click', () => this.switchView('notes'));
    }

    // Call notes actions
    if (this.elements.callNotesTextarea) {
      this.elements.callNotesTextarea.addEventListener('input', (e) => {
        this.callNotes = e.target.value;
        this.saveCallNotes();
      });

      // Keyboard shortcuts for formatting
      this.elements.callNotesTextarea.addEventListener('keydown', (e) => {
        const textarea = e.target;
        const cursorPos = textarea.selectionStart;
        const textBefore = textarea.value.substring(0, cursorPos);
        const textAfter = textarea.value.substring(cursorPos);

        // Cmd/Ctrl + Shift + 8: Insert bullet
        if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === '8') {
          e.preventDefault();
          const newText = textBefore + '• ' + textAfter;
          textarea.value = newText;
          textarea.selectionStart = textarea.selectionEnd = cursorPos + 2;
          this.callNotes = textarea.value;
          this.saveCallNotes();
          return;
        }

        // Tab: Insert indented bullet
        if (e.key === 'Tab') {
          e.preventDefault();
          const newText = textBefore + '  • ' + textAfter;
          textarea.value = newText;
          textarea.selectionStart = textarea.selectionEnd = cursorPos + 4;
          this.callNotes = textarea.value;
          this.saveCallNotes();
          return;
        }

        // Enter: Auto-continue bullets
        if (e.key === 'Enter') {
          const currentLine = textBefore.split('\n').pop();

          // Check if current line starts with bullet
          const bulletMatch = currentLine.match(/^(\s*)•\s(.*)$/);
          if (bulletMatch) {
            const [, indent, content] = bulletMatch;

            // If line has content, create new bullet
            if (content.trim()) {
              e.preventDefault();
              const newText = textBefore + '\n' + indent + '• ' + textAfter;
              textarea.value = newText;
              textarea.selectionStart = textarea.selectionEnd = cursorPos + indent.length + 3;
              this.callNotes = textarea.value;
              this.saveCallNotes();
              return;
            }
            // If line is empty bullet, remove it and exit list
            else if (content === '') {
              e.preventDefault();
              const newTextBefore = textBefore.substring(0, textBefore.length - currentLine.length);
              const newText = newTextBefore + '\n' + textAfter;
              textarea.value = newText;
              textarea.selectionStart = textarea.selectionEnd = newTextBefore.length + 1;
              this.callNotes = textarea.value;
              this.saveCallNotes();
              return;
            }
          }
        }
      });
    }

    if (this.elements.copyNotesBtn) {
      this.elements.copyNotesBtn.addEventListener('click', () => this.copyNotes());
    }

    if (this.elements.resetNotesBtn) {
      this.elements.resetNotesBtn.addEventListener('click', () => this.resetNotes());
    }

    // Event delegation for todo list
    this.elements.todoList.addEventListener('click', (e) => {
      const todoItem = e.target.closest('.todo-item');
      if (!todoItem) return;

      const todoId = parseInt(todoItem.dataset.id);

      // Check if checkbox was clicked
      if (e.target.closest('.todo-checkbox')) {
        this.toggleComplete(todoId);
      }
      // Check if pin button was clicked
      else if (e.target.closest('.btn-pin-toggle')) {
        this.togglePin(todoId);
      }
      // Check if edit button was clicked
      else if (e.target.closest('.btn-edit')) {
        this.startEdit(todoId);
      }
      // Check if delete button was clicked
      else if (e.target.closest('.btn-delete')) {
        this.deleteTodo(todoId);
      }
    });

    // Double-click to complete
    this.elements.todoList.addEventListener('dblclick', (e) => {
      const todoItem = e.target.closest('.todo-item');
      if (!todoItem) return;

      // Don't trigger if double-clicking on buttons or text in edit mode
      if (e.target.closest('.todo-actions') || e.target.closest('.todo-text.editing')) {
        return;
      }

      const todoId = parseInt(todoItem.dataset.id);
      this.toggleComplete(todoId);
    });

    // Handle editing events with event delegation
    this.elements.todoList.addEventListener('blur', (e) => {
      if (e.target.classList.contains('todo-text') && e.target.contentEditable === 'true') {
        const todoItem = e.target.closest('.todo-item');
        const todoId = parseInt(todoItem.dataset.id);
        this.handleEdit(todoId, e.target);
      }
    }, true);

    this.elements.todoList.addEventListener('keydown', (e) => {
      if (e.target.classList.contains('todo-text') &&
          e.target.contentEditable === 'true' &&
          e.key === 'Enter') {

        // Shift+Enter: Allow new line (do nothing, let default happen)
        if (e.shiftKey) {
          // Let the browser insert a line break
          return;
        }

        // Just Enter: Save the todo
        e.preventDefault();
        const todoItem = e.target.closest('.todo-item');
        const todoId = parseInt(todoItem.dataset.id);
        e.target.blur(); // Trigger save
      }
    });
  }


  // ========================================
  // STORAGE OPERATIONS (chrome.storage.local)
  // ========================================

  async loadTodos() {
    try {
      const result = await chrome.storage.local.get(['todos']);
      this.todos = result.todos || [];
    } catch (error) {
      console.error('Error loading todos:', error);
      this.todos = [];
    }
  }

  async saveTodos() {
    try {
      await chrome.storage.local.set({ todos: this.todos });
    } catch (error) {
      console.error('Error saving todos:', error);
    }
  }

  // ========================================
  // TODO OPERATIONS
  // ========================================

  async addTodo() {
    const text = this.elements.todoInput.value.trim();

    if (!text) {
      // Shake animation for empty input
      this.elements.todoInput.classList.add('shake');
      setTimeout(() => this.elements.todoInput.classList.remove('shake'), 300);
      return;
    }

    const todo = {
      id: Date.now(),
      text: text,
      completed: false,
      pinned: this.pinNextTodo,
      categoryId: this.selectedCategoryId,
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    this.todos.unshift(todo); // Add to beginning
    this.elements.todoInput.value = '';
    this.elements.todoInput.style.height = 'auto'; // Reset textarea height

    // Reset pin mode after adding
    if (this.pinNextTodo) {
      this.pinNextTodo = false;
      this.elements.pinBtn.classList.remove('active');
      this.elements.todoInput.placeholder = 'What needs to be done?';
    }

    await this.saveTodos();
    this.render();
  }

  async toggleComplete(id) {
    const todo = this.todos.find(t => t.id === id);
    if (!todo) return;

    // If already completed, uncomplete it
    if (todo.completed) {
      todo.completed = false;
      todo.completedAt = null;
      await this.saveTodos();
      this.render();
      return;
    }

    // Mark as completed
    todo.completed = true;
    todo.completedAt = new Date().toISOString();

    // Play sound
    this.playSound();

    // Trigger celebration
    this.celebrate();

    // Find the todo item element and add fade-out animation
    const todoItem = this.elements.todoList.querySelector(`[data-id="${id}"]`);
    if (todoItem) {
      todoItem.classList.add('fading-out');

      // Wait for animation to complete, then save and re-render
      setTimeout(async () => {
        await this.saveTodos();
        this.render();
      }, 400); // Match the fadeOut animation duration
    } else {
      await this.saveTodos();
      this.render();
    }
  }

  async editTodo(id, newText) {
    const todo = this.todos.find(t => t.id === id);
    if (!todo) return;

    todo.text = newText.trim();

    await this.saveTodos();
    this.render();
  }

  async deleteTodo(id) {
    const todo = this.todos.find(t => t.id === id);
    if (!todo) return;

    // Save for undo
    this.lastDeletedTodo = { ...todo };
    this.showUndoNotification(todo.text);

    this.todos = this.todos.filter(t => t.id !== id);

    await this.saveTodos();
    this.render();
  }

  async togglePin(id) {
    const todo = this.todos.find(t => t.id === id);
    if (!todo) return;

    todo.pinned = !todo.pinned;

    await this.saveTodos();
    this.render();
  }

  // ========================================
  // CATEGORY HELPERS
  // ========================================

  getCategoryName(categoryId) {
    if (!categoryId) return 'Uncategorized';
    const category = this.categories.find(c => c.id === categoryId);
    return category ? category.name : 'Uncategorized';
  }

  renderCategoryBadge(categoryId) {
    if (!categoryId) return '';

    const category = this.categories.find(c => c.id === categoryId);
    if (!category) return '';

    return `<span class="category-badge" style="background-color: ${category.color}20; color: ${category.color};" title="${category.name}">
      ${category.icon}
    </span>`;
  }

  renderCategoryDropdown() {
    if (!this.elements.categorySelect) return;

    const optionsHtml = `
      <option value="">No category</option>
      ${this.categories.map(cat => `
        <option value="${cat.id}" ${this.selectedCategoryId === cat.id ? 'selected' : ''}>
          ${cat.icon} ${cat.name}
        </option>
      `).join('')}
    `;

    this.elements.categorySelect.innerHTML = optionsHtml;
  }

  renderCategoryFilterTabs() {
    if (!this.elements.categoryFilterTabs) return;

    const tabsHtml = this.categories.map(cat => `
      <button class="filter-tab category-filter-tab ${this.currentFilter === 'category:' + cat.id ? 'active' : ''}"
              data-filter="category:${cat.id}"
              style="border-color: ${this.currentFilter === 'category:' + cat.id ? cat.color : 'var(--border)'};
                     color: ${this.currentFilter === 'category:' + cat.id ? 'white' : 'var(--text-secondary)'};
                     background: ${this.currentFilter === 'category:' + cat.id ? cat.color : 'transparent'};">
        ${cat.icon} ${cat.name.split(' ')[0]}
      </button>
    `).join('');

    this.elements.categoryFilterTabs.innerHTML = tabsHtml;

    // Add event listeners to category filter tabs
    this.elements.categoryFilterTabs.querySelectorAll('.category-filter-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.currentFilter = e.target.dataset.filter;

        // Sync the category dropdown to match the filter
        if (this.currentFilter.startsWith('category:')) {
          this.selectedCategoryId = this.currentFilter.replace('category:', '');
        }

        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        this.render();
      });
    });
  }

  // ========================================
  // CALL NOTES HELPERS
  // ========================================

  getNotesTemplate() {
    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return `CUSTOMER CALL NOTES

Date: ${today}
Customer:
Company:

1. Strategic Context

Initiative this is tied to:

Why now:

Executive sponsor:

What happens if nothing changes:


2. Problem + Impact

Core technical problem:

Current process:

Where it breaks:

Who is affected:

Quantified impact (time, cost, risk):

Consequence of not solving:


3. Ownership + Buying Motion

Internal owner:

Decision maker:

Budget source:

Other stakeholders:

Timeline:

Stage in evaluation:


4. Definition of Success

Desired outcomes:

Metrics that matter:

What would make this a win internally:

Expansion potential:


CALL WRAP-UP

Agreed problem statement:

Agreed success criteria:

POC scope:

Next step:

Owner:

Date:

`;
  }

  async loadCallNotes() {
    try {
      const result = await chrome.storage.local.get(['callNotes']);
      this.callNotes = result.callNotes || this.getNotesTemplate();
    } catch (error) {
      console.error('Error loading call notes:', error);
      this.callNotes = this.getNotesTemplate();
    }
  }

  async saveCallNotes() {
    try {
      await chrome.storage.local.set({ callNotes: this.callNotes });
    } catch (error) {
      console.error('Error saving call notes:', error);
    }
  }

  switchView(view) {
    this.currentView = view;

    if (view === 'todos') {
      this.elements.viewTodos?.classList.add('active');
      this.elements.viewNotes?.classList.remove('active');
      this.elements.todosView?.classList.remove('hidden');
      this.elements.notesView?.classList.add('hidden');
    } else if (view === 'notes') {
      this.elements.viewTodos?.classList.remove('active');
      this.elements.viewNotes?.classList.add('active');
      this.elements.todosView?.classList.add('hidden');
      this.elements.notesView?.classList.remove('hidden');

      // Load notes into textarea
      if (this.elements.callNotesTextarea) {
        this.elements.callNotesTextarea.value = this.callNotes;
      }
    }
  }

  async copyNotes() {
    const notes = this.elements.callNotesTextarea?.value || this.callNotes;
    const success = await this.copyToClipboard(notes);

    if (success) {
      const originalText = this.elements.copyNotesBtn.textContent;
      this.elements.copyNotesBtn.textContent = '✓ Copied!';
      this.elements.copyNotesBtn.style.background = '#10b981';

      setTimeout(() => {
        this.elements.copyNotesBtn.textContent = originalText;
        this.elements.copyNotesBtn.style.background = '';
      }, 2000);
    } else {
      alert('Failed to copy notes. Please try again or copy manually from the textarea.');
    }
  }

  resetNotes() {
    if (confirm('Reset to template? Current notes will be lost.')) {
      this.callNotes = this.getNotesTemplate();
      if (this.elements.callNotesTextarea) {
        this.elements.callNotesTextarea.value = this.callNotes;
      }
      this.saveCallNotes();
    }
  }

  // ========================================
  // CATEGORY EDITING
  // ========================================

  showCategoriesModal() {
    if (!this.elements.categoriesModal || !this.elements.categoriesModalOverlay) return;

    // Render category edit list
    this.elements.categoriesEditList.innerHTML = this.categories.map(cat => `
      <div class="category-edit-item">
        <span class="category-icon" style="background-color: ${cat.color}20; color: ${cat.color};">${cat.icon}</span>
        <input
          type="text"
          class="category-name-input"
          value="${cat.name}"
          data-category-id="${cat.id}"
          placeholder="Category name"
        />
      </div>
    `).join('');

    this.elements.categoriesModal.classList.remove('hidden');
    this.elements.categoriesModalOverlay.classList.remove('hidden');
  }

  hideCategoriesModal() {
    if (!this.elements.categoriesModal || !this.elements.categoriesModalOverlay) return;

    this.elements.categoriesModal.classList.add('hidden');
    this.elements.categoriesModalOverlay.classList.add('hidden');
  }

  async saveCategoryChanges() {
    // Get all input values
    const inputs = this.elements.categoriesEditList.querySelectorAll('.category-name-input');

    inputs.forEach(input => {
      const categoryId = input.dataset.categoryId;
      const newName = input.value.trim();

      if (newName) {
        const category = this.categories.find(c => c.id === categoryId);
        if (category) {
          category.name = newName;
        }
      }
    });

    // Save to storage
    await this.saveCategories();

    // Re-render to show updated names
    this.render();

    // Close modal
    this.hideCategoriesModal();
  }

  // ========================================
  // SLACK EXPORT HELPERS
  // ========================================

  getWeekStart() {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, ...
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Days since Monday
    const monday = new Date(now);
    monday.setDate(now.getDate() - daysToMonday);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  getTeradataTasks(includeCompleted = true, includeActive = true) {
    const teradataId = 'cat-2';
    const weekStart = this.getWeekStart();

    return this.todos.filter(todo => {
      if (todo.categoryId !== teradataId) return false;

      if (todo.completed) {
        if (!includeCompleted) return false;
        // Only include if completed this week
        if (!todo.completedAt) return false;
        const completedDate = new Date(todo.completedAt);
        return completedDate >= weekStart;
      } else {
        return includeActive;
      }
    });
  }

  generateWeeklyReport() {
    const includeCompleted = this.elements.exportIncludeCompleted?.checked !== false;
    const includeActive = this.elements.exportIncludeActive?.checked !== false;
    const includePinned = this.elements.exportIncludePinned?.checked !== false;

    const weekStart = this.getWeekStart();
    const weekStartStr = weekStart.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    const teradataTasks = this.getTeradataTasks(includeCompleted, includeActive);

    const completedTasks = teradataTasks.filter(t => t.completed);
    const activeTasks = teradataTasks.filter(t => !t.completed && !t.pinned);
    const pinnedTasks = teradataTasks.filter(t => !t.completed && t.pinned);

    let report = `📊 **Teradata Project Management - Weekly Update**\nWeek of ${weekStartStr}\n\n`;

    // Completed section
    if (includeCompleted && completedTasks.length > 0) {
      report += `✅ **Completed This Week** (${completedTasks.length} ${completedTasks.length === 1 ? 'task' : 'tasks'})\n`;
      completedTasks.forEach(task => {
        const completedDate = new Date(task.completedAt);
        const completedStr = completedDate.toLocaleDateString('en-US', {
          weekday: 'short',
          hour: 'numeric',
          minute: '2-digit'
        });
        report += `• ${task.text} _(completed ${completedStr})_\n`;
      });
      report += '\n';
    }

    // In progress section
    if (includeActive && activeTasks.length > 0) {
      report += `🔥 **In Progress** (${activeTasks.length} ${activeTasks.length === 1 ? 'task' : 'tasks'})\n`;
      activeTasks.forEach(task => {
        report += `• ${task.text}\n`;
      });
      report += '\n';
    }

    // Pinned priorities section
    if (includePinned && pinnedTasks.length > 0) {
      report += `📌 **Pinned Priorities** (${pinnedTasks.length} ${pinnedTasks.length === 1 ? 'task' : 'tasks'})\n`;
      pinnedTasks.forEach(task => {
        report += `• ${task.text}\n`;
      });
      report += '\n';
    }

    // Check if report is empty
    if (completedTasks.length === 0 && activeTasks.length === 0 && pinnedTasks.length === 0) {
      report += `_No Teradata tasks to report this week._\n\n`;
    }

    report += `---\n_Generated ${new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })}_`;

    return report;
  }

  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      return false;
    }
  }

  showExportModal() {
    if (!this.elements.exportModal || !this.elements.exportModalOverlay) return;

    this.elements.exportModal.classList.remove('hidden');
    this.elements.exportModalOverlay.classList.remove('hidden');
    this.updateExportPreview();
  }

  hideExportModal() {
    if (!this.elements.exportModal || !this.elements.exportModalOverlay) return;

    this.elements.exportModal.classList.add('hidden');
    this.elements.exportModalOverlay.classList.add('hidden');
  }

  updateExportPreview() {
    if (!this.elements.exportPreview) return;

    const report = this.generateWeeklyReport();
    this.elements.exportPreview.value = report;
  }

  async handleExportCopy() {
    const report = this.generateWeeklyReport();
    const success = await this.copyToClipboard(report);

    if (success) {
      // Show success feedback
      const originalText = this.elements.exportCopyBtn.innerHTML;
      this.elements.exportCopyBtn.innerHTML = '✓ Copied!';
      this.elements.exportCopyBtn.style.background = '#10b981';

      setTimeout(() => {
        this.elements.exportCopyBtn.innerHTML = originalText;
        this.elements.exportCopyBtn.style.background = '';
        this.hideExportModal();
      }, 1500);
    } else {
      alert('Failed to copy to clipboard. Please try again or copy manually from the preview.');
    }
  }

  // ========================================
  // RENDERING
  // ========================================

  render() {
    // Update stats
    const completedCount = this.todos.filter(t => t.completed).length;
    const todayCount = this.getTodayCompletedCount();

    this.elements.completedCount.textContent = completedCount;
    this.elements.todayCount.textContent = todayCount;

    // Render category dropdown and filter tabs
    this.renderCategoryDropdown();
    this.renderCategoryFilterTabs();

    // Filter to only show incomplete todos
    let activeTodos = this.todos.filter(t => !t.completed);

    // Apply current filter
    if (this.currentFilter === 'pinned') {
      activeTodos = activeTodos.filter(t => t.pinned);
    } else if (this.currentFilter === 'recent') {
      // Show todos from last 3 days
      const threeDaysAgo = Date.now() - (3 * 24 * 60 * 60 * 1000);
      activeTodos = activeTodos.filter(t => new Date(t.createdAt).getTime() > threeDaysAgo);
    } else if (this.currentFilter.startsWith('category:')) {
      // Filter by category
      const categoryId = this.currentFilter.replace('category:', '');
      activeTodos = activeTodos.filter(t => t.categoryId === categoryId);
    }

    // Sort: pinned todos first, then by creation date
    activeTodos.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0; // Keep original order within each group
    });

    // Show/hide empty state (only if no active todos)
    if (activeTodos.length === 0) {
      this.elements.emptyState.classList.remove('hidden');
      this.elements.todoList.innerHTML = '';
      return;
    }

    this.elements.emptyState.classList.add('hidden');

    // Render only active (incomplete) todos
    this.elements.todoList.innerHTML = activeTodos.map(todo => `
      <li class="todo-item ${todo.pinned ? 'pinned' : ''}" data-id="${todo.id}">
        ${todo.pinned ? '<div class="pin-indicator" title="Pinned">📌</div>' : ''}
        ${this.renderCategoryBadge(todo.categoryId)}
        <div class="todo-checkbox"></div>
        <div class="todo-text-container">
          <span class="todo-text" contenteditable="false" data-raw-text="${this.escapeHtml(todo.text)}">
            ${this.parseMarkdown(todo.text)}
          </span>
          <span class="todo-timestamp">${this.getTimeAgo(todo.createdAt)}</span>
        </div>
        <div class="todo-actions">
          <button class="btn-icon btn-pin-toggle" title="${todo.pinned ? 'Unpin' : 'Pin'}">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="${todo.pinned ? '#f59e0b' : 'none'}" stroke="currentColor">
              <path d="M8 2v6M5 5l3-3 3 3M8 8v6M6 14h4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button class="btn-icon btn-edit" title="Edit">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor">
              <path d="M2 16h2l8-8-2-2-8 8v2zM14 4l-2-2 2-2 2 2-2 2z" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <button class="btn-icon btn-delete" title="Delete">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor">
              <path d="M4 4l10 10M14 4l-10 10" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </li>
    `).join('');
  }

  // ========================================
  // EDITING FUNCTIONALITY
  // ========================================

  startEdit(id) {
    const todoItem = this.elements.todoList.querySelector(`[data-id="${id}"]`);
    const textElement = todoItem.querySelector('.todo-text');

    // Get the raw markdown text from data attribute
    const todo = this.todos.find(t => t.id === id);
    const rawText = todo ? todo.text : textElement.textContent;

    textElement.contentEditable = true;
    textElement.classList.add('editing');
    textElement.textContent = rawText; // Show raw markdown for editing
    textElement.focus();

    // Select all text
    const range = document.createRange();
    range.selectNodeContents(textElement);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  handleEdit(id, element) {
    element.contentEditable = false;
    element.classList.remove('editing');

    // Use innerText to preserve line breaks (converts <br> to \n)
    const newText = element.innerText.trim();
    if (newText) {
      this.editTodo(id, newText);
    } else {
      this.render(); // Revert if empty
    }
  }

  handleEditKeypress(event, id, element) {
    // This method is no longer used - keeping for backwards compatibility
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      element.blur();
    }
  }

  // ========================================
  // CELEBRATION EFFECT
  // ========================================

  celebrate() {
    // Add celebration class to trigger animation
    const lastTodo = this.elements.todoList.querySelector('.todo-item');
    if (lastTodo) {
      lastTodo.classList.add('celebrating');
      setTimeout(() => lastTodo.classList.remove('celebrating'), 500);
    }

    // Confetti effect
    this.createConfetti();
  }

  createConfetti() {
    const canvas = this.elements.confettiCanvas;
    const ctx = canvas.getContext('2d');

    // Set canvas size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Confetti particles
    const particles = [];
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    // Create particles
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -10,
        size: Math.random() * 6 + 4,
        speedY: Math.random() * 3 + 2,
        speedX: (Math.random() - 0.5) * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10
      });
    }

    // Animation loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let activeParticles = 0;

      particles.forEach(p => {
        if (p.y < canvas.height) {
          activeParticles++;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();

          p.y += p.speedY;
          p.x += p.speedX;
          p.rotation += p.rotationSpeed;
          p.speedY += 0.1; // Gravity
        }
      });

      if (activeParticles > 0) {
        requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animate();
  }

  // ========================================
  // UTILITY
  // ========================================

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  parseMarkdown(text) {
    // Escape HTML first for security
    let html = this.escapeHtml(text);

    // Parse markdown links: [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="todo-link">$1</a>');

    // Auto-detect and linkify plain URLs (must come after markdown links)
    html = html.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="todo-link">$1</a>');

    // Parse bold: **text**
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Parse italic: *text* (but not if it's part of **)
    html = html.replace(/(?<!\*)\*(?!\*)([^*]+)\*(?!\*)/g, '<em>$1</em>');

    // Preserve line breaks
    html = html.replace(/\n/g, '<br>');

    return html;
  }
}

// ========================================
// INITIALIZE APP
// ========================================

const app = new TodoApp();
