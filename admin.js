// Admin Dashboard JavaScript
const BASE_URL = 'http://localhost:5000';
const API_BASE_URL = `${BASE_URL}/api`;

// Global variables
let currentEditId = null;
let currentEditType = null;
let currentUser = null;
let allData = {
    projects: [],
    skills: [],
    categories: [],
    technologies: [],
    settings: [],
    contactMessages: []
};

// Pagination State
let paginationState = {
    projects: {
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        totalPages: 0
    },
    skills: {
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        totalPages: 0
    },
    categories: {
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        totalPages: 0
    },
    technologies: {
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        totalPages: 0
    },
    contactMessages: {
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        totalPages: 0
    }
};

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('adminTheme') || 'default';
    applyTheme(savedTheme);
}

function applyTheme(theme) {
    const body = document.body;
    const themeIcon = document.getElementById('themeIcon');

    // Remove all theme classes
    body.removeAttribute('data-theme');

    // Apply the new theme
    if (theme !== 'default') {
        body.setAttribute('data-theme', theme);
    }

    // Update theme icon
    if (themeIcon) {
        switch(theme) {
            case 'dark':
                themeIcon.textContent = '🌙';
                break;
            case 'light':
                themeIcon.textContent = '☀️';
                break;
            default:
                themeIcon.textContent = '🎨';
                break;
        }
    }

    // Save theme preference
    localStorage.setItem('adminTheme', theme);
}

function toggleTheme() {
    const currentTheme = localStorage.getItem('adminTheme') || 'default';
    let newTheme;

    switch(currentTheme) {
        case 'default':
            newTheme = 'dark';
            break;
        case 'dark':
            newTheme = 'light';
            break;
        case 'light':
            newTheme = 'default';
            break;
        default:
            newTheme = 'dark';
            break;
    }

    applyTheme(newTheme);
    showToast(`Theme changed to ${newTheme}`, 'success');
}

// Pagination Utility Functions
function updatePagination(dataType, data) {
    const state = paginationState[dataType];
    state.totalRecords = data.length;
    state.totalPages = Math.ceil(state.totalRecords / state.recordsPerPage);

    // Ensure current page is valid
    if (state.currentPage > state.totalPages) {
        state.currentPage = state.totalPages || 1;
    }

    renderPagination(dataType);
    updatePaginationInfo(dataType);
}

function renderPagination(dataType) {
    const state = paginationState[dataType];
    const buttonsContainer = document.getElementById(`${dataType}PaginationButtons`);

    if (!buttonsContainer || state.totalPages <= 1) {
        if (buttonsContainer) buttonsContainer.innerHTML = '';
        return;
    }

    let html = '';

    // Previous button
    html += `<button onclick="changePage('${dataType}', ${state.currentPage - 1})" ${state.currentPage === 1 ? 'disabled' : ''}>‹</button>`;

    // Page numbers
    const maxVisiblePages = 5;
    let startPage = Math.max(1, state.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(state.totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (startPage > 1) {
        html += `<button onclick="changePage('${dataType}', 1)">1</button>`;
        if (startPage > 2) {
            html += `<span>...</span>`;
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        html += `<button onclick="changePage('${dataType}', ${i})" ${i === state.currentPage ? 'class="active"' : ''}>${i}</button>`;
    }

    if (endPage < state.totalPages) {
        if (endPage < state.totalPages - 1) {
            html += `<span>...</span>`;
        }
        html += `<button onclick="changePage('${dataType}', ${state.totalPages})">${state.totalPages}</button>`;
    }

    // Next button
    html += `<button onclick="changePage('${dataType}', ${state.currentPage + 1})" ${state.currentPage === state.totalPages ? 'disabled' : ''}>›</button>`;

    buttonsContainer.innerHTML = html;
}

function updatePaginationInfo(dataType) {
    const state = paginationState[dataType];
    const infoElement = document.getElementById(`${dataType}PaginationInfo`);

    if (!infoElement) return;

    const startRecord = (state.currentPage - 1) * state.recordsPerPage + 1;
    const endRecord = Math.min(state.currentPage * state.recordsPerPage, state.totalRecords);

    infoElement.textContent = `Showing ${state.totalRecords === 0 ? 0 : startRecord}-${endRecord} of ${state.totalRecords} records`;
}

function changePage(dataType, page) {
    const state = paginationState[dataType];

    if (page < 1 || page > state.totalPages) return;

    state.currentPage = page;

    // Re-render the table with paginated data
    renderTableData(dataType);
    renderPagination(dataType);
    updatePaginationInfo(dataType);
}

function changeRecordsPerPage(dataType) {
    const selectElement = document.getElementById(`${dataType}RecordsPerPage`);
    if (!selectElement) return;

    const newRecordsPerPage = parseInt(selectElement.value);
    const state = paginationState[dataType];

    state.recordsPerPage = newRecordsPerPage;
    state.currentPage = 1; // Reset to first page

    // Re-render the table and pagination
    renderTableData(dataType);
    updatePagination(dataType, allData[dataType]);
}

function getPaginatedData(dataType, data) {
    const state = paginationState[dataType];
    const startIndex = (state.currentPage - 1) * state.recordsPerPage;
    const endIndex = startIndex + state.recordsPerPage;

    return data.slice(startIndex, endIndex);
}

function renderTableData(dataType) {
    const data = allData[dataType];
    const paginatedData = getPaginatedData(dataType, data);

    switch(dataType) {
        case 'projects':
            renderProjectsTable(paginatedData);
            break;
        case 'skills':
            renderSkillsTable(paginatedData);
            break;
        case 'categories':
            renderCategoriesTable(paginatedData);
            break;
        case 'technologies':
            renderTechnologiesTable(paginatedData);
            break;
        case 'contactMessages':
            renderContactMessagesTable(paginatedData);
            break;
    }
}

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize theme first
    initializeTheme();

    await loadDashboardStats();
    await loadProjects();
    await loadSkills();
    await loadCategories();
    await loadTechnologies();
    await loadSettings();

    // Setup form submissions
    setupFormListeners();

    // Setup profile forms
    const profileInfoForm = document.getElementById('profileInfoForm');
    if (profileInfoForm) {
        profileInfoForm.addEventListener('submit', handleProfileInfoSubmit);
    }

    const passwordChangeForm = document.getElementById('passwordChangeForm');
    if (passwordChangeForm) {
        passwordChangeForm.addEventListener('submit', handlePasswordChangeSubmit);
    }

    // Check authentication
    checkAuth();
});

// Authentication
function checkAuth() {
    const token = localStorage.getItem('adminSessionToken');
    if (!token) {
        // Redirect to login page
        window.location.href = '/admin-login.html';
        return;
    }

    // Validate token
    validateSession(token);
}

async function validateSession(token) {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            // Invalid token, redirect to login
            localStorage.removeItem('adminSessionToken');
            localStorage.removeItem('adminUser');
            window.location.href = '/admin-login.html';
            return;
        }

        const data = await response.json();
        const user = data.user;

        // Update UI with user info
        currentUser = user;
        updateUserInfo(user);
        updateUIForRole(user.role);

    } catch (error) {
        console.error('Session validation error:', error);
        localStorage.removeItem('adminSessionToken');
        localStorage.removeItem('adminUser');
        window.location.href = '/admin-login.html';
    }
}

function updateUserInfo(user) {
    // Update header with user info
    const header = document.querySelector('header h1');
    if (header) {
        header.innerHTML = `🎯 Admin Dashboard - ${user.full_name || user.username}`;
    }

    // Add user info display
    const userInfo = document.createElement('div');
    userInfo.className = 'user-info';
    userInfo.innerHTML = `
        <strong>Logged in as:</strong> ${user.full_name || user.username}<br>
        <strong>Role:</strong> <span class="role-badge role-${user.role}">${user.role.toUpperCase()}</span><br>
        <strong>Email:</strong> ${user.email}
    `;

    const container = document.querySelector('.container');
    if (container && !document.querySelector('.user-info')) {
        container.insertBefore(userInfo, document.querySelector('.dashboard'));
    }
}

// Update UI based on user role
function updateUIForRole(role) {
    console.log('Updating UI for role:', role); // Debug log

    // Role-based permissions
    const permissions = {
        admin: { canCreate: true, canEdit: true, canDelete: true, canAccessSettings: true },
        editor: { canCreate: false, canEdit: true, canDelete: false, canAccessSettings: false },
        viewer: { canCreate: false, canEdit: false, canDelete: false, canAccessSettings: false }
    };

    const userPermissions = permissions[role] || permissions.viewer;
    console.log('User permissions:', userPermissions); // Debug log

    // Update sidebar navigation
    updateSidebarForRole(userPermissions);

    // Update action buttons in tables
    updateTableActionsForRole(userPermissions);

    // Update modal forms
    updateModalsForRole(userPermissions);

    // Update settings tab
    updateSettingsForRole(userPermissions);

    // If user is admin and settings tab is currently active, refresh the settings form
    if (role === 'admin' && document.getElementById('settings').classList.contains('active')) {
        setTimeout(() => {
            generateSettingsForm();
        }, 100);
    }
}

function updateSidebarForRole(permissions) {
    // Hide settings tab for non-admin users
    const settingsTab = document.querySelector('button[onclick="showTab(\'settings\')"]');
    if (settingsTab) {
        settingsTab.style.display = permissions.canAccessSettings ? 'block' : 'none';
    }
}

function updateTableActionsForRole(permissions) {
    console.log('Updating table actions with permissions:', permissions); // Debug log

    // Update projects table actions
    const projectsRows = document.querySelectorAll('#projectsTableBody tr');
    projectsRows.forEach(row => {
        const actionsCell = row.querySelector('.actions');
        if (actionsCell) {
            const projectId = row.querySelector('td:first-child').textContent;
            let actionButtons = '';
            if (permissions.canEdit) {
                actionButtons += `<button class="btn btn-warning" onclick="editProject(${projectId})">Edit</button>`;
            }
            if (permissions.canDelete) {
                actionButtons += `<button class="btn btn-danger" onclick="deleteProject(${projectId})">Delete</button>`;
            }
            if (!permissions.canEdit && !permissions.canDelete) {
                actionButtons = '<span style="color: #666;">Read-only</span>';
            }
            actionsCell.innerHTML = actionButtons;
        }
    });

    // Update skills table actions
    const skillsRows = document.querySelectorAll('#skillsTableBody tr');
    skillsRows.forEach(row => {
        const actionsCell = row.querySelector('.actions');
        if (actionsCell) {
            const skillId = row.querySelector('td:first-child').textContent;
            let actionButtons = '';
            if (permissions.canEdit) {
                actionButtons += `<button class="btn btn-warning" onclick="editSkill(${skillId})">Edit</button>`;
            }
            if (permissions.canDelete) {
                actionButtons += `<button class="btn btn-danger" onclick="deleteSkill(${skillId})">Delete</button>`;
            }
            if (!permissions.canEdit && !permissions.canDelete) {
                actionButtons = '<span style="color: #666;">Read-only</span>';
            }
            actionsCell.innerHTML = actionButtons;
        }
    });

    // Update categories table actions
    const categoriesRows = document.querySelectorAll('#categoriesTableBody tr');
    categoriesRows.forEach(row => {
        const actionsCell = row.querySelector('.actions');
        if (actionsCell) {
            const categoryId = row.querySelector('td:first-child').textContent;
            let actionButtons = '';
            if (permissions.canEdit) {
                actionButtons += `<button class="btn btn-warning" onclick="editCategory(${categoryId})">Edit</button>`;
            }
            if (permissions.canDelete) {
                actionButtons += `<button class="btn btn-danger" onclick="deleteCategory(${categoryId})">Delete</button>`;
            }
            if (!permissions.canEdit && !permissions.canDelete) {
                actionButtons = '<span style="color: #666;">Read-only</span>';
            }
            actionsCell.innerHTML = actionButtons;
        }
    });

    // Update technologies table actions
    const techRows = document.querySelectorAll('#technologiesTableBody tr');
    techRows.forEach(row => {
        const actionsCell = row.querySelector('.actions');
        if (actionsCell) {
            const techId = row.querySelector('td:first-child').textContent;
            let actionButtons = '';
            if (permissions.canEdit) {
                actionButtons += `<button class="btn btn-warning" onclick="editTechnology(${techId})">Edit</button>`;
            }
            if (permissions.canDelete) {
                actionButtons += `<button class="btn btn-danger" onclick="deleteTechnology(${techId})">Delete</button>`;
            }
            if (!permissions.canEdit && !permissions.canDelete) {
                actionButtons = '<span style="color: #666;">Read-only</span>';
            }
            actionsCell.innerHTML = actionButtons;
        }
    });
}

function updateModalsForRole(permissions) {
    // Hide "Add New" buttons for users who can't create
    const addButtons = document.querySelectorAll('.btn-success');
    addButtons.forEach(button => {
        if (button.textContent.includes('Add New')) {
            button.style.display = permissions.canCreate ? 'inline-block' : 'none';
        }
    });
}

function updateSettingsForRole(permissions) {
    // Hide save settings button for non-admin users
    const saveSettingsBtn = document.querySelector('button[onclick="saveSettings()"]');
    if (saveSettingsBtn) {
        saveSettingsBtn.style.display = permissions.canAccessSettings ? 'inline-block' : 'none';
    }

    // Hide add setting button for non-admin users
    const addSettingBtn = document.querySelector('button[onclick="openAddSettingModal()"]');
    if (addSettingBtn) {
        addSettingBtn.style.display = permissions.canAccessSettings ? 'inline-block' : 'none';
    }
}

// Helper function to get permissions for current user role
function getPermissionsForRole() {
    console.log('Current user:', currentUser); // Debug log
    if (!currentUser) {
        console.log('No current user, returning viewer permissions'); // Debug log
        return { canCreate: false, canEdit: false, canDelete: false, canAccessSettings: false };
    }

    const permissions = {
        admin: { canCreate: true, canEdit: true, canDelete: true, canAccessSettings: true },
        editor: { canCreate: false, canEdit: true, canDelete: false, canAccessSettings: false },
        viewer: { canCreate: false, canEdit: false, canDelete: false, canAccessSettings: false }
    };

    const userPermissions = permissions[currentUser.role] || permissions.viewer;
    console.log('Role:', currentUser.role, 'Permissions:', userPermissions); // Debug log
    return userPermissions;
}

async function logout() {
    const token = localStorage.getItem('adminSessionToken');

    if (token) {
        try {
            await fetch(`${API_BASE_URL}/auth/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    // Clear local storage
    localStorage.removeItem('adminSessionToken');
    localStorage.removeItem('adminUser');

    // Redirect to login page
    window.location.href = '/admin-login.html';
}

// Force logout all users (admin only)
async function forceLogout() {
    const token = localStorage.getItem('adminSessionToken');

    if (!token) {
        showToast('No session token found', 'error');
        return;
    }

    // Confirm before force logout
    const confirmed = confirm('Are you sure you want to force logout all users? This will invalidate all active sessions.');
    if (!confirmed) return;

    try {
        showToast('Force logging out all users...', 'success');

        // Call cleanup API to remove all sessions
        const response = await fetch(`${API_BASE_URL}/auth/cleanup`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (response.ok) {
            showToast(`Force logout successful! ${data.deleted_sessions || 0} sessions terminated.`, 'success');

            // Wait a moment then redirect to login
            setTimeout(() => {
                window.location.href = '/admin-login.html';
            }, 2000);
        } else {
            showToast(data.error || 'Force logout failed', 'error');
        }
    } catch (error) {
        console.error('Force logout error:', error);
        showToast('Network error during force logout', 'error');
    }
}

// Tab navigation
function showTab(tabName) {
    console.log(`showTab called with parameter: "${tabName}"`);

    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    console.log('All tabs hidden');

    // Remove active class from all buttons
    document.querySelectorAll('.sidebar-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    console.log('All button active classes removed');

    // Show selected tab
    const tabElement = document.getElementById(tabName);
    if (tabElement) {
        tabElement.classList.add('active');
        console.log(`Tab "${tabName}" found and activated`);
    } else {
        console.error(`ERROR: Tab element with id "${tabName}" not found!`);
        return;
    }

    // Add active class to the corresponding button
    // Try multiple selector approaches to find the correct button
    let targetButton = document.querySelector(`button[onclick="showTab('${tabName}')"]`);

    // If not found, try with single quotes (in case of different formatting)
    if (!targetButton) {
        targetButton = document.querySelector(`button[onclick='showTab("${tabName}")']`);
    }

    // If still not found, try finding by text content
    if (!targetButton) {
        const buttons = document.querySelectorAll('.sidebar-btn');
        buttons.forEach(btn => {
            if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(`'${tabName}'`)) {
                targetButton = btn;
            }
        });
    }

    if (targetButton) {
        targetButton.classList.add('active');
        console.log(`Button for "${tabName}" found and activated`);
    } else {
        console.error(`ERROR: Button for "${tabName}" not found!`);
        // Debug: list all sidebar buttons
        const allButtons = document.querySelectorAll('.sidebar-btn');
        console.log('Available sidebar buttons:');
        allButtons.forEach((btn, index) => {
            console.log(`  ${index + 1}. onclick="${btn.getAttribute('onclick')}" text="${btn.textContent}"`);
        });
    }

    // Load data for specific tabs
    if (tabName === 'dashboard') {
        loadDashboardStats();
    } else if (tabName === 'profile') {
        // Load user profile when tab is shown
        loadUserProfile();
    } else if (tabName === 'settings') {
        // Refresh settings when tab is shown to ensure permissions are applied
        loadSettings();
    } else if (tabName === 'contact') {
        // Load contact messages when tab is shown
        loadContactMessages();
        loadContactStats();
    }
}

// Toast notifications
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// API Helper Functions
async function apiRequest(endpoint, options = {}) {
    try {
        const token = localStorage.getItem('adminSessionToken');
        if (!token) {
            window.location.href = '/admin-login.html';
            return;
        }

        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...options.headers
            },
            ...options
        });

        if (response.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('adminSessionToken');
            localStorage.removeItem('adminUser');
            showToast('Your session has expired. Please log in again.', 'error');
            setTimeout(() => {
                window.location.href = '/admin-login.html';
            }, 2000);
            return;
        }

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
            console.error('API Error Details:', {
                status: response.status,
                statusText: response.statusText,
                errorData: errorData
            });
            throw new Error(errorMessage);
        }

        const data = await response.json();
        console.log('API Response Success:', data);
        return data;
    } catch (error) {
        console.error('API request failed:', error);
        console.error('Endpoint:', endpoint);
        console.error('Options:', options);

        if (error.message !== 'Failed to fetch') {
            showToast(`API Error: ${error.message}`, 'error');
        }
        throw error;
    }
}

// Dashboard Stats
async function loadDashboardStats() {
    try {
        console.log('Loading dashboard stats...');
        const projects = await apiRequest('/projects?limit=1000');
        const skills = await apiRequest('/admin/skills');
        const categories = await apiRequest('/projects/categories');
        const technologies = await apiRequest('/admin/technologies');

        console.log('Dashboard data loaded:', {
            projects: projects.projects?.length || 0,
            skills: skills.skills?.length || 0,
            categories: categories.categories?.length || 0,
            technologies: technologies.technologies?.length || 0
        });

        // Calculate total views
        const totalViews = projects.projects.reduce((sum, project) => sum + (project.view_count || 0), 0);

        document.getElementById('totalProjects').textContent = projects.projects.length;
        document.getElementById('totalSkills').textContent = skills.skills.length;
        document.getElementById('totalCategories').textContent = categories.categories.length;
        document.getElementById('totalViews').textContent = totalViews;

        // Update technologies count if element exists
        const totalTechnologiesElement = document.getElementById('totalTechnologies');
        if (totalTechnologiesElement) {
            totalTechnologiesElement.textContent = technologies.technologies.length;
        }

        console.log('Dashboard stats updated successfully');
    } catch (error) {
        console.error('Error loading dashboard stats:', error);

        // Set fallback values to prevent showing 0
        document.getElementById('totalProjects').textContent = '0';
        document.getElementById('totalSkills').textContent = '0';
        document.getElementById('totalCategories').textContent = '0';
        document.getElementById('totalViews').textContent = '0';

        // Set fallback for technologies if element exists
        const totalTechnologiesElement = document.getElementById('totalTechnologies');
        if (totalTechnologiesElement) {
            totalTechnologiesElement.textContent = '0';
        }
    }
}

// Projects Management
async function loadProjects() {
    const loading = document.getElementById('projectsLoading');
    const table = document.getElementById('projectsTable');
    const tbody = document.getElementById('projectsTableBody');
    const pagination = document.getElementById('projectsPagination');

    try {
        loading.style.display = 'block';
        table.style.display = 'none';
        if (pagination) pagination.style.display = 'none';

        const data = await apiRequest('/admin/projects');
        allData.projects = data.projects;

        // Update pagination state
        paginationState.projects.currentPage = 1;
        updatePagination('projects', data.projects);

        // Render paginated data
        renderProjectsTable(getPaginatedData('projects', data.projects));

        loading.style.display = 'none';
        table.style.display = 'table';
        if (pagination) pagination.style.display = 'flex';

        // Update table actions for current user role
        updateTableActionsForRole(getPermissionsForRole());

    } catch (error) {
        loading.textContent = 'Error loading projects';
        console.error('Error loading projects:', error);
    }
}

function renderProjectsTable(projects) {
    const tbody = document.getElementById('projectsTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    projects.forEach(project => {
        const row = document.createElement('tr');
        const permissions = getPermissionsForRole();

        let actionButtons = '';
        if (permissions.canEdit) {
            actionButtons += `<button class="btn btn-warning" onclick="editProject(${project.id})">Edit</button>`;
        }
        if (permissions.canDelete) {
            actionButtons += `<button class="btn btn-danger" onclick="deleteProject(${project.id})">Delete</button>`;
        }
        if (!permissions.canEdit && !permissions.canDelete) {
            actionButtons = '<span style="color: #666;">Read-only</span>';
        }

        row.innerHTML = `
            <td>${project.id}</td>
            <td>${project.title}</td>
            <td>${project.category_name || 'N/A'}</td>
            <td>${project.is_featured ? '✅' : '❌'}</td>
            <td>${project.is_published ? '✅' : '❌'}</td>
            <td>${project.project_order}</td>
            <td class="actions">${actionButtons}</td>
        `;
        tbody.appendChild(row);
    });
}

async function openProjectModal(projectId = null) {
    const modal = document.getElementById('projectModal');
    const title = document.getElementById('projectModalTitle');
    const form = document.getElementById('projectForm');

    currentEditId = projectId;
    currentEditType = 'project';

    // Re-attach button listener when modal opens (in case form was recreated)
    console.log('=== RE-ATTACHING BUTTON LISTENER IN MODAL ===');
    const saveBtn = document.getElementById('saveProjectBtn');
    if (saveBtn) {
        // Remove any existing listeners to avoid duplicates
        saveBtn.removeEventListener('click', handleProjectSaveClick);
        // Add fresh listener
        saveBtn.addEventListener('click', handleProjectSaveClick);
        console.log('Save button listener re-attached in modal');
    } else {
        console.error('ERROR: Save button not found!');
    }

    if (projectId) {
        title.textContent = 'Edit Project';
        const project = allData.projects.find(p => p.id === projectId);
        if (project) {
            // Load form elements first
            await loadCategoryOptions();
            await loadTechnologyCheckboxes();

            // Set basic form values
            document.getElementById('projectTitle').value = project.title;
            document.getElementById('projectSlug').value = project.slug;
            document.getElementById('projectDescription').value = project.description;
            document.getElementById('projectLongDescription').value = project.long_description || '';
            document.getElementById('projectFeaturedImage').value = project.featured_image || '';
            document.getElementById('projectGithubUrl').value = project.github_url || '';
            document.getElementById('projectLiveUrl').value = project.live_url || '';
            document.getElementById('projectOrder').value = project.project_order || 0;
            document.getElementById('projectFeatured').checked = project.is_featured;
            document.getElementById('projectPublished').checked = project.is_published;

            // Set category and technologies after they are loaded
            setTimeout(() => {
                document.getElementById('projectCategory').value = project.category_id || '';

                // Set technology checkboxes
                if (project.technology_ids && Array.isArray(project.technology_ids)) {
                    const techCheckboxes = document.querySelectorAll('#projectTechnologies input[type="checkbox"]');
                    techCheckboxes.forEach(checkbox => {
                        checkbox.checked = project.technology_ids.includes(parseInt(checkbox.value));
                    });
                }
            }, 100);

            // Load project images
            await loadProjectImages(projectId);
        }
    } else {
        title.textContent = 'Add New Project';
        form.reset();
        document.getElementById('projectPublished').checked = true;

        // Load form elements for new project
        await loadCategoryOptions();
        await loadTechnologyCheckboxes();

        // Clear images for new project
        currentProjectImages = [];
        originalProjectImages = [];
        renderProjectImages();
    }

    modal.classList.add('show');
}

function closeProjectModal() {
    document.getElementById('projectModal').classList.remove('show');
    document.getElementById('projectForm').reset();
    currentEditId = null;
    currentEditType = null;
    currentProjectImages = [];
    originalProjectImages = [];
}

function handleProjectSaveClick(e) {
    console.log('=== SAVE BUTTON CLICKED ===');
    console.log('Preventing form submission...');
    e.preventDefault();
    e.stopPropagation();

    // Basic form validation
    const title = document.getElementById('projectTitle').value.trim();
    const slug = document.getElementById('projectSlug').value.trim();
    const description = document.getElementById('projectDescription').value.trim();

    if (!title || !slug || !description) {
        showToast('Please fill in all required fields', 'error');
        return false;
    }

    console.log('Form validation passed. Calling saveProject()...');
    saveProject();
    console.log('=== SAVE BUTTON CLICK END ===');
    return false;
}

function handleProjectSubmit(e) {
    console.log('=== MODAL FORM SUBMIT HANDLER TRIGGERED ===');
    console.log('Preventing default...');
    e.preventDefault();
    e.stopPropagation();
    console.log('Calling saveProject()...');
    saveProject();
    console.log('=== MODAL FORM SUBMIT HANDLER END ===');
}

async function saveProject() {
    console.log('=== saveProject() START ===');
    const form = document.getElementById('projectForm');

    // Get selected technologies
    const technologyCheckboxes = document.querySelectorAll('#projectTechnologies input[type="checkbox"]:checked');
    const technologies = Array.from(technologyCheckboxes).map(cb => parseInt(cb.value));
    console.log('Project data prepared:', { currentEditId, technologiesCount: technologies.length });

    const projectData = {
        title: document.getElementById('projectTitle').value,
        slug: document.getElementById('projectSlug').value,
        description: document.getElementById('projectDescription').value,
        long_description: document.getElementById('projectLongDescription').value,
        featured_image: document.getElementById('projectFeaturedImage').value,
        github_url: document.getElementById('projectGithubUrl').value,
        live_url: document.getElementById('projectLiveUrl').value,
        category_id: parseInt(document.getElementById('projectCategory').value),
        project_order: parseInt(document.getElementById('projectOrder').value),
        is_featured: document.getElementById('projectFeatured').checked,
        is_published: document.getElementById('projectPublished').checked,
        technologies: technologies
    };

    try {
        if (currentEditId) {
            await apiRequest(`/admin/projects/${currentEditId}`, {
                method: 'PUT',
                body: JSON.stringify(projectData)
            });
            showToast('Project updated successfully');

            // Save project images for existing project
            const imagesSaved = await saveProjectImages(currentEditId);
            if (!imagesSaved) {
                showToast('Project updated but images failed to save', 'warning');
            }
            } else {
                try {
                    console.log('Creating project with data:', projectData);
                    const result = await apiRequest('/admin/projects', {
                        method: 'POST',
                        body: JSON.stringify(projectData)
                    });
                    console.log('Project creation result:', result);
                    showToast('Project created successfully');
                    currentEditId = result.project_id || result.id || result.insertId; // Set project ID for image saving

                    if (!currentEditId) {
                        console.error('No project ID returned from API');
                        showToast('Project created but no ID returned - images may not save', 'warning');
                    }
                } catch (createError) {
                    console.error('Project creation failed:', createError);
                    throw createError;
                }
            }

            // Save project images only if we have a project ID
            console.log(`Checking if we should save images. currentEditId: ${currentEditId}, currentProjectImages.length: ${currentProjectImages.length}`);
            if (currentEditId) {
                try {
                    console.log('Starting image save process for project:', currentEditId);
                    const imagesSaved = await saveProjectImages(currentEditId);
                    console.log('Image save process completed. Success:', imagesSaved);
                    if (!imagesSaved) {
                        showToast('Project saved but images failed to save', 'warning');
                    }
                } catch (imageError) {
                    console.error('Image saving failed with error:', imageError);
                    showToast('Project saved but images failed to save', 'warning');
                }
            } else {
                console.log('No project ID available, skipping image save');
            }

            try {
                console.log('Step 1: Closing modal...');
                closeProjectModal();
                console.log('Step 2: Loading projects...');
                await loadProjects();
                console.log('Step 3: Loading dashboard stats...');
                await loadDashboardStats();
                console.log('Step 4: All data loaded, proceeding to redirect...');
            } catch (stepError) {
                console.error('Error in save completion steps:', stepError);
            }

            // Redirect to projects tab after saving
            console.log('Step 5: About to call showTab("projects")');
            setTimeout(() => {
                console.log('Step 6: Calling showTab("projects") in setTimeout');
                try {
                    showTab('projects');
                    console.log('Step 7: showTab completed successfully');
                } catch (showTabError) {
                    console.error('Error calling showTab:', showTabError);
                }
            }, 200);

    } catch (error) {
        showToast('Error saving project', 'error');
        console.error('Error saving project:', error);
        console.error('Project data that failed:', projectData);
    }
    console.log('=== saveProject() END ===');
}

async function deleteProject(projectId) {
    if (!confirm('Are you sure you want to delete this project?')) {
        return;
    }

    try {
        // You'll need to implement this endpoint
        await apiRequest(`/admin/projects/${projectId}`, {
            method: 'DELETE'
        });

        showToast('Project deleted successfully');
        await loadProjects();
        await loadDashboardStats();
        await updateFallbackData();

    } catch (error) {
        showToast('Error deleting project', 'error');
        console.error('Error deleting project:', error);
    }
}

function editProject(projectId) {
    openProjectModal(projectId);
}

// Skills Management
async function loadSkills() {
    const loading = document.getElementById('skillsLoading');
    const table = document.getElementById('skillsTable');
    const tbody = document.getElementById('skillsTableBody');
    const pagination = document.getElementById('skillsPagination');

    try {
        loading.style.display = 'block';
        table.style.display = 'none';
        if (pagination) pagination.style.display = 'none';

        const data = await apiRequest('/admin/skills');
        allData.skills = data.skills;

        // Update pagination state
        paginationState.skills.currentPage = 1;
        updatePagination('skills', data.skills);

        // Render paginated data
        renderSkillsTable(getPaginatedData('skills', data.skills));

        loading.style.display = 'none';
        table.style.display = 'table';
        if (pagination) pagination.style.display = 'flex';

        // Update table actions for current user role
        updateTableActionsForRole(getPermissionsForRole());

    } catch (error) {
        loading.textContent = 'Error loading skills';
        console.error('Error loading skills:', error);
    }
}

function renderSkillsTable(skills) {
    const tbody = document.getElementById('skillsTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    skills.forEach(skill => {
        const row = document.createElement('tr');
        const permissions = getPermissionsForRole();

        let actionButtons = '';
        if (permissions.canEdit) {
            actionButtons += `<button class="btn btn-warning" onclick="editSkill(${skill.id})">Edit</button>`;
        }
        if (permissions.canDelete) {
            actionButtons += `<button class="btn btn-danger" onclick="deleteSkill(${skill.id})">Delete</button>`;
        }
        if (!permissions.canEdit && !permissions.canDelete) {
            actionButtons = '<span style="color: #666;">Read-only</span>';
        }

        row.innerHTML = `
            <td>${skill.id}</td>
            <td>${skill.name}</td>
            <td>${skill.category}</td>
            <td>${skill.proficiency_level}/5</td>
            <td>${skill.display_order}</td>
            <td class="actions">${actionButtons}</td>
        `;
        tbody.appendChild(row);
    });
}

function openSkillModal(skillId = null) {
    const modal = document.getElementById('skillModal');
    const title = document.getElementById('skillModalTitle');

    currentEditId = skillId;
    currentEditType = 'skill';

    if (skillId) {
        title.textContent = 'Edit Skill';
        const skill = allData.skills.find(s => s.id === skillId);
        if (skill) {
            document.getElementById('skillName').value = skill.name;
            document.getElementById('skillIcon').value = skill.icon || '';
            document.getElementById('skillCategory').value = skill.category;
            document.getElementById('skillProficiency').value = skill.proficiency_level;
            document.getElementById('skillOrder').value = skill.display_order;
            document.getElementById('skillActive').checked = skill.is_active;
        }
    } else {
        title.textContent = 'Add New Skill';
        document.getElementById('skillForm').reset();
        document.getElementById('skillActive').checked = true;
    }

    modal.classList.add('show');
}

function closeSkillModal() {
    document.getElementById('skillModal').classList.remove('show');
    document.getElementById('skillForm').reset();
    currentEditId = null;
    currentEditType = null;
}

async function saveSkill() {
    const skillData = {
        name: document.getElementById('skillName').value,
        icon: document.getElementById('skillIcon').value,
        category: document.getElementById('skillCategory').value,
        proficiency_level: parseInt(document.getElementById('skillProficiency').value),
        display_order: parseInt(document.getElementById('skillOrder').value),
        is_active: document.getElementById('skillActive').checked
    };

    try {
        if (currentEditId) {
            await apiRequest(`/admin/skills/${currentEditId}`, {
                method: 'PUT',
                body: JSON.stringify(skillData)
            });
            showToast('Skill updated successfully');
        } else {
            await apiRequest('/admin/skills', {
                method: 'POST',
                body: JSON.stringify(skillData)
            });
            showToast('Skill created successfully');
        }

        closeSkillModal();
        await loadSkills();
        await loadDashboardStats();

        // Redirect to skills tab after saving
        showTab('skills');

    } catch (error) {
        showToast('Error saving skill', 'error');
        console.error('Error saving skill:', error);
    }
}

function editSkill(skillId) {
    openSkillModal(skillId);
}

async function deleteSkill(skillId) {
    if (!confirm('Are you sure you want to delete this skill?')) {
        return;
    }

    try {
        // You'll need to implement this endpoint
        await apiRequest(`/admin/skills/${skillId}`, {
            method: 'DELETE'
        });

        showToast('Skill deleted successfully');
        await loadSkills();
        await loadDashboardStats();
        await updateFallbackData();

    } catch (error) {
        showToast('Error deleting skill', 'error');
        console.error('Error deleting skill:', error);
    }
}

// Categories Management
async function loadCategories() {
    const loading = document.getElementById('categoriesLoading');
    const table = document.getElementById('categoriesTable');
    const tbody = document.getElementById('categoriesTableBody');
    const pagination = document.getElementById('categoriesPagination');

    try {
        loading.style.display = 'block';
        table.style.display = 'none';
        if (pagination) pagination.style.display = 'none';

        const data = await apiRequest('/admin/categories');
        allData.categories = data.categories;

        // Update pagination state
        paginationState.categories.currentPage = 1;
        updatePagination('categories', data.categories);

        // Render paginated data
        renderCategoriesTable(getPaginatedData('categories', data.categories));

        loading.style.display = 'none';
        table.style.display = 'table';
        if (pagination) pagination.style.display = 'flex';

        // Update table actions for current user role
        updateTableActionsForRole(getPermissionsForRole());

    } catch (error) {
        loading.textContent = 'Error loading categories';
        console.error('Error loading categories:', error);
    }
}

function renderCategoriesTable(categories) {
    const tbody = document.getElementById('categoriesTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    categories.forEach(category => {
        const row = document.createElement('tr');
        const permissions = getPermissionsForRole();

        let actionButtons = '';
        if (permissions.canEdit) {
            actionButtons += `<button class="btn btn-warning" onclick="editCategory(${category.id})">Edit</button>`;
        }
        if (permissions.canDelete) {
            actionButtons += `<button class="btn btn-danger" onclick="deleteCategory(${category.id})">Delete</button>`;
        }
        if (!permissions.canEdit && !permissions.canDelete) {
            actionButtons = '<span style="color: #666;">Read-only</span>';
        }

        row.innerHTML = `
            <td>${category.id}</td>
            <td>${category.name}</td>
            <td>${category.slug}</td>
            <td><span style="display: inline-block; width: 20px; height: 20px; background: ${category.color}; border-radius: 3px;"></span> ${category.color}</td>
            <td>${category.project_count || 0}</td>
            <td class="actions">${actionButtons}</td>
        `;
        tbody.appendChild(row);
    });
}

function openCategoryModal(categoryId = null) {
    const modal = document.getElementById('categoryModal');
    const title = document.getElementById('categoryModalTitle');

    currentEditId = categoryId;
    currentEditType = 'category';

    if (categoryId) {
        title.textContent = 'Edit Category';
        const category = allData.categories.find(c => c.id === categoryId);
        if (category) {
            document.getElementById('categoryName').value = category.name;
            document.getElementById('categorySlug').value = category.slug;
            document.getElementById('categoryDescription').value = category.description || '';
            document.getElementById('categoryColor').value = category.color;
            document.getElementById('categoryColorHex').value = category.color;
        }
    } else {
        title.textContent = 'Add New Category';
        document.getElementById('categoryForm').reset();
        document.getElementById('categoryColor').value = '#00ffff';
        document.getElementById('categoryColorHex').value = '#00ffff';
    }

    modal.classList.add('show');
}

function closeCategoryModal() {
    document.getElementById('categoryModal').classList.remove('show');
    document.getElementById('categoryForm').reset();
    currentEditId = null;
    currentEditType = null;
}

async function saveCategory() {
    const categoryData = {
        name: document.getElementById('categoryName').value,
        slug: document.getElementById('categorySlug').value,
        description: document.getElementById('categoryDescription').value,
        color: document.getElementById('categoryColor').value
    };

    try {
        if (currentEditId) {
            await apiRequest(`/admin/categories/${currentEditId}`, {
                method: 'PUT',
                body: JSON.stringify(categoryData)
            });
            showToast('Category updated successfully');
        } else {
            await apiRequest('/admin/categories', {
                method: 'POST',
                body: JSON.stringify(categoryData)
            });
            showToast('Category created successfully');
        }

        closeCategoryModal();
        await loadCategories();
        await loadDashboardStats();

        // Redirect to categories tab after saving
        showTab('categories');

    } catch (error) {
        showToast('Error saving category', 'error');
        console.error('Error saving category:', error);
    }
}

function editCategory(categoryId) {
    openCategoryModal(categoryId);
}

async function deleteCategory(categoryId) {
    if (!confirm('Are you sure you want to delete this category? This may affect projects assigned to it.')) {
        return;
    }

    try {
        // You'll need to implement this endpoint
        await apiRequest(`/admin/categories/${categoryId}`, {
            method: 'DELETE'
        });

        showToast('Category deleted successfully');
        await loadCategories();
        await loadDashboardStats();
        await updateFallbackData();

    } catch (error) {
        showToast('Error deleting category', 'error');
        console.error('Error deleting category:', error);
    }
}

// Technologies Management
async function loadTechnologies() {
    const loading = document.getElementById('technologiesLoading');
    const table = document.getElementById('technologiesTable');
    const tbody = document.getElementById('technologiesTableBody');
    const pagination = document.getElementById('technologiesPagination');

    try {
        loading.style.display = 'block';
        table.style.display = 'none';
        if (pagination) pagination.style.display = 'none';

        const data = await apiRequest('/admin/technologies');
        allData.technologies = data.technologies || [];

        // Update pagination state
        paginationState.technologies.currentPage = 1;
        updatePagination('technologies', allData.technologies);

        // Render paginated data
        renderTechnologiesTable(getPaginatedData('technologies', allData.technologies));

        loading.style.display = 'none';
        table.style.display = 'table';
        if (pagination) pagination.style.display = 'flex';

        // Update table actions for current user role
        updateTableActionsForRole(getPermissionsForRole());

    } catch (error) {
        loading.textContent = 'Error loading technologies';
        console.error('Error loading technologies:', error);
    }
}

function renderTechnologiesTable(technologies) {
    const tbody = document.getElementById('technologiesTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    technologies.forEach(tech => {
        const row = document.createElement('tr');
        const permissions = getPermissionsForRole();

        let actionButtons = '';
        if (permissions.canEdit) {
            actionButtons += `<button class="btn btn-warning" onclick="editTechnology(${tech.id})">Edit</button>`;
        }
        if (permissions.canDelete) {
            actionButtons += `<button class="btn btn-danger" onclick="deleteTechnology(${tech.id})">Delete</button>`;
        }
        if (!permissions.canEdit && !permissions.canDelete) {
            actionButtons = '<span style="color: #666;">Read-only</span>';
        }

        row.innerHTML = `
            <td>${tech.id}</td>
            <td>${tech.name}</td>
            <td>${tech.icon || 'N/A'}</td>
            <td>${tech.category || 'N/A'}</td>
            <td>${tech.proficiency_level || 'N/A'}/5</td>
            <td class="actions">${actionButtons}</td>
        `;
        tbody.appendChild(row);
    });
}

function openTechnologyModal(techId = null) {
    const modal = document.getElementById('technologyModal');
    const title = document.getElementById('technologyModalTitle');
    const form = document.getElementById('technologyForm');

    currentEditId = techId;
    currentEditType = 'technology';

    // Load category options
    loadTechnologyCategoryOptions();

    if (techId) {
        title.textContent = 'Edit Technology';
        const tech = allData.technologies.find(t => t.id === techId);
        if (tech) {
            document.getElementById('technologyName').value = tech.name;
            document.getElementById('technologyIcon').value = tech.icon || '';
            document.getElementById('technologyProficiency').value = tech.proficiency_level || 3;
            // Set category after loading options
            setTimeout(() => {
                document.getElementById('technologyCategory').value = tech.category || 'technology';
            }, 100);
        }
    } else {
        title.textContent = 'Add New Technology';
        form.reset();
        document.getElementById('technologyProficiency').value = 3;
        // Set default category after loading options
        setTimeout(() => {
            document.getElementById('technologyCategory').value = 'technology';
        }, 100);
    }

    modal.classList.add('show');
}

function closeTechnologyModal() {
    document.getElementById('technologyModal').classList.remove('show');
    document.getElementById('technologyForm').reset();
    currentEditId = null;
    currentEditType = null;
}

async function saveTechnology() {
    const technologyData = {
        name: document.getElementById('technologyName').value,
        icon: document.getElementById('technologyIcon').value,
        category: document.getElementById('technologyCategory').value,
        proficiency_level: parseInt(document.getElementById('technologyProficiency').value)
    };

    try {
        if (currentEditId) {
            await apiRequest(`/admin/technologies/${currentEditId}`, {
                method: 'PUT',
                body: JSON.stringify(technologyData)
            });
            showToast('Technology updated successfully');
        } else {
            await apiRequest('/admin/technologies', {
                method: 'POST',
                body: JSON.stringify(technologyData)
            });
            showToast('Technology created successfully');
        }

        closeTechnologyModal();
        await loadTechnologies();
        await loadDashboardStats();

        // Redirect to technologies tab after saving
        showTab('technologies');

    } catch (error) {
        showToast('Error saving technology', 'error');
        console.error('Error saving technology:', error);
    }
}

function editTechnology(techId) {
    openTechnologyModal(techId);
}

async function deleteTechnology(techId) {
    try {
        // First, check what projects are using this technology
        const checkResponse = await apiRequest(`/admin/technologies/${techId}/usage`, {
            method: 'GET'
        });

        if (checkResponse.projects && checkResponse.projects.length > 0) {
            const projectTitles = checkResponse.projects.map(p => p.title).join(', ');
            const confirmMessage = `This technology is used by ${checkResponse.projects.length} project(s):\n${projectTitles}\n\nYou cannot delete it until it\'s removed from these projects. Would you like to see these projects?`;

            if (!confirm(confirmMessage)) {
                return;
            }

            // Redirect to projects tab to manage the technology removal
            showToast('Please remove this technology from the listed projects first', 'warning');
            showTab('projects');
            return;
        }

        if (!confirm('Are you sure you want to delete this technology?')) {
            return;
        }

        // Proceed with deletion
        await apiRequest(`/admin/technologies/${techId}`, {
            method: 'DELETE'
        });

        showToast('Technology deleted successfully');
        await loadTechnologies();
        await loadDashboardStats();

    } catch (error) {
        // Check if error has details about projects using the technology
        if (error.errorData) {
            if (error.errorData.details) {
                showToast(error.errorData.details, 'error');
            } else if (error.errorData.error) {
                showToast(error.errorData.error, 'error');
            } else {
                showToast('Error deleting technology', 'error');
            }
        } else {
            showToast('Error deleting technology', 'error');
        }
        console.error('Error deleting technology:', error);
    }
}

// Helper Functions
function loadCategoryOptions() {
    const select = document.getElementById('projectCategory');
    select.innerHTML = '<option value="">Select Category</option>';

    allData.categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.name;
        select.appendChild(option);
    });
}

function loadTechnologyCategoryOptions() {
    const select = document.getElementById('technologyCategory');
    select.innerHTML = '';

    // Only add categories from the database
    allData.categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.slug;
        option.textContent = category.name;
        select.appendChild(option);
    });

    // If no categories exist, show a message
    if (allData.categories.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'No categories available';
        option.disabled = true;
        select.appendChild(option);
    }
}

function loadTechnologyCheckboxes() {
    const container = document.getElementById('projectTechnologies');
    container.innerHTML = '';

    allData.technologies.forEach(tech => {
        const div = document.createElement('div');
        div.className = 'checkbox-item';
        div.innerHTML = `
            <input type="checkbox" id="tech_${tech.id}" value="${tech.id}">
            <label for="tech_${tech.id}">${tech.name}</label>
        `;
        container.appendChild(div);
    });
}

function setupFormListeners() {
    console.log('=== SETTING UP FORM LISTENERS ===');

    // Project form
    const projectForm = document.getElementById('projectForm');
    console.log('Project form element found:', !!projectForm);

    if (projectForm) {
        projectForm.addEventListener('submit', (e) => {
            console.log('=== FORM SUBMIT DETECTED ===');
            console.log('Preventing default form submission...');
            e.preventDefault();
            e.stopPropagation();
            console.log('Calling saveProject()...');
            saveProject();
            console.log('=== END FORM SUBMIT ===');
        });
        console.log('Project form submit listener attached successfully');
    } else {
        console.error('ERROR: Project form element not found!');
    }

    // Skill form
    document.getElementById('skillForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveSkill();
    });

    // Category form
    document.getElementById('categoryForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveCategory();
    });

    // Technology form
    document.getElementById('technologyForm').addEventListener('submit', (e) => {
        e.preventDefault();
        saveTechnology();
    });

    // Add setting form
    document.getElementById('addSettingForm').addEventListener('submit', createNewSetting);

    // Color picker sync
    document.getElementById('categoryColor').addEventListener('input', (e) => {
        document.getElementById('categoryColorHex').value = e.target.value;
    });

    document.getElementById('categoryColorHex').addEventListener('input', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
            document.getElementById('categoryColor').value = e.target.value;
        }
    });

    // Auto-generate slug from title
    document.getElementById('projectTitle').addEventListener('input', (e) => {
        if (!currentEditId) { // Only for new projects
            const slug = e.target.value
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
            document.getElementById('projectSlug').value = slug;
        }
    });

    document.getElementById('categoryName').addEventListener('input', (e) => {
        if (!currentEditId) { // Only for new categories
            const slug = e.target.value
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
            document.getElementById('categorySlug').value = slug;
        }
    });
}

// Fallback Data Management
async function updateFallbackData() {
    try {
        await apiRequest('/projects/update-fallback', {
            method: 'POST'
        });
        showToast('Fallback data updated successfully');
    } catch (error) {
        showToast('Error updating fallback data', 'error');
        console.error('Error updating fallback data:', error);
    }
}

// Data Export/Import
async function exportData() {
    try {
        const [projects, skills, categories] = await Promise.all([
            apiRequest('/projects?limit=1000'),
            apiRequest('/skills'),
            apiRequest('/projects/categories')
        ]);

        const exportData = {
            projects: projects.projects,
            skills: skills.skills,
            categories: categories.categories,
            export_date: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast('Data exported successfully');
    } catch (error) {
        showToast('Error exporting data', 'error');
        console.error('Error exporting data:', error);
    }
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const text = await file.text();
            const data = JSON.parse(text);

            // TODO: Implement import functionality
            showToast('Import functionality coming soon', 'warning');
            console.log('Import data:', data);

        } catch (error) {
            showToast('Error importing data', 'error');
            console.error('Error importing data:', error);
        }
    });

    input.click();
}

// Settings Management
async function loadSettings() {
    const loading = document.getElementById('settingsLoading');
    const form = document.getElementById('settingsForm');

    try {
        loading.style.display = 'block';
        form.style.display = 'none';

        const data = await apiRequest('/admin/settings');
        allData.settings = data.settings || [];

        // Generate dynamic form
        generateSettingsForm();

        loading.style.display = 'none';
        form.style.display = 'block';

    } catch (error) {
        loading.textContent = 'Error loading settings';
        console.error('Error loading settings:', error);
    }
}

function generateSettingsForm() {
    const form = document.getElementById('settingsForm');
    form.innerHTML = '';

    const permissions = getPermissionsForRole();
    console.log('Settings form - Current user:', currentUser);
    console.log('Settings form - Permissions:', permissions);
    console.log('Settings form - Can access settings:', permissions.canAccessSettings);

    allData.settings.forEach(setting => {
        const formGroup = document.createElement('div');
        formGroup.className = 'form-group';
        formGroup.setAttribute('data-setting-key', setting.setting_key);

        const label = document.createElement('label');
        label.setAttribute('for', `setting_${setting.setting_key}`);
        label.textContent = setting.setting_key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

        let input;
        switch (setting.setting_type) {
            case 'textarea':
                input = document.createElement('textarea');
                input.id = `setting_${setting.setting_key}`;
                input.placeholder = setting.description || `Enter ${setting.setting_key.replace(/_/g, ' ')}`;
                input.value = setting.setting_value || '';
                if (!permissions.canAccessSettings) input.disabled = true;
                break;
            case 'email':
                input = document.createElement('input');
                input.type = 'email';
                input.id = `setting_${setting.setting_key}`;
                input.placeholder = setting.description || `Enter ${setting.setting_key.replace(/_/g, ' ')}`;
                input.value = setting.setting_value || '';
                if (!permissions.canAccessSettings) input.disabled = true;
                break;
            case 'number':
                input = document.createElement('input');
                input.type = 'number';
                input.id = `setting_${setting.setting_key}`;
                input.placeholder = setting.description || `Enter ${setting.setting_key.replace(/_/g, ' ')}`;
                input.value = setting.setting_value || '';
                if (!permissions.canAccessSettings) input.disabled = true;
                break;
            case 'url':
                input = document.createElement('input');
                input.type = 'url';
                input.id = `setting_${setting.setting_key}`;
                input.placeholder = setting.description || `Enter ${setting.setting_key.replace(/_/g, ' ')}`;
                input.value = setting.setting_value || '';
                if (!permissions.canAccessSettings) input.disabled = true;
                break;
            case 'boolean':
                input = document.createElement('input');
                input.type = 'checkbox';
                input.id = `setting_${setting.setting_key}`;
                input.checked = setting.setting_value === 'true' || setting.setting_value === '1';
                if (!permissions.canAccessSettings) input.disabled = true;

                // Special handling for maintenance mode warning
                if (setting.setting_key === 'maintenance_mode') {
                    const warning = document.createElement('div');
                    warning.style.marginTop = '10px';
                    warning.style.padding = '10px';
                    warning.style.backgroundColor = '#ff6b6b';
                    warning.style.color = 'white';
                    warning.style.borderRadius = '5px';
                    warning.style.fontSize = '12px';
                    warning.innerHTML = '⚠️ <strong>Warning:</strong> Enabling maintenance mode will make the entire site inaccessible to regular users. Admin pages will still be accessible.';

                    formGroup.appendChild(warning);
                }
                break;
            default: // text
                input = document.createElement('input');
                input.type = 'text';
                input.id = `setting_${setting.setting_key}`;
                input.placeholder = setting.description || `Enter ${setting.setting_key.replace(/_/g, ' ')}`;
                input.value = setting.setting_value || '';
                if (!permissions.canAccessSettings) input.disabled = true;
                break;
        }

        const container = document.createElement('div');
        container.style.display = 'flex';
        container.style.alignItems = 'flex-end';
        container.appendChild(input);

        // Only show delete button for admin users
        if (permissions.canAccessSettings) {
            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'btn btn-danger';
            deleteBtn.style.marginLeft = '10px';
            deleteBtn.textContent = '🗑️ Delete';
            deleteBtn.onclick = () => deleteSetting(setting.setting_key);
            container.appendChild(deleteBtn);
        }

        formGroup.appendChild(label);
        formGroup.appendChild(container);
        form.appendChild(formGroup);
    });

    if (allData.settings.length === 0) {
        form.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">No settings configured.</p>';
        if (permissions.canAccessSettings) {
            form.innerHTML += '<p style="text-align: center; color: #666;">Click "Add New Setting" to get started.</p>';
        }
    }

    // Update UI for settings permissions
    updateSettingsForRole(permissions);
}

// Function to manually refresh settings form with current permissions
function refreshSettingsForm() {
    if (currentUser && currentUser.role === 'admin') {
        console.log('Refreshing settings form for admin user...');
        generateSettingsForm();
    }
}

// ==================== CONTACT MESSAGES MANAGEMENT ====================

// Load contact messages
async function loadContactMessages() {
    const loading = document.getElementById('contactMessagesLoading');
    const table = document.getElementById('contactMessagesTable');
    const tbody = document.getElementById('contactMessagesTableBody');
    const pagination = document.getElementById('contactMessagesPagination');
    const search = document.getElementById('contactSearch').value;
    const filter = document.getElementById('contactFilter').value;

    try {
        loading.style.display = 'block';
        table.style.display = 'none';
        if (pagination) pagination.style.display = 'none';

        let url = '/admin/contact/messages';
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (filter) params.append('is_read', filter);
        if (params.toString()) url += '?' + params.toString();

        const data = await apiRequest(url);
        allData.contactMessages = data.messages;

        // Update pagination state
        paginationState.contactMessages.currentPage = 1;
        updatePagination('contactMessages', data.messages);

        // Render paginated data
        renderContactMessagesTable(getPaginatedData('contactMessages', data.messages));

        loading.style.display = 'none';
        table.style.display = 'table';
        if (pagination) pagination.style.display = 'flex';

        // Update statistics
        updateContactStats();

    } catch (error) {
        loading.textContent = 'Error loading contact messages';
        console.error('Error loading contact messages:', error);
    }
}

function renderContactMessagesTable(messages) {
    const tbody = document.getElementById('contactMessagesTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    messages.forEach(message => {
        const row = document.createElement('tr');
        row.className = message.is_read ? '' : 'unread-message';
        row.style.backgroundColor = message.is_read ? '#f8f9fa' : '#fff3cd';

        const createdDate = new Date(message.created_at).toLocaleString();

        row.innerHTML = `
            <td>
                <span class="status-badge ${message.is_read ? 'read' : 'unread'}">
                    ${message.is_read ? '📖 Read' : '📬 Unread'}
                </span>
            </td>
            <td>${createdDate}</td>
            <td>${message.name}</td>
            <td>${message.email}</td>
            <td>${message.subject}</td>
            <td>
                <div style="max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                     title="${message.message.replace(/"/g, '&quot;')}">
                    ${message.message}
                </div>
            </td>
            <td class="actions">
                <button class="btn btn-primary" onclick="viewMessage(${message.id})">View</button>
                ${!message.is_read ? `<button class="btn btn-success" onclick="markAsRead(${message.id})">Mark Read</button>` : ''}
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Load contact statistics
async function loadContactStats() {
    try {
        const stats = await apiRequest('/admin/contact/stats');

        document.getElementById('totalMessages').textContent = stats.stats.total_messages;
        document.getElementById('unreadMessages').textContent = stats.stats.unread_messages;
        document.getElementById('last24hMessages').textContent = stats.stats.last_24h;
        document.getElementById('last7dMessages').textContent = stats.stats.last_7d;
    } catch (error) {
        console.error('Error loading contact stats:', error);
    }
}

// Update contact statistics display
function updateContactStats() {
    const unreadCount = allData.contactMessages.filter(m => !m.is_read).length;
    const totalCount = allData.contactMessages.length;

    document.getElementById('unreadMessages').textContent = unreadCount;
    document.getElementById('totalMessages').textContent = totalCount;
}

// Mark message as read
async function markAsRead(messageId) {
    try {
        await apiRequest(`/admin/contact/messages/${messageId}/read`, {
            method: 'PATCH'
        });

        showToast('Message marked as read');
        await loadContactMessages();
    } catch (error) {
        // Don't show error message for authentication errors (handled by apiRequest)
        if (!error.message.includes('session has expired')) {
            showToast('Error marking message as read', 'error');
            console.error('Error marking message as read:', error);
        }
    }
}

// View full message
function viewMessage(messageId) {
    const message = allData.contactMessages.find(m => m.id === messageId);
    if (!message) return;

    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h3>Message Details</h3>
                <button class="close-btn" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label><strong>Name:</strong></label>
                    <p>${message.name}</p>
                </div>
                <div class="form-group">
                    <label><strong>Email:</strong></label>
                    <p><a href="mailto:${message.email}">${message.email}</a></p>
                </div>
                <div class="form-group">
                    <label><strong>Date:</strong></label>
                    <p>${new Date(message.created_at).toLocaleString()}</p>
                </div>
                <div class="form-group">
                    <label><strong>Subject:</strong></label>
                    <p>${message.subject}</p>
                </div>
                <div class="form-group">
                    <label><strong>Message:</strong></label>
                    <p style="white-space: pre-wrap; line-height: 1.5;">${message.message}</p>
                </div>
                <div class="form-group">
                    <label><strong>IP Address:</strong></label>
                    <p>${message.ip_address}</p>
                </div>
            </div>
            <div class="modal-footer">
                ${!message.is_read ? `<button class="btn btn-success" onclick="markAsRead(${message.id}); this.closest('.modal').remove();">Mark as Read</button>` : ''}
                <button class="btn" onclick="this.closest('.modal').remove()">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// Filter contact messages
function filterContactMessages() {
    loadContactMessages();
}

// Mark all messages as read
async function markAllAsRead() {
    const unreadMessages = allData.contactMessages.filter(m => !m.is_read);
    if (unreadMessages.length === 0) {
        showToast('No unread messages to mark');
        return;
    }

    if (!confirm(`Mark ${unreadMessages.length} message(s) as read?`)) {
        return;
    }

    try {
        const promises = unreadMessages.map(message =>
            apiRequest(`/admin/contact/messages/${message.id}/read`, {
                method: 'PATCH'
            })
        );

        await Promise.all(promises);
        showToast(`Marked ${unreadMessages.length} message(s) as read`);
        await loadContactMessages();
    } catch (error) {
        // Don't show error message for authentication errors (handled by apiRequest)
        if (!error.message.includes('session has expired')) {
            showToast('Error marking messages as read', 'error');
            console.error('Error marking messages as read:', error);
        }
    }
}

async function saveSettings() {
    try {
        const settings = {};

        allData.settings.forEach(setting => {
            const input = document.getElementById(`setting_${setting.setting_key}`);
            if (input) {
                let value;
                switch (setting.setting_type) {
                    case 'boolean':
                        value = input.checked ? 'true' : 'false';
                        break;
                    default:
                        value = input.value;
                        break;
                }
                settings[setting.setting_key] = value;
            }
        });

        await apiRequest('/admin/settings', {
            method: 'PUT',
            body: JSON.stringify({ settings })
        });

        showToast('Settings saved successfully');
        await loadSettings(); // Reload to show updated values

    } catch (error) {
        showToast('Error saving settings', 'error');
        console.error('Error saving settings:', error);
    }
}

// Add Setting Modal Functions
function openAddSettingModal() {
    document.getElementById('addSettingModal').classList.add('show');
    document.getElementById('addSettingForm').reset();
}

function closeAddSettingModal() {
    document.getElementById('addSettingModal').classList.remove('show');
    document.getElementById('addSettingForm').reset();
}

async function createNewSetting(event) {
    event.preventDefault();

    const settingData = {
        key: document.getElementById('settingKey').value,
        value: document.getElementById('settingValue').value,
        type: document.getElementById('settingType').value,
        description: document.getElementById('settingDescription').value,
        is_public: document.getElementById('settingIsPublic').checked
    };

    try {
        await apiRequest('/admin/settings', {
            method: 'POST',
            body: JSON.stringify(settingData)
        });

        showToast('Setting created successfully');
        closeAddSettingModal();
        await loadSettings(); // Reload to show new setting

    } catch (error) {
        showToast('Error creating setting', 'error');
        console.error('Error creating setting:', error);
    }
}

async function deleteSetting(settingKey) {
    if (!confirm(`Are you sure you want to delete the setting "${settingKey}"?`)) {
        return;
    }

    try {
        await apiRequest(`/admin/settings/${settingKey}`, {
            method: 'DELETE'
        });

        showToast('Setting deleted successfully');
        await loadSettings(); // Reload to refresh form

    } catch (error) {
        showToast('Error deleting setting', 'error');
        console.error('Error deleting setting:', error);
    }
}

// ==================== PROJECT IMAGES MANAGEMENT ====================

let currentProjectImages = [];
let originalProjectImages = []; // Track original images to detect deletions
let imageIdCounter = 0;

async function loadProjectImages(projectId) {
    if (!projectId) {
        currentProjectImages = [];
        originalProjectImages = [];
        return;
    }

    try {
        const token = localStorage.getItem('adminSessionToken');
        const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}/images`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load project images');
        }

        const data = await response.json();
        currentProjectImages = (data.images || []).map(img => ({
            ...img,
            isDirty: false,  // Initialize as not modified
            isNew: false     // Initialize as existing image
        }));
        originalProjectImages = JSON.parse(JSON.stringify(currentProjectImages)); // Deep copy of original images
        renderProjectImages();
    } catch (error) {
        console.error('Error loading project images:', error);
        showToast('Error loading project images', 'error');
    }
}

function renderProjectImages() {
    const container = document.getElementById('projectImagesContainer');

    if (currentProjectImages.length === 0) {
        container.innerHTML = '<p style="color: #666; font-style: italic;">No images added yet.</p>';
        return;
    }

    // Sort by display_order
    currentProjectImages.sort((a, b) => a.display_order - b.display_order);

    container.innerHTML = currentProjectImages.map((image, index) => `
        <div class="image-item" data-image-id="${image.id}" draggable="true">
            <div class="drag-handle">⋮⋮</div>
            <img src="${image.image_url}" alt="${image.alt_text || 'Project image'}" class="image-preview">
            <div class="image-info">
                <input type="url" placeholder="Image URL" value="${image.image_url}" onchange="updateImageData('${image.id}', 'image_url', this.value)">
                <input type="text" placeholder="Alt text" value="${image.alt_text || ''}" onchange="updateImageData('${image.id}', 'alt_text', this.value)">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <label>
                        <input type="radio" name="primaryImage" ${image.is_primary ? 'checked' : ''} onchange="setPrimaryImage('${image.id}')">
                        Primary Image
                    </label>
                    ${image.is_primary ? '<span class="primary-badge">PRIMARY</span>' : ''}
                </div>
            </div>
            <div class="image-actions">
                <div class="image-controls">
                    <button type="button" class="btn btn-sm" onclick="moveImageUp('${image.id}')" ${index === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="btn btn-sm" onclick="moveImageDown('${image.id}')" ${index === currentProjectImages.length - 1 ? 'disabled' : ''}>↓</button>
                </div>
                <button type="button" class="btn btn-danger btn-sm" onclick="removeProjectImage('${image.id}')">Remove</button>
            </div>
        </div>
    `).join('');

    // Setup drag and drop
    setupImageDragAndDrop();
}

function addProjectImage() {
    if (currentProjectImages.length >= 4) {
        showToast('Maximum 4 images allowed per project', 'error');
        return;
    }

    const newImage = {
        id: `temp_${imageIdCounter++}`,
        image_url: '',
        alt_text: '',
        is_primary: currentProjectImages.length === 0, // First image is primary by default
        display_order: currentProjectImages.length,
        isNew: true
    };

    currentProjectImages.push(newImage);
    renderProjectImages();
    showToast('Image added. Please provide image URL and details.');
}

function updateImageData(imageId, field, value) {
    const image = currentProjectImages.find(img => img.id == imageId); // Use loose equality to handle string/number conversion
    if (image) {
        image[field] = value;
        image.isDirty = true; // Mark for saving
    }
}

function setPrimaryImage(imageId) {
    currentProjectImages.forEach(image => {
        image.is_primary = image.id == imageId; // Use loose equality
        image.isDirty = true;
    });
    renderProjectImages();
}

function removeProjectImage(imageId) {
    if (confirm('Are you sure you want to remove this image?')) {
        const index = currentProjectImages.findIndex(img => img.id == imageId); // Use loose equality
        if (index !== -1) {
            const wasPrimary = currentProjectImages[index].is_primary;
            currentProjectImages.splice(index, 1);

            // If we removed the primary image, set the first remaining image as primary
            if (wasPrimary && currentProjectImages.length > 0) {
                currentProjectImages[0].is_primary = true;
            }

            // Update display orders
            currentProjectImages.forEach((image, index) => {
                image.display_order = index;
                image.isDirty = true;
            });

            renderProjectImages();
            showToast('Image removed');
        }
    }
}

function moveImageUp(imageId) {
    const index = currentProjectImages.findIndex(img => img.id == imageId); // Use loose equality
    if (index > 0) {
        // Swap with previous image
        [currentProjectImages[index - 1], currentProjectImages[index]] =
        [currentProjectImages[index], currentProjectImages[index - 1]];

        // Update display orders
        currentProjectImages.forEach((image, idx) => {
            image.display_order = idx;
            image.isDirty = true;
        });

        renderProjectImages();
    }
}

function moveImageDown(imageId) {
    const index = currentProjectImages.findIndex(img => img.id == imageId); // Use loose equality
    if (index < currentProjectImages.length - 1) {
        // Swap with next image
        [currentProjectImages[index], currentProjectImages[index + 1]] =
        [currentProjectImages[index + 1], currentProjectImages[index]];

        // Update display orders
        currentProjectImages.forEach((image, idx) => {
            image.display_order = idx;
            image.isDirty = true;
        });

        renderProjectImages();
    }
}

function setupImageDragAndDrop() {
    const imageItems = document.querySelectorAll('.image-item');

    imageItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', handleDrop);
    });
}

let draggedElement = null;
let draggedImageId = null;

function handleDragStart(e) {
    draggedElement = e.target;
    draggedImageId = e.target.dataset.imageId;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';

    const afterElement = getDragAfterElement(document.getElementById('projectImagesContainer'), e.clientY);
    if (afterElement == null) {
        document.getElementById('projectImagesContainer').appendChild(draggedElement);
    } else {
        document.getElementById('projectImagesContainer').insertBefore(draggedElement, afterElement);
    }

    return false;
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }

    // Reorder images array based on DOM order
    const imageElements = document.querySelectorAll('.image-item');
    const newOrder = [];

    imageElements.forEach(element => {
        const imageId = element.dataset.imageId;
        const image = currentProjectImages.find(img => img.id == imageId); // Use loose equality
        if (image) {
            newOrder.push(image);
        }
    });

    // Update display orders
    newOrder.forEach((image, index) => {
        image.display_order = index;
        image.isDirty = true;
    });

    currentProjectImages = newOrder;

    return false;
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.image-item:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;

        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

async function saveProjectImages(projectId) {
    if (!projectId) return;

    const token = localStorage.getItem('adminSessionToken');

    try {
        // Handle new images
        const newImages = currentProjectImages.filter(img => img.isNew);
        for (const image of newImages) {
            if (!image.image_url) {
                showToast('Please provide image URL for all new images', 'error');
                return false;
            }

            const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}/images`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    image_url: image.image_url,
                    alt_text: image.alt_text,
                    is_primary: image.is_primary,
                    display_order: image.display_order
                })
            });

            if (!response.ok) {
                throw new Error('Failed to save new image');
            }
        }

        // Handle deleted images
        const deletedImageIds = originalProjectImages
            .filter(originalImg => !currentProjectImages.some(currentImg => currentImg.id == originalImg.id && !currentImg.isNew))
            .map(img => img.id);

        for (const deletedImageId of deletedImageIds) {
            const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}/images/${deletedImageId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to delete image ${deletedImageId}`);
            }
        }

        // Handle existing images that were modified
        const modifiedImages = currentProjectImages.filter(img => img.isDirty && !img.isNew);
        for (const image of modifiedImages) {
            const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}/images/${image.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    image_url: image.image_url,
                    alt_text: image.alt_text,
                    is_primary: image.is_primary,
                    display_order: image.display_order
                })
            });

            if (!response.ok) {
                throw new Error('Failed to update image');
            }
        }

        // Handle reordering
        if (currentProjectImages.length > 1) {
            const imageOrders = currentProjectImages.map(img => ({
                id: img.id,
                display_order: img.display_order
            }));

            await fetch(`${API_BASE_URL}/admin/projects/${projectId}/images/reorder`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ image_orders: imageOrders })
            });
        }

        // Update original images to reflect current state after successful save
        originalProjectImages = JSON.parse(JSON.stringify(currentProjectImages));

        return true;
    } catch (error) {
        console.error('Error saving project images:', error);
        showToast('Error saving project images', 'error');
        return false;
    }
}

// ==================== USER PROFILE MANAGEMENT ====================

// Load user profile data
async function loadUserProfile() {
    try {
        console.log('Loading user profile...');
        const token = localStorage.getItem('adminSessionToken');
        if (!token) {
            showToast('No authentication token found', 'error');
            return;
        }

        // Get current user info from stored data or API
        const storedUser = localStorage.getItem('adminUser');
        if (storedUser) {
            currentUser = JSON.parse(storedUser);
            console.log('Using stored user data:', currentUser);
            updateProfileDisplay();
        }

        // Get fresh user data from API
        const response = await fetch(`${API_BASE_URL}/admin/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load user profile');
        }

        const userData = await response.json();
        console.log('Received user data from API:', userData);
        currentUser = userData.user;
        localStorage.setItem('adminUser', JSON.stringify(currentUser));
        updateProfileDisplay();
        console.log('Profile display updated successfully');

    } catch (error) {
        console.error('Error loading user profile:', error);
        showToast('Error loading user profile', 'error');
    }
}

// Update profile display
function updateProfileDisplay() {
    if (!currentUser) return;

    // Update avatar initials
    const initials = getInitials(currentUser.full_name || currentUser.username);
    document.getElementById('avatarInitials').textContent = initials.toUpperCase();

    // Update profile header
    document.getElementById('profileDisplayName').textContent = currentUser.full_name || currentUser.username;
    document.getElementById('profileRole').textContent = currentUser.role.toUpperCase();
    document.getElementById('profileRole').className = `role-badge role-${currentUser.role}`;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileLastLogin').textContent = `Last login: ${formatDate(currentUser.last_login)}`;

    // Update form fields
    document.getElementById('profileFullName').value = currentUser.full_name || '';
    document.getElementById('profileEmailInput').value = currentUser.email || '';
    document.getElementById('profileUsername').value = currentUser.username || '';

    // Update account status
    document.getElementById('accountStatus').textContent = 'Active';
    document.getElementById('accountStatus').className = 'status-badge status-active';
    document.getElementById('accountCreated').textContent = formatDate(currentUser.created_at) || 'Unknown';

    // Calculate session expiry (approximate)
    const tokenCreatedAt = new Date().getTime() - (24 * 60 * 60 * 1000); // Assume token was created 24h ago
    const expiresAt = new Date(tokenCreatedAt + (7 * 24 * 60 * 60 * 1000)); // 7 days expiry
    document.getElementById('sessionExpires').textContent = formatDate(expiresAt);
}

// Get initials from name
function getInitials(name) {
    if (!name) return 'AD';
    return name.split(' ').map(word => word[0]).join('').substring(0, 2);
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Handle profile info form submission
async function handleProfileInfoSubmit(event) {
    event.preventDefault();

    const fullName = document.getElementById('profileFullName').value.trim();
    const email = document.getElementById('profileEmailInput').value.trim();

    if (!fullName || !email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    if (!validateEmail(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('adminSessionToken');
        const response = await fetch(`${API_BASE_URL}/admin/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                full_name: fullName,
                email: email
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update profile');
        }

        const result = await response.json();

        // Update stored user data
        currentUser = result.user;
        localStorage.setItem('adminUser', JSON.stringify(currentUser));

        // Update display
        updateProfileDisplay();
        updateUserInfo(currentUser);

        showToast('Profile updated successfully', 'success');

    } catch (error) {
        console.error('Error updating profile:', error);
        showToast(error.message || 'Error updating profile', 'error');
    }
}

// Handle password change form submission
async function handlePasswordChangeSubmit(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    
    if (!currentPassword || !newPassword || !confirmPassword) {
        showToast('Please fill in all password fields', 'error');
        return;
    }

    if (newPassword.length < 8) {
        showToast('New password must be at least 8 characters long', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('New passwords do not match', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('adminSessionToken');

        const response = await fetch(`${API_BASE_URL}/admin/change-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword
            })
        });

        const responseText = await response.text();

        if (!response.ok) {
            let errorData;
            try {
                errorData = JSON.parse(responseText);
            } catch (e) {
                errorData = { error: responseText };
            }

            // Show specific validation errors if available
            if (errorData.details && Array.isArray(errorData.details)) {
                const validationErrors = errorData.details.map(detail => detail.msg).join(', ');
                throw new Error(validationErrors);
            }

            throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
        }

        const result = JSON.parse(responseText);
        showToast('Password changed successfully', 'success');
        resetPasswordForm();

    } catch (error) {
        showToast(error.message || 'Error changing password', 'error');
    }
}

// Reset profile info form
function resetProfileInfoForm() {
    if (currentUser) {
        document.getElementById('profileFullName').value = currentUser.full_name || '';
        document.getElementById('profileEmailInput').value = currentUser.email || '';
    }
}

// Reset password form
function resetPasswordForm() {
    document.getElementById('passwordChangeForm').reset();
}

// Validate email
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Debug function for testing tab switching
function debugShowTab(tabName) {
    console.log(`=== DEBUG: Manually calling showTab("${tabName}") ===`);
    showTab(tabName);
    console.log(`=== END DEBUG ===`);
}

// Debug save function to identify the issue






