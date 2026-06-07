// ================================================================
// FITTRACK - SISTEMA DE GERENCIAMENTO PARA PERSONAL TRAINERS
// ================================================================

// ===== 1. CONFIGURAÇÕES GLOBAIS =====
const CONFIG = {
    credentials: {
        email: 'trainer@fittrack.com',
        password: 'fit123'
    },
    storageKeys: {
        auth: 'fittrack_auth',
        alunos: 'fittrack_alunos',
        treinos: 'fittrack_treinos',
        transacoes: 'fittrack_transacoes',
        theme: 'fittrack_theme'
    }
};

// Chave da API Ninjas para exercícios
const API_KEY_NINJAS = '6EwoQm045NXgKViQmdJQ0DQMw7CnX7ff3ZnBHh4y';

// Banco de dados de exercícios da API
let exerciciosDatabase = [];


// ===== 2. HELPERS DE STORAGE (LOCALSTORAGE) =====
const Storage = {
    // Buscar dados do localStorage
    get: (key) => {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Erro ao ler do localStorage:', e);
            return null;
        }
    },
    
    // Salvar dados no localStorage
    set: (key, value) => {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Erro ao salvar no localStorage:', e);
            return false;
        }
    },
    
    // Remover dados do localStorage
    remove: (key) => {
        localStorage.removeItem(key);
    }
};


// ===== 3. AUTENTICAÇÃO =====

// Login do usuário
function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    if (email === CONFIG.credentials.email && password === CONFIG.credentials.password) {
        Storage.set(CONFIG.storageKeys.auth, { 
            isAuthenticated: true, 
            email: email,
            loginTime: new Date().toISOString()
        });
        window.location.href = 'dashboard.html';
    } else {
        alert('Email ou senha incorretos!');
    }
}

// Verificar se usuário está autenticado
function checkAuth() {
    const auth = Storage.get(CONFIG.storageKeys.auth);
    if (!auth || !auth.isAuthenticated) {
        window.location.href = 'index.html';
    }
}

// Logout do sistema
function logout() {
    Storage.remove(CONFIG.storageKeys.auth);
    window.location.href = 'index.html';
}

// Toggle de visibilidade da senha
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.getElementById('toggleIcon');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>`;
    } else {
        passwordInput.type = 'password';
        toggleIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>`;
    }
}


// ===== 4. INTERFACE - SIDEBAR E TEMA =====

// Toggle da sidebar (menu lateral)
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('active');
    sidebar.classList.toggle('collapsed');
}

// Inicializar tema salvo
function initTheme() {
    const savedTheme = Storage.get(CONFIG.storageKeys.theme);
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
    }
}

// Alternar entre tema claro e escuro
function toggleTheme() {
    document.body.classList.toggle('light-mode');
    const theme = document.body.classList.contains('light-mode') ? 'light' : 'dark';
    Storage.set(CONFIG.storageKeys.theme, theme);
}

// Atualizar data atual no header
function updateCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        const dateStr = new Date().toLocaleDateString('pt-BR', options);
        dateElement.textContent = dateStr;
    }
}


// ===== 5. MODAIS (JANELAS POPUP) =====

// Abrir modal
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Se for modal de treino, popular lista de alunos ativos
        if (modalId === 'treinoModal') {
            populateAlunosSelect();
        }
    }
}

// Fechar modal
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        
        // Limpar formulário
        const form = modal.querySelector('form');
        if (form) form.reset();
    }
}

// Fechar modal ao clicar fora
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}


// ===== 6. DASHBOARD =====

// Atualizar estatísticas do dashboard
function updateDashboardStats() {
    const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
    const treinos = Storage.get(CONFIG.storageKeys.treinos) || [];
    const transacoes = Storage.get(CONFIG.storageKeys.transacoes) || [];
    
    const totalAlunos = alunos.length;
    const totalTreinos = treinos.length;
    
    // Calcular receita do mês atual
    const hoje = new Date();
    const mesAtual = hoje.getMonth();
    const anoAtual = hoje.getFullYear();
    
    const receitaMes = transacoes
        .filter(t => {
            const dataTransacao = new Date(t.data);
            return t.tipo === 'receita' && 
                   dataTransacao.getMonth() === mesAtual && 
                   dataTransacao.getFullYear() === anoAtual;
        })
        .reduce((sum, t) => sum + t.valor, 0);
    
    // Calcular valor a receber (30% do total como exemplo)
    const aReceber = transacoes
        .filter(t => t.tipo === 'receita')
        .reduce((sum, t) => sum + t.valor, 0) * 0.3;
    
    // Atualizar elementos no DOM
    const statCards = document.querySelectorAll('.stat-card');
    if (statCards.length >= 4) {
        const totalAlunosEl = statCards[0].querySelector('.stat-value');
        if (totalAlunosEl) totalAlunosEl.textContent = totalAlunos;
        
        const totalTreinosEl = statCards[1].querySelector('.stat-value');
        if (totalTreinosEl) totalTreinosEl.textContent = totalTreinos;
        
        const receitaMesEl = statCards[2].querySelector('.stat-value');
        if (receitaMesEl) receitaMesEl.textContent = `R$ ${receitaMes.toLocaleString('pt-BR')}`;
        
        const aReceberEl = statCards[3].querySelector('.stat-value');
        if (aReceberEl) aReceberEl.textContent = `R$ ${aReceber.toLocaleString('pt-BR')}`;
    }
}

// Inicializar gráficos do dashboard (Chart.js)
function initDashboardCharts() {
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js não está carregado');
        return;
    }
    
    // Gráfico de Receitas vs Despesas
    const ctx1 = document.getElementById('financeChart');
    if (ctx1) {
        new Chart(ctx1, {
            type: 'line',
            data: {
                labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
                datasets: [{
                    label: 'Receitas',
                    data: [12000, 15000, 18000, 16000, 20000, 24500],
                    borderColor: '#22C55E',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Despesas',
                    data: [5000, 6000, 5500, 7000, 6500, 8200],
                    borderColor: '#EF4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#94A3B8' } } },
                scales: {
                    y: { ticks: { color: '#94A3B8' }, grid: { color: '#334155' } },
                    x: { ticks: { color: '#94A3B8' }, grid: { color: '#334155' } }
                }
            }
        });
    }
    
    // Gráfico de Alunos Ativos
    const ctx2 = document.getElementById('studentsChart');
    if (ctx2) {
        new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'],
                datasets: [{
                    label: 'Alunos Ativos',
                    data: [98, 105, 112, 108, 118, 124],
                    backgroundColor: '#FF6B35'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#94A3B8' } } },
                scales: {
                    y: { beginAtZero: true, ticks: { color: '#94A3B8' }, grid: { color: '#334155' } },
                    x: { ticks: { color: '#94A3B8' }, grid: { color: '#334155' } }
                }
            }
        });
    }
}


// ===== 7. ALUNOS - CRUD =====

// Carregar e exibir lista de alunos
function loadAlunos() {
    const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
    const tbody = document.getElementById('alunosTableBody');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    alunos.forEach(aluno => {
        const row = `
            <tr>
                <td>
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div style="width: 40px; height: 40px; background: rgba(255, 107, 53, 0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--primary); font-weight: 700;">
                            ${aluno.nome.charAt(0)}
                        </div>
                        <span style="font-weight: 600;">${aluno.nome}</span>
                    </div>
                </td>
                <td>
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        <div style="font-size: 13px; color: var(--text-secondary);">📧 ${aluno.email}</div>
                        <div style="font-size: 13px; color: var(--text-secondary);">📱 ${aluno.telefone}</div>
                    </div>
                </td>
                <td>
                    <span class="badge ${aluno.plano === 'Premium' ? 'primary' : aluno.plano === 'Intermediário' ? 'secondary' : 'warning'}">
                        ${aluno.plano}
                    </span>
                </td>
                <td>
                    <span class="badge ${aluno.status === 'ativo' ? 'success' : 'danger'}">
                        ${aluno.status}
                    </span>
                </td>
                <td>${new Date(aluno.inicio).toLocaleDateString('pt-BR')}</td>
                <td>
                    <div style="display: flex; gap: 8px; justify-content: flex-end;">
                        <button class="btn-icon" onclick="editAluno(${aluno.id})" title="Editar">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-icon danger" onclick="deleteAluno(${aluno.id})" title="Excluir">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
    
    // Atualizar estatísticas
    updateAlunosStats();
}

// Filtrar alunos por nome ou email
function filterAlunos() {
    const searchTerm = document.getElementById('searchAlunos').value.toLowerCase();
    const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
    const tbody = document.getElementById('alunosTableBody');
    
    const filtered = alunos.filter(aluno => 
        aluno.nome.toLowerCase().includes(searchTerm) || 
        aluno.email.toLowerCase().includes(searchTerm)
    );
    
    tbody.innerHTML = '';
    filtered.forEach(aluno => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div style="width: 40px; height: 40px; background: rgba(255, 107, 53, 0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #FF6B35; font-weight: 700;">
                        ${aluno.nome.charAt(0)}
                    </div>
                    <span style="font-weight: 600; color: #E2E8F0;">${aluno.nome}</span>
                </div>
            </td>
            <td>
                <div style="display: flex; flex-direction: column; gap: 4px;">
                    <div style="font-size: 13px; color: #94A3B8;">📧 ${aluno.email}</div>
                    <div style="font-size: 13px; color: #94A3B8;">📱 ${aluno.telefone}</div>
                </div>
            </td>
            <td>
                <span class="badge ${aluno.plano === 'Premium' ? 'primary' : aluno.plano === 'Intermediário' ? 'secondary' : 'warning'}">
                    ${aluno.plano}
                </span>
            </td>
            <td><span class="badge ${aluno.status === 'ativo' ? 'success' : 'danger'}">${aluno.status}</span></td>
            <td style="color: #94A3B8;">${new Date(aluno.inicio).toLocaleDateString('pt-BR')}</td>
            <td>
                <div style="display: flex; gap: 8px; justify-content: flex-end;">
                    <button class="btn-edit-${aluno.id}" title="Editar" style="background: #1E40AF; border: none; width: 32px; height: 32px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF">
                            <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                        </svg>
                    </button>
                    <button class="btn-delete-${aluno.id}" title="Excluir" style="background: #B91C1C; border: none; width: 32px; height: 32px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF">
                            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                        </svg>
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
        
        // Adicionar event listeners
        const btnEdit = tr.querySelector(`.btn-edit-${aluno.id}`);
        const btnDelete = tr.querySelector(`.btn-delete-${aluno.id}`);
        
        if (btnEdit) {
            btnEdit.addEventListener('click', () => editAluno(aluno.id));
            btnEdit.addEventListener('mouseenter', (e) => e.target.style.background = '#2563EB');
            btnEdit.addEventListener('mouseleave', (e) => e.target.style.background = '#1E40AF');
        }
        
        if (btnDelete) {
            btnDelete.addEventListener('click', () => deleteAluno(aluno.id));
            btnDelete.addEventListener('mouseenter', (e) => e.target.style.background = '#DC2626');
            btnDelete.addEventListener('mouseleave', (e) => e.target.style.background = '#B91C1C');
        }
    });
}

// Salvar novo aluno
function saveAluno(event) {
    event.preventDefault();
    
    const form = event.target;
    const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
    
    const novoAluno = {
        id: alunos.length > 0 ? Math.max(...alunos.map(a => a.id)) + 1 : 1,
        nome: form.nome.value,
        email: form.email.value,
        telefone: form.telefone.value,
        plano: form.plano.value,
        status: form.status.value,
        inicio: form.inicio.value
    };
    
    alunos.push(novoAluno);
    Storage.set(CONFIG.storageKeys.alunos, alunos);
    
    closeModal('alunoModal');
    loadAlunos();
    
    alert('✅ Aluno cadastrado com sucesso!');
}

// Editar aluno (em desenvolvimento)
function editAluno(id) {
    alert(`Editar aluno ID: ${id}\n\nFuncionalidade em desenvolvimento...`);
}

// Excluir aluno
function deleteAluno(id) {
    if (confirm('Tem certeza que deseja excluir este aluno?')) {
        const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
        const filtered = alunos.filter(a => a.id !== id);
        Storage.set(CONFIG.storageKeys.alunos, filtered);
        loadAlunos();
        alert('✅ Aluno excluído com sucesso!');
    }
}

// Atualizar estatísticas de alunos
function updateAlunosStats() {
    const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
    
    const totalAlunos = alunos.length;
    const ativos = alunos.filter(a => a.status === 'ativo').length;
    const inativos = alunos.filter(a => a.status === 'inativo').length;
    const premium = alunos.filter(a => a.plano === 'Premium').length;
    
    const statsCards = document.querySelectorAll('.stat-card-mini .stat-value');
    if (statsCards.length >= 4) {
        statsCards[0].textContent = totalAlunos;
        statsCards[1].textContent = ativos;
        statsCards[2].textContent = inativos;
        statsCards[3].textContent = premium;
    }
}


// ===== 8. TREINOS - CRUD =====

// Carregar e exibir lista de treinos
function loadTreinos() {
    const treinos = Storage.get(CONFIG.storageKeys.treinos) || [];
    const container = document.getElementById('treinosGrid');
    
    if (!container) {
        console.log('Container treinosGrid não encontrado');
        return;
    }
    
    console.log('Carregando', treinos.length, 'treinos');
    
    container.innerHTML = '';
    
    if (treinos.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 64px; height: 64px; margin: 0 auto 16px; opacity: 0.3;">
                    <path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"/>
                </svg>
                <h3 style="font-size: 20px; margin-bottom: 8px;">Nenhum treino cadastrado</h3>
                <p style="color: var(--text-secondary);">Clique em "Novo Treino" para começar</p>
            </div>
        `;
        return;
    }
    
    treinos.forEach(treino => {
        const tipoClass = treino.tipo === 'Hipertrofia' ? 'primary' : 
                         treino.tipo === 'Funcional' ? 'secondary' : 'success';
        
        const card = `
            <div class="treino-card">
                <div class="treino-header">
                    <div class="treino-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"/>
                        </svg>
                    </div>
                    <span class="badge ${tipoClass}">${treino.tipo}</span>
                </div>
                <h3 class="treino-title">${treino.nome}</h3>
                <p class="treino-student">Aluno: ${treino.aluno}</p>
                <div class="treino-details">
                    <div class="treino-detail-item">
                        <span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px; display: inline-block; vertical-align: middle; margin-right: 4px;">
                                <circle cx="12" cy="12" r="10"></circle>
                                <polyline points="12 6 12 12 16 14"></polyline>
                            </svg>
                            Duração:
                        </span>
                        <span>${treino.duracao}</span>
                    </div>
                    <div class="treino-detail-item">
                        <span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px; display: inline-block; vertical-align: middle; margin-right: 4px;">
                                <circle cx="12" cy="12" r="10"></circle>
                                <circle cx="12" cy="12" r="6"></circle>
                                <circle cx="12" cy="12" r="2"></circle>
                            </svg>
                            Objetivo:
                        </span>
                        <span>${treino.objetivo}</span>
                    </div>
                    <div class="treino-detail-item">
                        <span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px; display: inline-block; vertical-align: middle; margin-right: 4px;">
                                <path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"/>
                            </svg>
                            Exercícios:
                        </span>
                        <span>${treino.exercicios}</span>
                    </div>
                </div>
                <div class="treino-actions">
                    <button class="btn-secondary">Ver Detalhes</button>
                    <button class="btn-primary">Editar</button>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}

// Popular select com alunos ativos
function populateAlunosSelect() {
    const selectAluno = document.getElementById('aluno');
    if (!selectAluno) return;
    
    const alunos = Storage.get(CONFIG.storageKeys.alunos) || [];
    const alunosAtivos = alunos.filter(a => a.status === 'ativo');
    
    selectAluno.innerHTML = '<option value="" style="background: #1E293B; color: #E2E8F0;">Selecione um aluno ativo...</option>';
    
    alunosAtivos.forEach(aluno => {
        const option = document.createElement('option');
        option.value = aluno.nome;
        option.textContent = aluno.nome;
        option.style.background = '#1E293B';
        option.style.color = '#E2E8F0';
        selectAluno.appendChild(option);
    });
    
    if (alunosAtivos.length === 0) {
        selectAluno.innerHTML = '<option value="" style="background: #1E293B; color: #E2E8F0;">Nenhum aluno ativo cadastrado</option>';
        selectAluno.disabled = true;
    } else {
        selectAluno.disabled = false;
    }
}

// Salvar novo treino
function saveTreino(event) {
    event.preventDefault();
    
    const form = event.target;
    const treinos = Storage.get(CONFIG.storageKeys.treinos) || [];
    
    const novoTreino = {
        id: treinos.length > 0 ? Math.max(...treinos.map(t => t.id)) + 1 : 1,
        aluno: form.aluno.value,
        nome: form.nome.value,
        tipo: form.tipo.value,
        duracao: form.duracao.value,
        objetivo: form.objetivo.value,
        exercicios: parseInt(form.exercicios.value)
    };
    
    treinos.push(novoTreino);
    Storage.set(CONFIG.storageKeys.treinos, treinos);
    
    closeModal('treinoModal');
    loadTreinos();
    
    alert('✅ Treino cadastrado com sucesso!');
}


// ===== 9. FINANCEIRO - TRANSAÇÕES =====

// Carregar e exibir transações
function loadTransacoes() {
    const transacoes = Storage.get(CONFIG.storageKeys.transacoes) || [];
    const tbody = document.getElementById('transacoesTableBody');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    transacoes.forEach(transacao => {
        const row = `
            <tr>
                <td style="font-weight: 600;">${transacao.descricao}</td>
                <td><span style="color: var(--text-secondary); font-size: 13px;">${transacao.categoria}</span></td>
                <td>${new Date(transacao.data).toLocaleDateString('pt-BR')}</td>
                <td>
                    <span class="badge ${transacao.tipo === 'receita' ? 'success' : 'danger'}">
                        ${transacao.tipo === 'receita' ? 'Receita' : 'Despesa'}
                    </span>
                </td>
                <td style="text-align: right;">
                    <span style="font-weight: 700; color: ${transacao.tipo === 'receita' ? 'var(--success)' : 'var(--danger)'};">
                        ${transacao.tipo === 'receita' ? '+' : '-'} R$ ${transacao.valor.toLocaleString('pt-BR')}
                    </span>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

// Salvar nova transação
function saveTransacao(event) {
    event.preventDefault();
    
    const form = event.target;
    const transacoes = Storage.get(CONFIG.storageKeys.transacoes) || [];
    
    const novaTransacao = {
        id: transacoes.length > 0 ? Math.max(...transacoes.map(t => t.id)) + 1 : 1,
        tipo: form.tipo.value,
        descricao: form.descricao.value,
        valor: parseFloat(form.valor.value),
        data: form.data.value,
        categoria: form.categoria.value
    };
    
    transacoes.push(novaTransacao);
    Storage.set(CONFIG.storageKeys.transacoes, transacoes);
    
    closeModal('transacaoModal');
    loadTransacoes();
    updateFinanceiroStats();
    
    alert('✅ Transação cadastrada com sucesso!');
}

// Atualizar estatísticas financeiras
function updateFinanceiroStats() {
    const transacoes = Storage.get(CONFIG.storageKeys.transacoes) || [];
    
    const hoje = new Date();
    const mesAtual = hoje.getMonth();
    const anoAtual = hoje.getFullYear();
    
    const receitasMes = transacoes.filter(t => {
        const dataTransacao = new Date(t.data);
        return t.tipo === 'receita' && 
               dataTransacao.getMonth() === mesAtual && 
               dataTransacao.getFullYear() === anoAtual;
    }).reduce((sum, t) => sum + t.valor, 0);
    
    const despesasMes = transacoes.filter(t => {
        const dataTransacao = new Date(t.data);
        return t.tipo === 'despesa' && 
               dataTransacao.getMonth() === mesAtual && 
               dataTransacao.getFullYear() === anoAtual;
    }).reduce((sum, t) => sum + t.valor, 0);
    
    const saldo = receitasMes - despesasMes;
    
    const statsCards = document.querySelectorAll('.finance-stat-card');
    if (statsCards.length >= 3) {
        const receitaEl = statsCards[0].querySelector('.stat-value');
        if (receitaEl) receitaEl.textContent = `R$ ${receitasMes.toLocaleString('pt-BR')}`;
        
        const despesaEl = statsCards[1].querySelector('.stat-value');
        if (despesaEl) despesaEl.textContent = `R$ ${despesasMes.toLocaleString('pt-BR')}`;
        
        const saldoEl = statsCards[2].querySelector('.stat-value');
        if (saldoEl) saldoEl.textContent = `R$ ${saldo.toLocaleString('pt-BR')}`;
    }
}

// Excluir transação
function deleteTransacao(id) {
    if (confirm('Tem certeza que deseja excluir esta transação?')) {
        const transacoes = Storage.get(CONFIG.storageKeys.transacoes) || [];
        const filtered = transacoes.filter(t => t.id !== id);
        Storage.set(CONFIG.storageKeys.transacoes, filtered);
        loadTransacoes();
        updateFinanceiroStats();
        alert('✅ Transação excluída com sucesso!');
    }
}


// ===== 10. RELATÓRIOS =====

// Carregar dados dos relatórios
function loadRelatorios() {
    // Estatísticas de treinos
    const treinoStats = [
        { tipo: 'Hipertrofia', quantidade: 52, total: 138 },
        { tipo: 'Funcional', quantidade: 28, total: 138 },
        { tipo: 'Força', quantidade: 18, total: 138 },
        { tipo: 'Emagrecimento', quantidade: 24, total: 138 },
        { tipo: 'Resistência', quantidade: 16, total: 138 }
    ];
    
    const container = document.getElementById('treinoStats');
    if (container) {
        container.innerHTML = '';
        treinoStats.forEach(stat => {
            const percentage = (stat.quantidade / stat.total * 100).toFixed(0);
            const item = `
                <div class="progress-item">
                    <div class="progress-header">
                        <span class="progress-name">${stat.tipo}</span>
                        <span class="progress-value">${stat.quantidade} treinos (${percentage}%)</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar" style="width: ${percentage}%;"></div>
                    </div>
                </div>
            `;
            container.innerHTML += item;
        });
    }
    
    // Crescimento mensal
    const crescimentoData = [
        { mes: 'Janeiro', alunos: 98, treinos: 420, receita: 12000 },
        { mes: 'Fevereiro', alunos: 105, treinos: 450, receita: 15000 },
        { mes: 'Março', alunos: 112, treinos: 480, receita: 18000 },
        { mes: 'Abril', alunos: 108, treinos: 465, receita: 16000 },
        { mes: 'Maio', alunos: 118, treinos: 510, receita: 20000 },
        { mes: 'Junho', alunos: 124, treinos: 540, receita: 24500 }
    ];
    
    const tbody = document.getElementById('crescimentoTableBody');
    if (tbody) {
        tbody.innerHTML = '';
        crescimentoData.forEach(data => {
            const row = `
                <tr>
                    <td style="font-weight: 600;">${data.mes}</td>
                    <td>${data.alunos}</td>
                    <td>${data.treinos}</td>
                    <td style="font-weight: 700; color: var(--success);">R$ ${data.receita.toLocaleString('pt-BR')}</td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }
}


// ===== 11. EXERCÍCIOS - API NINJAS =====

// Carregar exercícios da API
async function loadExercicios() {
    console.log('🔄 Carregando exercícios da API Ninjas...');
    
    const container = document.getElementById('exerciciosGrid');
    if (!container) {
        console.error('❌ Container exerciciosGrid não encontrado!');
        return;
    }

    // Exibir loading
    container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
            <div style="width: 50px; height: 50px; border: 4px solid rgba(255, 107, 53, 0.2); border-top-color: #FF6B35; border-radius: 50%; margin: 0 auto 20px; animation: spin 1s linear infinite;"></div>
            <h3>Buscando exercícios...</h3>
            <p style="color: var(--text-secondary);">Conectando com API</p>
        </div>
    `;

    try {
        // Músculos disponíveis na API (validados)
        const muscles = ['biceps', 'triceps', 'chest', 'quadriceps', 'glutes', 'lats', 'abdominals'];
        
        // Buscar em paralelo (muito mais rápido!)
        const promises = muscles.map(muscle =>
            fetch(`https://api.api-ninjas.com/v1/exercises?muscle=${muscle}`, {
                method: 'GET',
                headers: { 'X-Api-Key': API_KEY_NINJAS }
            })
            .then(res => res.ok ? res.json() : [])
            .catch(() => [])
        );

        const results = await Promise.all(promises);
        const allExercises = results.flat();

        console.log(`📦 ${allExercises.length} exercícios carregados!`);

        if (allExercises.length === 0) {
            throw new Error('Nenhum exercício retornado da API');
        }

        // Dicionário de tradução de nomes de exercícios
        const nomesExercicios = {
            'barbell bench press': 'Supino Reto com Barra',
            'dumbbell bench press': 'Supino com Halteres',
            'incline bench press': 'Supino Inclinado',
            'decline bench press': 'Supino Declinado',
            'push-up': 'Flexão de Braço',
            'chest fly': 'Crucifixo',
            'dumbbell flyes': 'Crucifixo com Halteres',
            'cable crossover': 'Crucifixo Cross Over',
            'close-grip bench press': 'Supino Pegada Fechada',
            'low-cable cross-over': 'Crucifixo Polia Baixa',
            'barbell curl': 'Rosca Direta com Barra',
            'dumbbell curl': 'Rosca com Halteres',
            'hammer curl': 'Rosca Martelo',
            'concentration curl': 'Rosca Concentrada',
            'preacher curl': 'Rosca Scott',
            'cable curl': 'Rosca na Polia',
            'ez-bar curl': 'Rosca com Barra W',
            'triceps pushdown': 'Tríceps na Polia',
            'overhead triceps extension': 'Tríceps Francês',
            'lying triceps extension': 'Tríceps Testa',
            'close-grip push-up': 'Flexão Pegada Fechada',
            'dip': 'Mergulho',
            'tricep dumbbell kickback': 'Tríceps Coice',
            'pull-up': 'Barra Fixa',
            'chin-up': 'Barra Fixa Supinada',
            'bent over row': 'Remada Curvada',
            'barbell row': 'Remada com Barra',
            'dumbbell row': 'Remada com Halteres',
            'lat pulldown': 'Puxada na Frente',
            'seated cable row': 'Remada Sentado',
            'deadlift': 'Levantamento Terra',
            't-bar row': 'Remada T-Bar',
            'squat': 'Agachamento',
            'leg press': 'Leg Press',
            'leg extension': 'Cadeira Extensora',
            'leg curl': 'Mesa Flexora',
            'lunge': 'Afundo',
            'calf raise': 'Panturrilha em Pé',
            'romanian deadlift': 'Levantamento Terra Romeno',
            'front squat': 'Agachamento Frontal',
            'hack squat': 'Agachamento Hack',
            'shoulder press': 'Desenvolvimento',
            'military press': 'Desenvolvimento Militar',
            'lateral raise': 'Elevação Lateral',
            'front raise': 'Elevação Frontal',
            'rear delt fly': 'Crucifixo Inverso',
            'upright row': 'Remada Alta',
            'arnold press': 'Desenvolvimento Arnold',
            'crunch': 'Abdominal',
            'plank': 'Prancha',
            'sit-up': 'Abdominal Completo',
            'leg raise': 'Elevação de Pernas',
            'russian twist': 'Abdominal Russo',
            'bicycle crunch': 'Abdominal Bicicleta'
        };

        // Palavras-chave para tradução automática
        const palavrasChave = {
            'bench': 'supino', 'press': 'desenvolvimento', 'curl': 'rosca',
            'extension': 'extensão', 'fly': 'crucifixo', 'raise': 'elevação',
            'row': 'remada', 'pull': 'puxada', 'push': 'empurrar',
            'squat': 'agachamento', 'lunge': 'afundo', 'deadlift': 'levantamento terra',
            'dumbbell': 'halter', 'barbell': 'barra', 'cable': 'polia',
            'incline': 'inclinado', 'decline': 'declinado', 'flat': 'reto',
            'close-grip': 'pegada fechada', 'wide-grip': 'pegada aberta',
            'overhead': 'acima da cabeça', 'seated': 'sentado', 'standing': 'em pé',
            'lying': 'deitado', 'bent': 'curvado', 'lateral': 'lateral',
            'front': 'frontal', 'rear': 'posterior', 'reverse': 'inverso',
            'hammer': 'martelo', 'concentration': 'concentrada', 'preacher': 'scott',
            'plank': 'prancha', 'crunch': 'abdominal', 'leg': 'perna',
            'calf': 'panturrilha', 'triceps': 'tríceps', 'biceps': 'bíceps'
        };

        // Traduções de músculos
        const musculos = {
            'chest': 'Peito', 'biceps': 'Bíceps', 'triceps': 'Tríceps',
            'shoulders': 'Ombros', 'quadriceps': 'Quadríceps', 'hamstrings': 'Posteriores',
            'lats': 'Costas', 'middle_back': 'Costas', 'lower_back': 'Lombar',
            'abdominals': 'Abdômen', 'calves': 'Panturrilhas', 'glutes': 'Glúteos',
            'neck': 'Pescoço', 'traps': 'Trapézio', 'forearms': 'Antebraços'
        };

        // Traduções de equipamentos
        const equipamentos = {
            'barbell': 'Barra', 'dumbbell': 'Halteres', 'body_only': 'Peso Corporal',
            'machine': 'Máquina', 'cable': 'Cabo/Polia', 'kettlebell': 'Kettlebell',
            'e-z_curl_bar': 'Barra W', 'bands': 'Faixa Elástica',
            'medicine_ball': 'Bola Medicinal', 'exercise_ball': 'Bola',
            'foam_roll': 'Rolo', 'other': 'Outro', 'none': 'Nenhum'
        };

        // Traduções de dificuldade
        const dificuldades = {
            'beginner': 'Iniciante',
            'intermediate': 'Intermediário',
            'expert': 'Avançado'
        };

        // Traduções de tipos
        const tipos = {
            'strength': 'Força',
            'cardio': 'Cardio',
            'stretching': 'Alongamento',
            'powerlifting': 'Powerlifting',
            'strongman': 'Strongman',
            'olympic_weightlifting': 'Levantamento Olímpico',
            'plyometrics': 'Pliometria'
        };

        // Função para traduzir nome de exercício
        function traduzirNome(nome) {
            const nomeLower = nome.toLowerCase();
            
            // Buscar tradução direta
            if (nomesExercicios[nomeLower]) {
                return nomesExercicios[nomeLower];
            }
            
            // Tradução automática por palavras-chave
            let nomeTrauzido = nomeLower;
            for (const [en, pt] of Object.entries(palavrasChave)) {
                const regex = new RegExp(en, 'gi');
                nomeTrauzido = nomeTrauzido.replace(regex, pt);
            }
            
            // Capitalizar primeira letra de cada palavra
            return nomeTrauzido
                .split(' ')
                .map(p => p.charAt(0).toUpperCase() + p.slice(1))
                .join(' ');
        }

        // Mapear e traduzir exercícios
        exerciciosDatabase = allExercises.map((ex, i) => ({
            id: i + 1,
            nome: traduzirNome(ex.name.replace(/_/g, ' ')),
            musculo: musculos[ex.muscle] || ex.muscle,
            equipamento: equipamentos[ex.equipment] || ex.equipment || 'Variado',
            dificuldade: dificuldades[ex.difficulty] || 'Intermediário',
            tipo: tipos[ex.type] || 'Força'
        }));

        console.log(`✅ ${exerciciosDatabase.length} exercícios traduzidos e prontos!`);
        
        // Renderizar exercícios
        renderExercicios(exerciciosDatabase);
        updateExerciciosStats();

    } catch (error) {
        console.error('❌ Erro ao carregar exercícios:', error);
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
                <h3 style="color: var(--danger);">Erro ao carregar API</h3>
                <p style="color: var(--text-secondary);">${error.message}</p>
                <button onclick="loadExercicios()" class="btn-primary" style="margin-top: 16px;">Tentar Novamente</button>
            </div>
        `;
    }
}

// Atualizar estatísticas de exercícios
function updateExerciciosStats() {
    const totalIniciantes = exerciciosDatabase.filter(ex => ex.dificuldade === 'Iniciante').length;
    const totalAvancados = exerciciosDatabase.filter(ex => ex.dificuldade === 'Avançado').length;

    const totalEl = document.getElementById('totalExercicios');
    const iniciantesEl = document.getElementById('totalIniciantes');
    const avancadosEl = document.getElementById('totalAvancados');

    if (totalEl) totalEl.textContent = exerciciosDatabase.length;
    if (iniciantesEl) iniciantesEl.textContent = totalIniciantes;
    if (avancadosEl) avancadosEl.textContent = totalAvancados;
}

// Renderizar lista de exercícios
function renderExercicios(exercicios) {
    const container = document.getElementById('exerciciosGrid');
    if (!container) return;

    container.innerHTML = '';

    if (exercicios.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px;">
                <h3>Nenhum exercício encontrado</h3>
                <p style="color: var(--text-secondary);">Ajuste os filtros</p>
            </div>
        `;
        return;
    }

    exercicios.forEach(ex => {
        const diffClass = ex.dificuldade === 'Iniciante' ? 'success' :
                         ex.dificuldade === 'Intermediário' ? 'secondary' : 'danger';

        const card = `
            <div class="exercicio-card">
                <div class="exercicio-header">
                    <div class="treino-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z"/>
                        </svg>
                    </div>
                    <span class="badge ${diffClass}">${ex.dificuldade}</span>
                </div>
                <h3 class="exercicio-title">${ex.nome}</h3>
                <div class="exercicio-details">
                    <div class="exercicio-detail">
                        <span>💪 Músculo:</span>
                        <span><strong>${ex.musculo}</strong></span>
                    </div>
                    <div class="exercicio-detail">
                        <span>🏋️ Equipamento:</span>
                        <span><strong>${ex.equipamento}</strong></span>
                    </div>
                    <div class="exercicio-detail">
                        <span>⚡ Tipo:</span>
                        <span><strong>${ex.tipo}</strong></span>
                    </div>
                </div>
                <button class="btn-primary" style="width: 100%; margin-top: 16px;">Ver Detalhes</button>
            </div>
        `;
        container.innerHTML += card;
    });
}

// Filtrar exercícios por busca, músculo e dificuldade
function filterExercicios() {
    const search = document.getElementById('searchExercicios')?.value.toLowerCase() || '';
    const muscle = document.getElementById('filterMuscle')?.value || '';
    const difficulty = document.getElementById('filterDifficulty')?.value || '';

    let filtered = exerciciosDatabase;

    if (search) {
        filtered = filtered.filter(ex =>
            ex.nome.toLowerCase().includes(search) ||
            ex.musculo.toLowerCase().includes(search)
        );
    }

    if (muscle && muscle !== 'Todos' && muscle !== '') {
        filtered = filtered.filter(ex => ex.musculo === muscle);
    }

    if (difficulty && difficulty !== 'Todas' && difficulty !== '') {
        filtered = filtered.filter(ex => ex.dificuldade === difficulty);
    }

    renderExercicios(filtered);
}

// Adicionar CSS para animação de loading
const styleEl = document.createElement('style');
styleEl.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(styleEl);


// ===== 12. INICIALIZAÇÃO DE DADOS DEMO =====

// Criar dados iniciais para demonstração
function initializeDemoData() {
    // Criar alunos de exemplo se não existirem
    if (!Storage.get(CONFIG.storageKeys.alunos)) {
        const alunos = [
            { id: 1, nome: 'João Silva', email: 'joao@email.com', telefone: '(11) 98765-4321', plano: 'Premium', status: 'ativo', inicio: '2024-01-15' },
            { id: 2, nome: 'Maria Santos', email: 'maria@email.com', telefone: '(11) 98765-4322', plano: 'Básico', status: 'ativo', inicio: '2024-02-20' },
            { id: 3, nome: 'Pedro Costa', email: 'pedro@email.com', telefone: '(11) 98765-4323', plano: 'Premium', status: 'ativo', inicio: '2024-01-10' },
            { id: 4, nome: 'Ana Paula', email: 'ana@email.com', telefone: '(11) 98765-4324', plano: 'Intermediário', status: 'inativo', inicio: '2023-12-05' },
            { id: 5, nome: 'Carlos Mendes', email: 'carlos@email.com', telefone: '(11) 98765-4325', plano: 'Premium', status: 'ativo', inicio: '2024-03-01' },
            { id: 6, nome: 'Juliana Rocha', email: 'juliana@email.com', telefone: '(11) 98765-4326', plano: 'Intermediário', status: 'ativo', inicio: '2024-02-15' }
        ];
        Storage.set(CONFIG.storageKeys.alunos, alunos);
    }
    
    // Criar treinos de exemplo se não existirem
    if (!Storage.get(CONFIG.storageKeys.treinos)) {
        const treinos = [
            { id: 1, aluno: 'João Silva', nome: 'Treino A - Peito e Tríceps', tipo: 'Hipertrofia', duracao: '60 min', objetivo: 'Ganho de massa', exercicios: 8 },
            { id: 2, aluno: 'Maria Santos', nome: 'Treino B - Costas e Bíceps', tipo: 'Hipertrofia', duracao: '55 min', objetivo: 'Ganho de massa', exercicios: 7 },
            { id: 3, aluno: 'Pedro Costa', nome: 'Treino C - Pernas', tipo: 'Força', duracao: '70 min', objetivo: 'Ganho de força', exercicios: 6 },
            { id: 4, aluno: 'Ana Paula', nome: 'HIIT Funcional', tipo: 'Funcional', duracao: '45 min', objetivo: 'Emagrecimento', exercicios: 10 }
        ];
        Storage.set(CONFIG.storageKeys.treinos, treinos);
    }
    
    // Criar transações de exemplo se não existirem
    if (!Storage.get(CONFIG.storageKeys.transacoes)) {
        const transacoes = [
            { id: 1, tipo: 'receita', descricao: 'Mensalidade - João Silva', valor: 250, data: '2024-06-01', categoria: 'Mensalidade' },
            { id: 2, tipo: 'receita', descricao: 'Mensalidade - Maria Santos', valor: 200, data: '2024-06-02', categoria: 'Mensalidade' },
            { id: 3, tipo: 'despesa', descricao: 'Aluguel da Academia', valor: 1500, data: '2024-06-05', categoria: 'Aluguel' },
            { id: 4, tipo: 'receita', descricao: 'Personal Training - Pedro Costa', valor: 400, data: '2024-06-10', categoria: 'Personal' },
            { id: 5, tipo: 'despesa', descricao: 'Equipamentos', valor: 800, data: '2024-06-15', categoria: 'Equipamento' },
            { id: 6, tipo: 'receita', descricao: 'Mensalidade - Carlos Mendes', valor: 250, data: '2024-06-03', categoria: 'Mensalidade' }
        ];
        Storage.set(CONFIG.storageKeys.transacoes, transacoes);
    }
}


// ===== 13. INICIALIZAÇÃO DO SISTEMA =====

// Executar quando o DOM estiver completamente carregado
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar dados de demonstração
    initializeDemoData();
    
    // Inicializar tema salvo
    initTheme();
    
    // Configurar formulário de login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Verificar autenticação em páginas internas
    if (window.location.pathname.includes('dashboard.html') ||
        window.location.pathname.includes('alunos.html') ||
        window.location.pathname.includes('treinos.html') ||
        window.location.pathname.includes('financeiro.html') ||
        window.location.pathname.includes('relatorios.html') ||
        window.location.pathname.includes('exercicios.html')) {
        checkAuth();
    }
    
    // Inicializar Dashboard
    if (window.location.pathname.includes('dashboard.html')) {
        updateDashboardStats();
        initDashboardCharts();
    }
    
    // Inicializar Exercícios
    if (window.location.pathname.includes('exercicios.html')) {
        console.log('🏋️ Página de exercícios detectada!');
        loadExercicios();
        
        // Configurar filtros de exercícios
        const searchInput = document.getElementById('searchExercicios');
        const muscleSelect = document.getElementById('filterMuscle');
        const difficultySelect = document.getElementById('filterDifficulty');
        
        if (searchInput) searchInput.addEventListener('input', filterExercicios);
        if (muscleSelect) muscleSelect.addEventListener('change', filterExercicios);
        if (difficultySelect) difficultySelect.addEventListener('change', filterExercicios);
    }
});

// ================================================================
// FIM DO ARQUIVO
// ================================================================