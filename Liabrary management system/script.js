/**
 * Lumina Library Management System
 * Core State & UI Logic
 */

// --- Mock Data ---
const DEFAULT_DATA = {
    users: [
        { id: 'U001', name: 'System Admin', username: 'admin', password: '123', role: 'admin' },
        { id: 'U002', name: 'John Doe', username: 'student1', password: '123', role: 'student' }
    ],
    books: [
        { id: 'B001', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', status: 'available' },
        { id: 'B002', title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Fiction', status: 'issued' },
        { id: 'B003', title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'Science', status: 'available' },
        { id: 'B004', title: 'Clean Code', author: 'Robert C. Martin', category: 'Technology', status: 'available' },
        { id: 'B005', title: 'The Art of War', author: 'Sun Tzu', category: 'History', status: 'available' }
    ],
    transactions: [
        { bookId: 'B002', userId: 'U002', issueDate: '2023-10-01', dueDate: '2023-10-15', status: 'active' }
    ],
    activityLog: [
        { message: 'System initialized.', time: new Date().toISOString() }
    ]
};

// --- State Management ---
const state = {
    currentUser: null,
    users: [],
    books: [],
    transactions: [],
    activityLog: [],

    init() {
        if (!localStorage.getItem('lumina_data')) {
            localStorage.setItem('lumina_data', JSON.stringify(DEFAULT_DATA));
        }
        const data = JSON.parse(localStorage.getItem('lumina_data'));
        this.users = data.users;
        this.books = data.books;
        this.transactions = data.transactions;
        this.activityLog = data.activityLog || [];
        
        const loggedInUser = sessionStorage.getItem('lumina_user');
        if (loggedInUser) {
            this.currentUser = JSON.parse(loggedInUser);
        }
    },

    save() {
        const data = {
            users: this.users,
            books: this.books,
            transactions: this.transactions,
            activityLog: this.activityLog
        };
        localStorage.setItem('lumina_data', JSON.stringify(data));
    },

    logActivity(message) {
        this.activityLog.unshift({ message, time: new Date().toISOString() });
        if(this.activityLog.length > 10) this.activityLog.pop();
        this.save();
        ui.renderDashboard();
    }
};

// --- UI Controller ---
const ui = {
    sections: ['auth-section', 'dashboard-section', 'books-section', 'issue-section', 'users-section', 'catalog-section', 'profile-section'],
    
    init() {
        this.cacheDOM();
        this.bindEvents();
        this.initTheme();
        
        if (state.currentUser) {
            this.setupNavigation();
            this.navigate(state.currentUser.role === 'admin' ? 'dashboard-section' : 'catalog-section');
        } else {
            this.navigate('auth-section');
        }
    },

    cacheDOM() {
        this.nav = document.getElementById('main-nav');
        this.navLinks = document.getElementById('nav-links');
        this.userMenuDiv = document.getElementById('user-menu');
        this.navUsername = document.getElementById('nav-username');
        this.themeToggle = document.getElementById('theme-toggle');
        this.toastContainer = document.getElementById('toast-container');
    },

    bindEvents() {
        // Theme
        this.themeToggle.addEventListener('click', () => {
            document.body.dataset.theme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
            localStorage.setItem('lumina_theme', document.body.dataset.theme);
        });

        // Auth
        document.getElementById('auth-form').addEventListener('submit', app.login);
        document.getElementById('btn-logout').addEventListener('click', app.logout);

        // Books
        document.getElementById('add-book-form').addEventListener('submit', app.addBook);
        document.getElementById('admin-book-search').addEventListener('input', (e) => this.renderAdminBooks(e.target.value));

        // Users
        document.getElementById('add-user-form').addEventListener('submit', app.addUser);

        // Issue / Return
        document.getElementById('issue-book-form').addEventListener('submit', app.issueBook);
        document.getElementById('return-book-form').addEventListener('submit', app.returnBook);

        // Catalog
        document.getElementById('catalog-search').addEventListener('input', app.filterCatalog);
        document.getElementById('catalog-category-filter').addEventListener('change', app.filterCatalog);
    },

    initTheme() {
        const savedTheme = localStorage.getItem('lumina_theme') || 'light';
        document.body.dataset.theme = savedTheme;
    },

    navigate(sectionId) {
        // Hide all sections
        this.sections.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });

        // Show target section
        const target = document.getElementById(sectionId);
        if (target) {
            target.classList.remove('hidden');
            target.classList.remove('active'); // reset animation
            void target.offsetWidth; // trigger reflow
            target.classList.add('active');
        }

        // Update Nav UI
        if (sectionId === 'auth-section') {
            this.nav.classList.add('hidden');
        } else {
            this.nav.classList.remove('hidden');
            this.navUsername.textContent = state.currentUser.name;
            this.userMenuDiv.classList.remove('hidden');
            
            // Highlight nav link
            document.querySelectorAll('.nav-links a').forEach(a => {
                a.classList.remove('active');
                if(a.dataset.target === sectionId) a.classList.add('active');
            });
        }

        // Load targeted data
        this.loadSectionData(sectionId);
    },

    setupNavigation() {
        this.navLinks.innerHTML = '';
        const role = state.currentUser.role;

        const links = [];
        if (role === 'admin') {
            links.push({ id: 'dashboard-section', label: 'Dashboard' });
            links.push({ id: 'books-section', label: 'Books' });
            links.push({ id: 'issue-section', label: 'Issue/Return' });
            links.push({ id: 'users-section', label: 'Users' });
        } else {
            links.push({ id: 'catalog-section', label: 'Catalog' });
        }
        links.push({ id: 'profile-section', label: 'Profile' });

        links.forEach(link => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = '#';
            a.textContent = link.label;
            a.dataset.target = link.id;
            a.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigate(link.id);
            });
            li.appendChild(a);
            this.navLinks.appendChild(li);
        });
    },

    loadSectionData(sectionId) {
        switch(sectionId) {
            case 'dashboard-section': this.renderDashboard(); break;
            case 'books-section': this.renderAdminBooks(); break;
            case 'users-section': this.renderUsers(); break;
            case 'issue-section': this.renderIssuedBooks(); break;
            case 'catalog-section': this.renderCatalog(); break;
            case 'profile-section': this.renderProfile(); break;
        }
    },

    showModal(modalId) {
        document.getElementById(modalId).classList.remove('hidden');
    },

    hideModal(modalId) {
        document.getElementById(modalId).classList.add('hidden');
        const form = document.querySelector(`#${modalId} form`);
        if (form) form.reset();
    },

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class='bx ${type === 'success' ? 'bx-check-circle' : 'bx-error-circle'}'></i>
            <span>${message}</span>
        `;
        this.toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('removing');
            toast.addEventListener('animationend', () => toast.remove());
        }, 3000);
    },

    // --- Render Methods ---
    renderDashboard() {
        document.getElementById('stat-total-books').textContent = state.books.length;
        document.getElementById('stat-issued-books').textContent = state.books.filter(b => b.status === 'issued').length;
        document.getElementById('stat-available-books').textContent = state.books.filter(b => b.status === 'available').length;
        document.getElementById('stat-users').textContent = state.users.length;

        const list = document.getElementById('recent-activity-list');
        list.innerHTML = state.activityLog.map(log => `
            <li class="activity-item">
                <i class='bx bx-time'></i>
                <div>
                    <p style="margin:0; color:var(--text-main); font-weight:500;">${log.message}</p>
                    <small style="color:var(--text-muted)">${new Date(log.time).toLocaleString()}</small>
                </div>
            </li>
        `).join('');
    },

    renderAdminBooks(query = '') {
        const tbody = document.getElementById('admin-books-tbody');
        const books = state.books.filter(b => 
            b.title.toLowerCase().includes(query.toLowerCase()) || 
            b.author.toLowerCase().includes(query.toLowerCase()) ||
            b.id.toLowerCase().includes(query.toLowerCase())
        );

        tbody.innerHTML = books.map(b => `
            <tr>
                <td><strong>${b.id}</strong></td>
                <td>${b.title}</td>
                <td>${b.author}</td>
                <td>${b.category}</td>
                <td><span class="badge ${b.status}">${b.status}</span></td>
                <td>
                    <button class="icon-btn" onclick="app.deleteBook('${b.id}')" title="Delete">
                        <i class='bx bx-trash' style="color: var(--danger)"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    },

    renderUsers() {
        const tbody = document.getElementById('users-tbody');
        tbody.innerHTML = state.users.map(u => {
            const issuedCount = state.transactions.filter(t => t.userId === u.id && t.status === 'active').length;
            return `
            <tr>
                <td><strong>${u.id}</strong></td>
                <td>${u.name}</td>
                <td><span class="badge ${u.role}">${u.role}</span></td>
                <td>${issuedCount}</td>
                <td>
                    ${u.role !== 'admin' ? `
                    <button class="icon-btn" onclick="app.deleteUser('${u.id}')" title="Delete">
                        <i class='bx bx-trash' style="color: var(--danger)"></i>
                    </button>` : ''}
                </td>
            </tr>
            `;
        }).join('');
    },

    renderIssuedBooks() {
        const tbody = document.getElementById('issued-books-tbody');
        const activeTrans = state.transactions.filter(t => t.status === 'active');
        
        tbody.innerHTML = activeTrans.map(t => {
            const isOverdue = new Date(t.dueDate) < new Date();
            return `
            <tr style="${isOverdue ? 'background: rgba(226, 125, 96, 0.05);' : ''}">
                <td><strong>${t.bookId}</strong></td>
                <td>${t.userId}</td>
                <td>${t.issueDate}</td>
                <td style="${isOverdue ? 'color: var(--danger); font-weight:600;' : ''}">${t.dueDate}</td>
                <td><span class="badge ${isOverdue ? 'issued' : 'available'}">${isOverdue ? 'Overdue' : 'Active'}</span></td>
            </tr>
            `;
        }).join('');
    },

    renderCatalog(booksToRender = state.books) {
        const grid = document.getElementById('catalog-grid');
        grid.innerHTML = booksToRender.map(b => `
            <div class="book-card glass">
                <div class="book-cover">
                    <i class='bx bx-book-open'></i>
                </div>
                <h3>${b.title}</h3>
                <p>${b.author}</p>
                <div style="margin-top: auto; display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size: 0.8rem; color:var(--text-muted);">${b.category}</span>
                    <span class="badge ${b.status}">${b.status}</span>
                </div>
            </div>
        `).join('');
    },

    renderProfile() {
        const u = state.currentUser;
        document.getElementById('profile-name').textContent = u.name;
        document.getElementById('profile-role').textContent = u.role.toUpperCase();
        document.getElementById('profile-role').className = `badge ${u.role}`;

        const myTrans = state.transactions.filter(t => t.userId === u.id && t.status === 'active');
        document.getElementById('profile-books-count').textContent = myTrans.length;

        const tbody = document.getElementById('my-books-tbody');
        tbody.innerHTML = myTrans.map(t => {
            const book = state.books.find(b => b.id === t.bookId);
            const isOverdue = new Date(t.dueDate) < new Date();
            return `
            <tr>
                <td><strong>${t.bookId}</strong></td>
                <td>${book ? book.title : 'Unknown'}</td>
                <td>${t.issueDate}</td>
                <td style="${isOverdue ? 'color: var(--danger);' : ''}">${t.dueDate}</td>
                <td><span class="badge ${isOverdue ? 'issued' : 'available'}">${isOverdue ? 'Overdue' : 'Active'}</span></td>
            </tr>
            `;
        }).join('');
    }
};

// --- App Logic ---
const app = {
    login(e) {
        e.preventDefault();
        const un = document.getElementById('username').value;
        const pw = document.getElementById('password').value;

        // In a real app, do not use username/password matching like this due to security issues.
        // However, this is just a quick demo bypassing real auth. Use user object from mock data
        const fallbackUsers = {
             'admin': { id: 'U001', name: 'System Admin', role: 'admin' },
             'student': { id: 'U002', name: 'Demo Student', role: 'student' }
        };

        let user = state.users.find(u => u.username === un && u.password === pw);

        // Fallback for demo ease
        if(!user && (un === 'admin' && pw === 'admin')) user = fallbackUsers.admin;
        if(!user && (un === 'student' && pw === 'student')) user = fallbackUsers.student;
        
        if (user) {
            state.currentUser = user;
            sessionStorage.setItem('lumina_user', JSON.stringify(user));
            ui.showToast(`Welcome back, ${user.name}`);
            ui.setupNavigation();
            ui.navigate(user.role === 'admin' ? 'dashboard-section' : 'catalog-section');
        } else {
            ui.showToast('Invalid credentials', 'error');
        }
    },

    logout() {
        state.currentUser = null;
        sessionStorage.removeItem('lumina_user');
        ui.navigate('auth-section');
        document.getElementById('auth-form').reset();
    },

    addBook(e) {
        e.preventDefault();
        const id = document.getElementById('add-book-id').value.trim();
        const title = document.getElementById('add-book-title').value.trim();
        const author = document.getElementById('add-book-author').value.trim();
        const category = document.getElementById('add-book-category').value;

        if (state.books.find(b => b.id === id)) {
            ui.showToast('Book ID already exists', 'error');
            return;
        }

        state.books.push({ id, title, author, category, status: 'available' });
        state.logActivity(`Book added: ${title} (${id})`);
        
        ui.hideModal('add-book-modal');
        ui.renderAdminBooks();
        ui.showToast('Book added successfully');
    },

    deleteBook(id) {
        if (confirm('Are you sure you want to delete this book?')) {
            // check if issued
            const isIssued = state.transactions.find(t => t.bookId === id && t.status === 'active');
            if (isIssued) {
                 ui.showToast('Cannot delete an issued book.', 'error');
                 return;
            }
            state.books = state.books.filter(b => b.id !== id);
            state.logActivity(`Book deleted: ${id}`);
            ui.renderAdminBooks();
            ui.showToast('Book deleted');
        }
    },

    addUser(e) {
        e.preventDefault();
        const id = document.getElementById('add-user-id').value.trim();
        const name = document.getElementById('add-user-name').value.trim();
        const password = document.getElementById('add-user-password').value;
        const role = document.getElementById('add-user-role').value;

        if (state.users.find(u => u.id === id)) {
            ui.showToast('User ID already exists', 'error');
            return;
        }

        state.users.push({ id, name, username: id.toLowerCase(), password, role });
        state.logActivity(`User added: ${name} (${role})`);
        
        ui.hideModal('add-user-modal');
        ui.renderUsers();
        ui.showToast('User added successfully');
    },

    deleteUser(id) {
        if (confirm('Are you sure you want to remove this user?')) {
            const hasBooks = state.transactions.find(t => t.userId === id && t.status === 'active');
            if(hasBooks) {
                ui.showToast('Cannot delete user with active issued books.', 'error');
                return;
            }
            state.users = state.users.filter(u => u.id !== id);
            state.logActivity(`User deleted: ${id}`);
            ui.renderUsers();
            ui.showToast('User deleted');
        }
    },

    issueBook(e) {
        e.preventDefault();
        const bookId = document.getElementById('issue-book-id').value.trim();
        const userId = document.getElementById('issue-user-id').value.trim();

        const book = state.books.find(b => b.id === bookId);
        const user = state.users.find(u => u.id === userId);

        if (!book) return ui.showToast('Book not found', 'error');
        if (!user) return ui.showToast('User not found', 'error');
        if (book.status === 'issued') return ui.showToast('Book is already issued', 'error');

        book.status = 'issued';
        
        const issueDate = new Date();
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 14); // 14 days loan period

        state.transactions.push({
            bookId, 
            userId,
            issueDate: issueDate.toISOString().split('T')[0],
            dueDate: dueDate.toISOString().split('T')[0],
            status: 'active'
        });

        state.logActivity(`Book ${bookId} issued to ${userId}`);
        
        document.getElementById('issue-book-form').reset();
        ui.renderIssuedBooks();
        ui.showToast('Book issued successfully');
    },

    returnBook(e) {
        e.preventDefault();
        const bookId = document.getElementById('return-book-id').value.trim();

        const transIndex = state.transactions.findIndex(t => t.bookId === bookId && t.status === 'active');
        if (transIndex === -1) return ui.showToast('No active issue found for this book ID', 'error');

        const book = state.books.find(b => b.id === bookId);
        if (book) book.status = 'available';

        state.transactions[transIndex].status = 'returned';
        state.transactions[transIndex].returnDate = new Date().toISOString().split('T')[0];

        state.logActivity(`Book ${bookId} returned by ${state.transactions[transIndex].userId}`);

        document.getElementById('return-book-form').reset();
        ui.renderIssuedBooks();
        ui.showToast('Book returned successfully');
    },

    filterCatalog() {
        const query = document.getElementById('catalog-search').value.toLowerCase();
        const cat = document.getElementById('catalog-category-filter').value;

        const filtered = state.books.filter(b => {
            const matchQuery = b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query);
            const matchCat = cat === 'all' || b.category === cat;
            return matchQuery && matchCat;
        });

        ui.renderCatalog(filtered);
    }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    state.init();
    ui.init();
});
