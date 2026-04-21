const API_URL = '/api/todo';

// Elements
const todoForm = document.getElementById('todoForm');
const todoList = document.getElementById('todoList');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const filterBtns = document.querySelectorAll('.filter-btn');
const fileInput = document.getElementById('file');
const fileNameDisplay = document.getElementById('file-name-display');

// Modal Elements
const modal = document.getElementById('imageModal');
const modalImg = document.getElementById('modalImg');
const closeModal = document.getElementsByClassName('close-modal')[0];

let currentFilter = 'All';
let isEditing = false;
let allTodos = [];

// Event Listeners
document.addEventListener('DOMContentLoaded', fetchTodos);
todoForm.addEventListener('submit', handleFormSubmit);
cancelBtn.addEventListener('click', resetForm);
fileInput.addEventListener('change', updateFileName);

filterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        filterBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentFilter = e.target.dataset.filter;
        renderTodos(allTodos);
    });
});

closeModal.onclick = function() {
    modal.style.display = "none";
}

window.onclick = function(event) {
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

// Update file drag/drop UI
const fileUploadWrapper = document.querySelector('.file-upload-wrapper');
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
  fileUploadWrapper.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
  fileUploadWrapper.addEventListener(eventName, () => fileUploadWrapper.classList.add('dragover'), false);
});

['dragleave', 'drop'].forEach(eventName => {
  fileUploadWrapper.addEventListener(eventName, () => fileUploadWrapper.classList.remove('dragover'), false);
});

fileUploadWrapper.addEventListener('drop', (e) => {
  let dt = e.dataTransfer;
  let files = dt.files;
  if(files.length) {
    fileInput.files = files;
    updateFileName();
  }
}, false);

function updateFileName() {
    if (fileInput.files.length > 0) {
        fileNameDisplay.textContent = fileInput.files[0].name;
    } else {
        fileNameDisplay.textContent = 'Drop a file here or click to upload';
    }
}

// API Interactions
async function fetchTodos() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Failed to fetch');
        allTodos = await response.json();
        renderTodos(allTodos);
    } catch (error) {
        console.error('Error:', error);
        todoList.innerHTML = `<div class="empty-state">Error loading tasks: ${error.message}</div>`;
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', document.getElementById('title').value);
    formData.append('description', document.getElementById('description').value);
    
    if (fileInput.files.length > 0) {
        formData.append('file', fileInput.files[0]);
    }

    const taskId = document.getElementById('taskId').value;
    
    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

        let response;
        if (isEditing && taskId) {
            response = await fetch(`${API_URL}/${taskId}`, {
                method: 'PUT',
                body: formData
            });
        } else {
            response = await fetch(API_URL, {
                method: 'POST',
                body: formData
            });
        }

        if (!response.ok) throw new Error('Failed to save task');
        
        await fetchTodos();
        resetForm();
    } catch (error) {
        console.error('Error saving task:', error);
        alert('Error saving task. Please try again.');
    } finally {
        submitBtn.disabled = false;
        resetBtnState();
    }
}

async function toggleStatus(id, currentStatus) {
    try {
        const newStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        if (!response.ok) throw new Error('Failed to update status');
        fetchTodos();
    } catch (error) {
        console.error('Error:', error);
    }
}

async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to delete task');
        fetchTodos();
    } catch (error) {
        console.error('Error:', error);
    }
}

function startEdit(todoStr) {
    const todo = JSON.parse(decodeURIComponent(todoStr));
    
    isEditing = true;
    document.getElementById('taskId').value = todo._id;
    document.getElementById('title').value = todo.title;
    document.getElementById('description').value = todo.description || '';
    
    formTitle.textContent = 'Edit Task';
    submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Update Task';
    cancelBtn.classList.remove('hidden');
    submitBtn.classList.replace('primary-btn', 'secondary-btn');
    submitBtn.style.background = '#3b82f6';
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
    todoForm.reset();
    isEditing = false;
    document.getElementById('taskId').value = '';
    updateFileName();
    resetBtnState();
}

function resetBtnState() {
    formTitle.textContent = 'Create New Task';
    submitBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add Task';
    cancelBtn.classList.add('hidden');
    submitBtn.classList.replace('secondary-btn', 'primary-btn');
    submitBtn.style.background = '';
}

// Rendering
function renderTodos(todos) {
    if (todos.length === 0) {
        todoList.innerHTML = `<div class="empty-state">No tasks found. Add a new task above!</div>`;
        return;
    }

    let filteredTodos = todos;
    if (currentFilter !== 'All') {
        filteredTodos = todos.filter(t => t.status === currentFilter);
    }

    if (filteredTodos.length === 0) {
        todoList.innerHTML = `<div class="empty-state">No ${currentFilter.toLowerCase()} tasks found.</div>`;
        return;
    }

    todoList.innerHTML = filteredTodos.map(todo => {
        const date = new Date(todo.createdAt).toLocaleDateString();
        const isComplete = todo.status === 'Completed';
        const fileExt = todo.file ? todo.file.split('.').pop().toLowerCase() : '';
        const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExt);
        
        // Encode object to pass to onclick
        const todoStr = encodeURIComponent(JSON.stringify(todo));

        let fileHtml = '';
        if (todo.file) {
            if (isImage) {
                fileHtml = `
                <div class="todo-file">
                    <div class="file-preview" onclick="openModal('${todo.file}')">
                        <i class="fa-regular fa-image"></i>
                        <span>View Attached Image</span>
                    </div>
                </div>`;
            } else {
                fileHtml = `
                <div class="todo-file">
                    <a href="${todo.file}" target="_blank" class="file-preview" style="text-decoration:none;">
                        <i class="fa-solid fa-file"></i>
                        <span>View Attached File</span>
                    </a>
                </div>`;
            }
        }

        return `
        <div class="todo-item ${isComplete ? 'completed' : ''}">
            <div class="todo-header">
                <div>
                    <h3 class="todo-title">${escapeHTML(todo.title)}</h3>
                    <span class="todo-date">${date}</span>
                </div>
                <span class="status-badge status-${todo.status.toLowerCase()}">${todo.status}</span>
            </div>
            
            ${todo.description ? `<p class="todo-desc">${escapeHTML(todo.description)}</p>` : ''}
            
            ${fileHtml}
            
            <div class="todo-actions">
                <button class="action-btn complete-btn" onclick="toggleStatus('${todo._id}', '${todo.status}')" title="${isComplete ? 'Mark Pending' : 'Mark Complete'}">
                    <i class="fa-solid ${isComplete ? 'fa-rotate-left' : 'fa-check'}"></i>
                </button>
                <button class="action-btn edit-btn" onclick="startEdit('${todoStr}')" title="Edit">
                    <i class="fa-regular fa-pen-to-square"></i>
                </button>
                <button class="action-btn delete-btn" onclick="deleteTask('${todo._id}')" title="Delete">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
        </div>
        `;
    }).join('');
}

function openModal(imgSrc) {
    modal.style.display = "block";
    modalImg.src = imgSrc;
}

// Basic HTML sanitization to prevent XSS
function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
