// State
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let budget = parseFloat(localStorage.getItem('budget')) || 0;
let editingId = null;

// DOM Elements
const transactionForm = document.getElementById('transactionForm');
const editForm = document.getElementById('editForm');
const transactionsList = document.getElementById('transactionsList');
const emptyState = document.getElementById('emptyState');
const totalBalance = document.getElementById('totalBalance');
const totalIncome = document.getElementById('totalIncome');
const totalExpenses = document.getElementById('totalExpenses');
const searchInput = document.getElementById('searchInput');
const filterCategory = document.getElementById('filterCategory');
const filterType = document.getElementById('filterType');
const editModal = document.getElementById('editModal');
const budgetAlert = document.getElementById('budgetAlert');
const budgetLimit = document.getElementById('budgetLimit');
const setBudgetBtn = document.getElementById('setBudgetBtn');
const budgetInfo = document.getElementById('budgetInfo');
const exportBtn = document.getElementById('exportBtn');
const themeToggle = document.getElementById('themeToggle');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    setTodayDate();
    renderTransactions();
    updateSummary();
    updateBudgetInfo();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    transactionForm.addEventListener('submit', addTransaction);
    editForm.addEventListener('submit', saveEdit);
    searchInput.addEventListener('input', renderTransactions);
    filterCategory.addEventListener('change', renderTransactions);
    filterType.addEventListener('change', renderTransactions);
    document.getElementById('closeModal').addEventListener('click', closeModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeModal();
    });
    setBudgetBtn.addEventListener('click', setBudget);
    exportBtn.addEventListener('click', exportToCSV);
    themeToggle.addEventListener('click', toggleTheme);
}

// Set Today's Date
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').value = today;
}

// Add Transaction
function addTransaction(e) {
    e.preventDefault();
    
    const transaction = {
        id: generateId(),
        description: document.getElementById('description').value,
        amount: parseFloat(document.getElementById('amount').value),
        type: document.getElementById('type').value,
        category: document.getElementById('category').value,
        date: document.getElementById('date').value
    };
    
    transactions.unshift(transaction);
    saveTransactions();
    renderTransactions();
    updateSummary();
    checkBudget();
    transactionForm.reset();
    setTodayDate();
}

// Render Transactions
function renderTransactions() {
    const search = searchInput.value.toLowerCase();
    const catFilter = filterCategory.value;
    const typeFilter = filterType.value;
    
    let filtered = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(search);
        const matchesCategory = catFilter === 'all' || t.category === catFilter;
        const matchesType = typeFilter === 'all' || t.type === typeFilter;
        return matchesSearch && matchesCategory && matchesType;
    });
    
    if (filtered.length === 0) {
        transactionsList.innerHTML = '';
        emptyState.classList.add('show');
        return;
    }
    
    emptyState.classList.remove('show');
    
    transactionsList.innerHTML = filtered.map(t => `
        <div class="transaction-item ${t.type}">
            <div class="transaction-info">
                <div class="transaction-title">${t.description}</div>
                <div class="transaction-meta">
                    <span>${getCategoryIcon(t.category)} ${t.category}</span>
                    <span>📅 ${formatDate(t.date)}</span>
                </div>
            </div>
            <div class="transaction-amount">${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}</div>
            <div class="transaction-actions">
                <button class="btn-action" onclick="editTransaction('${t.id}')" title="Edit">✏️</button>
                <button class="btn-action" onclick="deleteTransaction('${t.id}')" title="Delete">🗑️</button>
            </div>
        </div>
    `).join('');
}

// Edit Transaction
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;
    
    editingId = id;
    document.getElementById('editId').value = id;
    document.getElementById('editDescription').value = transaction.description;
    document.getElementById('editAmount').value = transaction.amount;
    document.getElementById('editType').value = transaction.type;
    document.getElementById('editCategory').value = transaction.category;
    document.getElementById('editDate').value = transaction.date;
    
    editModal.classList.add('show');
}

// Save Edit
function saveEdit(e) {
    e.preventDefault();
    
    const id = document.getElementById('editId').value;
    const index = transactions.findIndex(t => t.id === id);
    
    if (index !== -1) {
        transactions[index] = {
            id,
            description: document.getElementById('editDescription').value,
            amount: parseFloat(document.getElementById('editAmount').value),
            type: document.getElementById('editType').value,
            category: document.getElementById('editCategory').value,
            date: document.getElementById('editDate').value
        };
        
        saveTransactions();
        renderTransactions();
        updateSummary();
        checkBudget();
        closeModal();
    }
}

// Delete Transaction
function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions();
        renderTransactions();
        updateSummary();
        checkBudget();
    }
}

// Update Summary
function updateSummary() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = income - expenses;
    
    totalIncome.textContent = `$${income.toFixed(2)}`;
    totalExpenses.textContent = `$${expenses.toFixed(2)}`;
    totalBalance.textContent = `$${balance.toFixed(2)}`;
}

// Budget Functions
function setBudget() {
    const value = parseFloat(budgetLimit.value);
    if (value && value > 0) {
        budget = value;
        localStorage.setItem('budget', budget);
        updateBudgetInfo();
        checkBudget();
        budgetLimit.value = '';
    }
}

function updateBudgetInfo() {
    if (budget > 0) {
        const expenses = transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const remaining = budget - expenses;
        const percentage = ((expenses / budget) * 100).toFixed(1);
        
        budgetInfo.textContent = `Budget: $${budget.toFixed(2)} | Spent: $${expenses.toFixed(2)} (${percentage}%) | Remaining: $${remaining.toFixed(2)}`;
    } else {
        budgetInfo.textContent = 'No budget set';
    }
}

function checkBudget() {
    if (budget > 0) {
        const expenses = transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        if (expenses > budget) {
            budgetAlert.classList.add('show');
        } else {
            budgetAlert.classList.remove('show');
        }
        
        updateBudgetInfo();
    }
}

// Export to CSV
function exportToCSV() {
    if (transactions.length === 0) {
        alert('No transactions to export!');
        return;
    }
    
    const headers = ['Date', 'Description', 'Category', 'Type', 'Amount'];
    const rows = transactions.map(t => [
        t.date,
        t.description,
        t.category,
        t.type,
        t.amount.toFixed(2)
    ]);
    
    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.join(',') + '\n';
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

// Close Modal
function closeModal() {
    editModal.classList.remove('show');
    editingId = null;
}

// Theme Toggle
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('expenseTheme', isDark ? 'dark' : 'light');
}

function loadTheme() {
    const theme = localStorage.getItem('expenseTheme');
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
}

// Utility Functions
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

function generateId() {
    return 'txn_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getCategoryIcon(category) {
    const icons = {
        'Food': '🍔',
        'Travel': '✈️',
        'Shopping': '🛍️',
        'Bills': '💡',
        'Entertainment': '🎬',
        'Health': '🏥',
        'Salary': '💼',
        'Other': '📦'
    };
    return icons[category] || '📦';
}
