class TaskerPro {
    constructor() {
        this.tasks = [];
        this.currentTab = 'active';
        this.isDescriptionExpanded = false;
        this.init();
    }

    async init() {
        await this.loadData();
        this.bindEvents();
        this.render();
        this.updateStats();
    }

    async loadData() {
        try {
            const result = await chrome.storage.local.get(['tasks', 'settings']);
            this.tasks = result.tasks || [];
            this.settings = result.settings || { theme: 'light', animations: true };
        } catch (error) {
            console.error('Error loading data:', error);
            this.tasks = [];
        }
    }

    async saveData() {
        try {
            await chrome.storage.local.set({ 
                tasks: this.tasks,
                settings: this.settings 
            });
        } catch (error) {
            console.error('Error saving data:', error);
        }
    }

    bindEvents() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.switchTab(tab);
            });
        });

        const taskTitle = document.getElementById('taskTitle');
        const taskDescription = document.getElementById('taskDescription');
        const expandBtn = document.getElementById('expandBtn');
        const addTaskBtn = document.getElementById('addTaskBtn');

        expandBtn.addEventListener('click', () => {
            this.toggleDescription();
        });

        addTaskBtn.addEventListener('click', () => {
            this.addTask();
        });

        taskTitle.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                if (!this.isDescriptionExpanded) {
                    this.addTask();
                } else {
                    taskDescription.focus();
                }
            }
        });

        taskDescription.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.addTask();
            }
        });

        const markAllComplete = document.getElementById('markAllComplete');
        const deleteAllActive = document.getElementById('deleteAllActive');
        const clearCompletedBtn = document.getElementById('clearCompletedBtn');

        markAllComplete?.addEventListener('click', () => this.markAllComplete());
        deleteAllActive?.addEventListener('click', () => this.deleteAllActive());
        clearCompletedBtn?.addEventListener('click', () => this.clearCompleted());

        taskTitle.focus();
    }

    switchTab(tab) {
        this.currentTab = tab;

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });

        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tab}Tab`);
        });

        const quickActions = document.getElementById('quickActions');
        const activeTasks = this.tasks.filter(task => !task.completed);
        if (tab === 'active' && activeTasks.length > 1) {
            quickActions.style.display = 'block';
        } else {
            quickActions.style.display = 'none';
        }

        this.render();
    }

    toggleDescription() {
        this.isDescriptionExpanded = !this.isDescriptionExpanded;
        const descriptionGroup = document.getElementById('descriptionGroup');
        const expandBtn = document.getElementById('expandBtn');

        if (this.isDescriptionExpanded) {
            descriptionGroup.style.display = 'block';
            expandBtn.classList.add('active');
            setTimeout(() => {
                document.getElementById('taskDescription').focus();
            }, 100);
        } else {
            descriptionGroup.style.display = 'none';
            expandBtn.classList.remove('active');
        }
    }

    addTask() {
        const titleInput = document.getElementById('taskTitle');
        const descriptionInput = document.getElementById('taskDescription');
        
        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();

        if (!title) {
            titleInput.focus();
            this.showError('Please enter a task title');
            return;
        }

        const task = {
            id: Date.now(),
            title: title,
            description: description,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null,
            priority: 'medium'
        };

        this.tasks.unshift(task);
        
        titleInput.value = '';
        descriptionInput.value = '';
        
        if (this.isDescriptionExpanded) {
            this.toggleDescription();
        }
        
        titleInput.focus();
        
        this.saveData();
        this.render();
        this.updateStats();
        
        if (this.currentTab !== 'active') {
            this.switchTab('active');
        }
        
        this.showSuccess('Task added successfully!');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            
            this.saveData();
            this.render();
            this.updateStats();
            
            const message = task.completed ? 'Task completed! 🎉' : 'Task reactivated';
            this.showSuccess(message);
        }
    }

    deleteTask(id) {
        const taskIndex = this.tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            this.tasks.splice(taskIndex, 1);
            this.saveData();
            this.render();
            this.updateStats();
            this.showSuccess('Task deleted');
        }
    }

    markAllComplete() {
        const activeTasks = this.tasks.filter(task => !task.completed);
        if (activeTasks.length === 0) return;
        
        activeTasks.forEach(task => {
            task.completed = true;
            task.completedAt = new Date().toISOString();
        });
        
        this.saveData();
        this.render();
        this.updateStats();
        this.showSuccess(`${activeTasks.length} tasks completed!`);
        
        setTimeout(() => {
            this.switchTab('completed');
        }, 1000);
    }

    deleteAllActive() {
        const activeTasks = this.tasks.filter(task => !task.completed);
        if (activeTasks.length === 0) return;
        
        if (!confirm(`Are you sure you want to delete all ${activeTasks.length} active tasks? This cannot be undone.`)) {
            return;
        }
        
        this.tasks = this.tasks.filter(task => task.completed);
        this.saveData();
        this.render();
        this.updateStats();
        this.showSuccess('All active tasks deleted');
    }

    clearCompleted() {
        const completedTasks = this.tasks.filter(task => task.completed);
        if (completedTasks.length === 0) return;
        
        if (!confirm(`Are you sure you want to clear all ${completedTasks.length} completed tasks?`)) {
            return;
        }
        
        this.tasks = this.tasks.filter(task => !task.completed);
        this.saveData();
        this.render();
        this.updateStats();
        this.showSuccess('Completed tasks cleared');

        if (this.tasks.filter(task => task.completed).length === 0) {
            this.switchTab('active');
        }
    }

    updateStats() {
        const totalTasks = this.tasks.length;
        const activeTasks = this.tasks.filter(task => !task.completed).length;
        const completedTasks = this.tasks.filter(task => task.completed).length;

        document.getElementById('totalCount').textContent = totalTasks;
        document.getElementById('activeCount').textContent = activeTasks;

        document.getElementById('activeBadge').textContent = activeTasks;
        document.getElementById('completedBadge').textContent = completedTasks;

        const quickActions = document.getElementById('quickActions');
        if (this.currentTab === 'active' && activeTasks > 1) {
            quickActions.style.display = 'block';
        } else {
            quickActions.style.display = 'none';
        }
    }

    render() {
        const activeTaskList = document.getElementById('activeTaskList');
        const completedTaskList = document.getElementById('completedTaskList');

        activeTaskList.innerHTML = '';
        completedTaskList.innerHTML = '';

        const activeTasks = this.tasks.filter(task => !task.completed);
        const completedTasks = this.tasks.filter(task => task.completed);

        if (activeTasks.length === 0) {
            activeTaskList.innerHTML = this.getEmptyState('active');
        } else {
            activeTasks.forEach(task => {
                activeTaskList.appendChild(this.createTaskElement(task));
            });
        }

        if (completedTasks.length === 0) {
            completedTaskList.innerHTML = this.getEmptyState('completed');
        } else {
            completedTasks.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
            completedTasks.forEach(task => {
                completedTaskList.appendChild(this.createTaskElement(task));
            });
        }
    }

    createTaskElement(task) {
        const taskElement = document.createElement('div');
        taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
        
        const timeAgo = this.getTimeAgo(task.completed ? task.completedAt : task.createdAt);
        const status = task.completed ? 'Completed' : 'Created';
        
        taskElement.innerHTML = `
            <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-id="${task.id}">
                <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
            </div>
            <div class="task-content">
                <div class="task-title">${this.escapeHtml(task.title)}</div>
                ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                <div class="task-meta">
                    <span>${status} ${timeAgo}</span>
                    <span class="task-id">#${task.id.toString().slice(-4)}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn delete-btn" data-id="${task.id}" title="Delete task">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                    </svg>
                </button>
            </div>
        `;

        const checkbox = taskElement.querySelector('.task-checkbox');
        const deleteBtn = taskElement.querySelector('.delete-btn');

        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleTask(task.id);
        });

        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteTask(task.id);
        });

        taskElement.addEventListener('click', () => {
            this.toggleTask(task.id);
        });

        return taskElement;
    }

    getEmptyState(type) {
        if (type === 'active') {
            return `
                <div class="empty-state">
                    <div class="empty-icon">🎯</div>
                    <div class="empty-title">No active tasks</div>
                    <div class="empty-description">Add a task above to get started on your productivity journey</div>
                </div>
            `;
        } else {
            return `
                <div class="empty-state">
                    <div class="empty-icon">✨</div>
                    <div class="empty-title">No completed tasks yet</div>
                    <div class="empty-description">Complete some tasks to see them here and celebrate your progress</div>
                </div>
            `;
        }
    }

    getTimeAgo(dateString) {
        const now = new Date();
        const date = new Date(dateString);
        const diffInSeconds = Math.floor((now - date) / 1000);

        if (diffInSeconds < 60) {
            return 'just now';
        } else if (diffInSeconds < 3600) {
            const minutes = Math.floor(diffInSeconds / 60);
            return `${minutes}m ago`;
        } else if (diffInSeconds < 86400) {
            const hours = Math.floor(diffInSeconds / 3600);
            return `${hours}h ago`;
        } else if (diffInSeconds < 2592000) {
            const days = Math.floor(diffInSeconds / 86400);
            return `${days}d ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'success') {
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? 'var(--success)' : 'var(--danger)'};
            color: white;
            padding: 12px 16px;
            border-radius: var(--radius-md);
            font-size: 13px;
            font-weight: 600;
            box-shadow: var(--shadow-lg);
            z-index: 1000;
            animation: slideInRight 0.3s ease;
            max-width: 250px;
        `;

        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        // setTimeout(() => {
        //     notification.style.animation = 'slideOutRight 0.3s ease';
        //     setTimeout(() => {
        //         if (notification.parentNode) {
        //             notification.remove();
        //         }
        //     }, 300);
        // }, 3000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new TaskerPro();
});