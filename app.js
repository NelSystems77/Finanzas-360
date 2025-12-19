// --- VARIABLES GLOBALES ---
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let goals = JSON.parse(localStorage.getItem('goals')) || [];
let exchangeRate = parseFloat(localStorage.getItem('exchangeRate')) || 515; // Valor por defecto
let currentContext = 'personal'; 
let viewCurrency = 'CRC'; // Moneda en la que se ven los totales (CRC o USD)
let myChart = null;
let categoryChart = null;

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    // Cargar TC en el input
    document.getElementById('exchangeRateInput').value = exchangeRate;
    
    updateUI();
    renderGoals();
    setupEventListeners();
    
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').innerText = new Date().toLocaleDateString('es-CR', options);
});

// --- EVENT LISTENERS ---
function setupEventListeners() {
    document.getElementById('transactionForm').addEventListener('submit', addTransaction);
    document.getElementById('goalForm').addEventListener('submit', addGoal);
    
    document.getElementById('financeContext').addEventListener('change', (e) => {
        currentContext = e.target.value;
        updateUI();
    });

    document.getElementById('searchTrans').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = transactions.filter(t => 
            t.context === currentContext && 
            (t.desc.toLowerCase().includes(term) || t.category.toLowerCase().includes(term))
        );
        renderList(filtered);
    });
}

// --- NAVEGACIÓN ---
function showSection(sectionId) {
    document.querySelectorAll('section').forEach(sec => sec.classList.remove('active-section'));
    document.getElementById(sectionId).classList.add('active-section');
    
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    const navIndex = ['dashboard', 'transactions', 'add-entry', 'goals', 'settings'].indexOf(sectionId);
    if(navIndex !== -1 && navIndex !== 2) {
        const buttons = document.querySelectorAll('.nav-item');
        if(navIndex > 2) buttons[navIndex-1].classList.add('active');
        else buttons[navIndex].classList.add('active');
    }
}

// --- LÓGICA DE TRANSACCIONES ---
function addTransaction(e) {
    e.preventDefault();
    
    const type = document.querySelector('input[name="type"]:checked').value;
    const currency = document.querySelector('input[name="currency"]:checked').value; // Nueva línea
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const desc = document.getElementById('description').value;
    const account = document.getElementById('account').value;

    const newTrans = {
        id: Date.now(),
        context: currentContext, 
        type,
        currency, // Guardamos la moneda (CRC o USD)
        amount,
        category,
        desc,
        account,
        date: new Date().toISOString()
    };

    transactions.push(newTrans);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    
    document.getElementById('transactionForm').reset();
    showSection('dashboard');
    updateUI();
}

// --- CONVERSOR DE MONEDA ---
function convertAmount(amount, originalCurrency, targetCurrency) {
    if (originalCurrency === targetCurrency) return amount;
    
    if (originalCurrency === 'USD' && targetCurrency === 'CRC') {
        return amount * exchangeRate; // De Dólares a Colones
    }
    if (originalCurrency === 'CRC' && targetCurrency === 'USD') {
        return amount / exchangeRate; // De Colones a Dólares
    }
    return amount;
}

function formatMoney(amount, currency) {
    const symbol = currency === 'CRC' ? '₡' : '$';
    return `${symbol}${amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

// --- ACTUALIZAR INTERFAZ (UI) ---
function updateUI() {
    const filteredTrans = transactions.filter(t => t.context === currentContext);

    // Actualizar botón de vista
    document.getElementById('currencyLabel').innerText = viewCurrency === 'CRC' ? '₡ Colones' : '$ Dólares';

    // 1. Cálculos Unificados
    let income = 0;
    let expense = 0;

    filteredTrans.forEach(t => {
        // Convertimos cada transacción a la "Moneda de Vista" actual
        const val = convertAmount(t.amount, t.currency, viewCurrency);
        if (t.type === 'income') income += val;
        else expense += val;
    });

    const balance = income - expense;
    const savingsRate = income > 0 ? ((income - expense) / income * 100).toFixed(1) : 0;

    // 2. Pintar en DOM
    document.getElementById('totalIncome').innerText = formatMoney(income, viewCurrency);
    document.getElementById('totalExpense').innerText = formatMoney(expense, viewCurrency);
    document.getElementById('totalBalance').innerText = formatMoney(balance, viewCurrency);
    document.getElementById('savingsRate').innerText = `${savingsRate}%`;
    document.getElementById('totalBalance').style.color = balance >= 0 ? 'var(--primary)' : 'var(--danger)';

    renderList(filteredTrans);
    renderCharts(filteredTrans, income, expense);
}

// --- CAMBIAR MONEDA BASE (TOGGLE) ---
function toggleBaseCurrency() {
    viewCurrency = viewCurrency === 'CRC' ? 'USD' : 'CRC';
    updateUI();
}

// --- GUARDAR TIPO DE CAMBIO ---
function saveExchangeRate() {
    const rate = parseFloat(document.getElementById('exchangeRateInput').value);
    if(rate > 0) {
        exchangeRate = rate;
        localStorage.setItem('exchangeRate', rate);
        alert(`Tipo de cambio actualizado: 1 USD = ₡${rate}`);
        updateUI();
    } else {
        alert("Ingresa un tipo de cambio válido");
    }
}

// --- RENDERIZAR LISTA ---
function renderList(data) {
    const list = document.getElementById('transactionList');
    list.innerHTML = '';
    
    data.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(t => {
        const item = document.createElement('li');
        item.classList.add('trans-item', t.type);
        
        // Aquí mostramos la moneda ORIGINAL de la transacción
        const symbol = t.currency === 'CRC' ? '₡' : '$'; 
        
        item.innerHTML = `
            <div>
                <strong>${t.category.toUpperCase()}</strong>
                <div style="font-size: 0.8rem; color: var(--text-muted)">
                    ${t.desc} <span style="background:#eee; padding:2px 5px; border-radius:4px; font-size:0.7rem;">${t.currency}</span>
                </div>
            </div>
            <div>
                <span style="font-weight:bold; color: ${t.type === 'income' ? 'var(--success)' : 'var(--danger)'}">
                    ${t.type === 'income' ? '+' : '-'}${symbol}${t.amount.toLocaleString()}
                </span>
            </div>
        `;
        list.appendChild(item);
    });
}

// --- GRÁFICOS ---
function renderCharts(data, totalIncome, totalExpense) {
    const ctxMain = document.getElementById('mainChart').getContext('2d');
    const ctxCat = document.getElementById('categoryChart').getContext('2d');

    // Categorías (Convertidas a Moneda Vista)
    const expenses = data.filter(t => t.type === 'expense');
    const categories = {};
    expenses.forEach(t => {
        const convertedAmount = convertAmount(t.amount, t.currency, viewCurrency);
        categories[t.category] = (categories[t.category] || 0) + convertedAmount;
    });

    if (myChart) myChart.destroy();
    if (categoryChart) categoryChart.destroy();

    myChart = new Chart(ctxMain, {
        type: 'bar',
        data: {
            labels: ['Ingresos', 'Gastos'],
            datasets: [{
                label: `Flujo (${viewCurrency})`,
                data: [totalIncome, totalExpense],
                backgroundColor: ['#10b981', '#ef4444'],
                borderRadius: 10
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
    });

    categoryChart = new Chart(ctxCat, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: ['#2563eb', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b', '#10b981'],
                borderWidth: 0
            }]
        },
        options: { responsive: true }
    });
}

// --- METAS (Sin cambios mayores, asumen moneda local del usuario) ---
function addGoal(e) {
    e.preventDefault();
    const name = document.getElementById('goalName').value;
    const target = parseFloat(document.getElementById('goalTarget').value);
    const current = parseFloat(document.getElementById('goalCurrent').value);
    const newGoal = { id: Date.now(), name, target, current };
    goals.push(newGoal);
    localStorage.setItem('goals', JSON.stringify(goals));
    document.getElementById('goalForm').reset();
    renderGoals();
}

function renderGoals() {
    const list = document.getElementById('goalsList');
    list.innerHTML = '';
    goals.forEach(goal => {
        const percent = Math.min((goal.current / goal.target) * 100, 100).toFixed(1);
        const div = document.createElement('div');
        div.className = 'goal-card';
        div.innerHTML = `
            <div class="goal-header">
                <strong>${goal.name}</strong>
                <button class="btn-delete-goal" onclick="deleteGoal(${goal.id})"><span class="material-icons-round">delete</span></button>
            </div>
            <div class="goal-amount">${formatMoney(goal.current, 'CRC')} / ${formatMoney(goal.target, 'CRC')} (${percent}%)</div>
            <div class="progress-bar"><div class="progress-fill" style="width: ${percent}%"></div></div>
        `;
        list.appendChild(div);
    });
}
function deleteGoal(id) {
    if(confirm('¿Eliminar esta meta?')) {
        goals = goals.filter(g => g.id !== id);
        localStorage.setItem('goals', JSON.stringify(goals));
        renderGoals();
    }
}

// --- UTILIDADES ---
function toggleTheme() { document.body.classList.toggle('dark-mode'); }

function exportToCSV() {
    let csvContent = "data:text/csv;charset=utf-8,Fecha,Tipo,Categoria,Monto,Moneda,Contexto\n";
    transactions.forEach(t => {
        csvContent += `${new Date(t.date).toLocaleDateString()},${t.type},${t.category},${t.amount},${t.currency},${t.context}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "finanzas_multidivisa.csv");
    document.body.appendChild(link);
    link.click();
}

function exportToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Reporte Financiero", 14, 22);
    doc.setFontSize(11);
    doc.text(`Generado: ${new Date().toLocaleDateString()}`, 14, 30);
    
    const data = transactions.filter(t => t.context === currentContext);
    const tableRows = data.map(t => [
        new Date(t.date).toLocaleDateString(),
        t.category,
        t.desc,
        // Mostramos la moneda original en el reporte
        `${t.currency === 'CRC' ? '₡' : '$'}${t.amount}`,
        t.type === 'income' ? 'Ingreso' : 'Gasto'
    ]);

    doc.autoTable({
        head: [['Fecha', 'Categoría', 'Descripción', 'Monto', 'Tipo']],
        body: tableRows,
        startY: 44,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235] }
    });
    doc.save(`reporte_${currentContext}.pdf`);
}

function clearAllData() {
    if (confirm("⚠️ ¿BORRAR TODO? Se eliminarán datos y configuración.")) {
        localStorage.clear();
        location.reload();
    }
}