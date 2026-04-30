// Clase para la Tarea
class Tarea {
    constructor(id, titulo, descripcion = '', prioridad = 'media', fechaVencimiento = null) {
        this.id = id || Date.now();
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.prioridad = prioridad;
        this.fechaVencimiento = fechaVencimiento;
        this.completada = false;
        this.fechaCreacion = new Date().toISOString();
    }
}

// Gestor del Dashboard
class GestorTareas {
    constructor() {
        this.tareas = [];
        this.tareasFiltradas = [];
        this.filtroActual = 'todas';
        this.busquedaActual = '';
        this.editandoId = null;
        this.charts = {};
        
        this.elementos = {
            taskForm: document.getElementById('taskForm'),
            taskTitle: document.getElementById('taskTitle'),
            taskDescription: document.getElementById('taskDescription'),
            taskPriority: document.getElementById('taskPriority'),
            taskDueDate: document.getElementById('taskDueDate'),
            submitBtn: document.getElementById('submitBtn'),
            resetBtn: document.getElementById('resetBtn'),
            cancelBtn: document.getElementById('cancelBtn'),
            editingTaskId: document.getElementById('editingTaskId'),
            tasksList: document.getElementById('tasksList'),
            searchInput: document.getElementById('searchInput'),
            filterBtns: document.querySelectorAll('.filter-btn'),
            toggleForm: document.getElementById('toggleForm'),
            formContainer: document.getElementById('formContainer'),
            clearAllBtn: document.getElementById('clearAllBtn'),
            confirmModal: document.getElementById('confirmModal'),
            confirmBtn: document.getElementById('confirmBtn'),
            cancelModalBtn: document.getElementById('cancelModalBtn'),
            totalTasks: document.getElementById('totalTasks'),
            completedTasks: document.getElementById('completedTasks'),
            activeTasks: document.getElementById('activeTasks'),
            highPriorityTasks: document.getElementById('highPriorityTasks'),
            completionPercentage: document.getElementById('completionPercentage'),
            completionFill: document.getElementById('completionFill')
        };

        this.init();
    }

    init() {
        this.cargarTareas();
        this.configurarEventos();
        this.renderizarTareas();
        this.actualizarEstadisticas();
        this.inicializarGraficos();
    }

    configurarEventos() {
        // Formulario
        this.elementos.taskForm.addEventListener('submit', (e) => this.agregarOEditarTarea(e));
        this.elementos.resetBtn.addEventListener('click', () => this.limpiarFormulario());
        this.elementos.cancelBtn.addEventListener('click', () => this.cancelarEdicion());

        // Búsqueda y filtros
        this.elementos.searchInput.addEventListener('input', (e) => this.buscar(e.target.value));
        this.elementos.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => this.aplicarFiltro(btn.dataset.filter, btn));
        });

        // Otros
        this.elementos.toggleForm.addEventListener('click', () => this.toggleFormulario());
        this.elementos.clearAllBtn.addEventListener('click', () => this.mostrarConfirmacion('eliminar-todo'));
        this.elementos.confirmBtn.addEventListener('click', () => this.ejecutarAccion());
        this.elementos.cancelModalBtn.addEventListener('click', () => this.cerrarModal());
    }

    // CRUD Operaciones
    agregarOEditarTarea(e) {
        e.preventDefault();

        const titulo = this.elementos.taskTitle.value.trim();
        const descripcion = this.elementos.taskDescription.value.trim();
        const prioridad = this.elementos.taskPriority.value;
        const fechaVencimiento = this.elementos.taskDueDate.value;

        if (!titulo) {
            alert('Por favor ingresa un título para la tarea');
            return;
        }

        if (this.editandoId) {
            // Editar tarea existente
            const tarea = this.tareas.find(t => t.id == this.editandoId);
            if (tarea) {
                tarea.titulo = titulo;
                tarea.descripcion = descripcion;
                tarea.prioridad = prioridad;
                tarea.fechaVencimiento = fechaVencimiento;
            }
            this.cancelarEdicion();
        } else {
            // Crear nueva tarea
            const nuevaTarea = new Tarea(null, titulo, descripcion, prioridad, fechaVencimiento);
            this.tareas.push(nuevaTarea);
        }

        this.guardarTareas();
        this.limpiarFormulario();
        this.renderizarTareas();
        this.actualizarEstadisticas();
    }

    editarTarea(id) {
        const tarea = this.tareas.find(t => t.id == id);
        if (!tarea) return;

        this.elementos.taskTitle.value = tarea.titulo;
        this.elementos.taskDescription.value = tarea.descripcion;
        this.elementos.taskPriority.value = tarea.prioridad;
        this.elementos.taskDueDate.value = tarea.fechaVencimiento || '';
        this.editandoId = id;

        this.elementos.submitBtn.textContent = '✏️ Actualizar Tarea';
        this.elementos.cancelBtn.style.display = 'inline-flex';
        this.elementos.resetBtn.style.display = 'none';
        this.elementos.editingTaskId.value = id;

        this.elementos.taskTitle.focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    eliminarTarea(id) {
        this.mostrarConfirmacion('eliminar', id);
    }

    completarTarea(id) {
        const tarea = this.tareas.find(t => t.id == id);
        if (tarea) {
            tarea.completada = !tarea.completada;
            this.guardarTareas();
            this.renderizarTareas();
            this.actualizarEstadisticas();
        }
    }

    cancelarEdicion() {
        this.editandoId = null;
        this.elementos.submitBtn.textContent = 'Crear Tarea';
        this.elementos.cancelBtn.style.display = 'none';
        this.elementos.resetBtn.style.display = 'inline-flex';
        this.limpiarFormulario();
    }

    limpiarFormulario() {
        this.elementos.taskForm.reset();
        this.elementos.taskPriority.value = 'media';
    }

    // Almacenamiento Local
    guardarTareas() {
        localStorage.setItem('tareas', JSON.stringify(this.tareas));
    }

    cargarTareas() {
        const tareasGuardadas = localStorage.getItem('tareas');
        if (tareasGuardadas) {
            const datos = JSON.parse(tareasGuardadas);
            this.tareas = datos.map(t => {
                const tarea = new Tarea(t.id, t.titulo, t.descripcion, t.prioridad, t.fechaVencimiento);
                tarea.completada = t.completada;
                tarea.fechaCreacion = t.fechaCreacion;
                return tarea;
            });
        }
    }

    // Búsqueda y Filtrado
    buscar(texto) {
        this.busquedaActual = texto.toLowerCase();
        this.aplicarFiltrosYBusqueda();
    }

    aplicarFiltro(filtro, elemento) {
        this.filtroActual = filtro;
        this.elementos.filterBtns.forEach(btn => btn.classList.remove('active'));
        elemento.classList.add('active');
        this.aplicarFiltrosYBusqueda();
    }

    aplicarFiltrosYBusqueda() {
        this.tareasFiltradas = this.tareas.filter(tarea => {
            // Filtro de estado/prioridad
            let cumpleFiltro = true;
            if (this.filtroActual === 'completadas') {
                cumpleFiltro = tarea.completada;
            } else if (this.filtroActual === 'activas') {
                cumpleFiltro = !tarea.completada;
            } else if (['alta', 'media', 'baja'].includes(this.filtroActual)) {
                cumpleFiltro = tarea.prioridad === this.filtroActual;
            }

            // Búsqueda de texto
            const cumpleBusqueda = 
                tarea.titulo.toLowerCase().includes(this.busquedaActual) ||
                tarea.descripcion.toLowerCase().includes(this.busquedaActual);

            return cumpleFiltro && cumpleBusqueda;
        });

        this.renderizarTareas();
    }

    toggleFormulario() {
        this.elementos.formContainer.classList.toggle('hidden');
        this.elementos.toggleForm.textContent = 
            this.elementos.formContainer.classList.contains('hidden') ? '✕' : '✕';
    }

    // Renderización
    renderizarTareas() {
        const container = this.elementos.tasksList;

        if (this.tareasFiltradas.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No hay tareas que coincidan con tu búsqueda</p></div>';
            return;
        }

        container.innerHTML = this.tareasFiltradas.map(tarea => this.crearElementoTarea(tarea)).join('');

        // Agregar eventos a los botones
        container.querySelectorAll('.btn-complete').forEach(btn => {
            btn.addEventListener('click', () => this.completarTarea(parseInt(btn.dataset.id)));
        });

        container.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => this.editarTarea(parseInt(btn.dataset.id)));
        });

        container.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => this.eliminarTarea(parseInt(btn.dataset.id)));
        });
    }

    crearElementoTarea(tarea) {
        const prioridadEmoji = {
            'alta': '🔴',
            'media': '🟡',
            'baja': '🟢'
        };

        const fechaFormato = tarea.fechaVencimiento 
            ? new Date(tarea.fechaVencimiento).toLocaleDateString('es-ES')
            : '';

        return `
            <div class="task-item priority-${tarea.prioridad} ${tarea.completada ? 'completed' : ''}">
                <input type="checkbox" class="task-checkbox" ${tarea.completada ? 'checked' : ''} 
                       data-id="${tarea.id}">
                <div class="task-content">
                    <div class="task-title">${this.escaparHTML(tarea.titulo)}</div>
                    ${tarea.descripcion ? `<div class="task-description">${this.escaparHTML(tarea.descripcion)}</div>` : ''}
                    <div class="task-meta">
                        <span class="task-priority ${tarea.prioridad}">
                            ${prioridadEmoji[tarea.prioridad]} ${this.capitalizarPrioridad(tarea.prioridad)}
                        </span>
                        ${tarea.fechaVencimiento ? `
                            <span class="task-date">
                                📅 ${fechaFormato}
                            </span>
                        ` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-complete btn-small" data-id="${tarea.id}" title="Marcar como completada">
                        ✓
                    </button>
                    <button class="btn btn-edit btn-small" data-id="${tarea.id}" title="Editar tarea">
                        ✏️
                    </button>
                    <button class="btn btn-delete btn-small" data-id="${tarea.id}" title="Eliminar tarea">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }

    // Estadísticas
    actualizarEstadisticas() {
        const total = this.tareas.length;
        const completadas = this.tareas.filter(t => t.completada).length;
        const activas = total - completadas;
        const altaPrioridad = this.tareas.filter(t => t.prioridad === 'alta' && !t.completada).length;
        const porcentaje = total > 0 ? Math.round((completadas / total) * 100) : 0;

        this.elementos.totalTasks.textContent = total;
        this.elementos.completedTasks.textContent = completadas;
        this.elementos.activeTasks.textContent = activas;
        this.elementos.highPriorityTasks.textContent = altaPrioridad;
        this.elementos.completionPercentage.textContent = porcentaje;
        this.elementos.completionFill.style.width = porcentaje + '%';

        this.actualizarGraficos();
    }

    // Gráficos
    inicializarGraficos() {
        this.crearGraficoProgreso();
        this.crearGraficoPrioridades();
        this.crearGraficoEstado();
    }

    actualizarGraficos() {
        this.crearGraficoProgreso();
        this.crearGraficoPrioridades();
        this.crearGraficoEstado();
    }

    crearGraficoProgreso() {
        const ctx = document.getElementById('progressChart').getContext('2d');
        const completadas = this.tareas.filter(t => t.completada).length;
        const pendientes = this.tareas.filter(t => !t.completada).length;

        if (this.charts.progress) {
            this.charts.progress.destroy();
        }

        this.charts.progress = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Completadas', 'Pendientes'],
                datasets: [{
                    data: [completadas, pendientes],
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderColor: ['#059669', '#dc2626'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { padding: 15, font: { size: 12 } }
                    }
                }
            }
        });
    }

    crearGraficoPrioridades() {
        const ctx = document.getElementById('priorityChart').getContext('2d');
        const alta = this.tareas.filter(t => t.prioridad === 'alta').length;
        const media = this.tareas.filter(t => t.prioridad === 'media').length;
        const baja = this.tareas.filter(t => t.prioridad === 'baja').length;

        if (this.charts.priority) {
            this.charts.priority.destroy();
        }

        this.charts.priority = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Alta', 'Media', 'Baja'],
                datasets: [{
                    label: 'Cantidad',
                    data: [alta, media, baja],
                    backgroundColor: ['#ef4444', '#f59e0b', '#10b981'],
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { beginAtZero: true, ticks: { stepSize: 1 } }
                }
            }
        });
    }

    crearGraficoEstado() {
        const ctx = document.getElementById('statusChart').getContext('2d');
        const completadas = this.tareas.filter(t => t.completada).length;
        const activas = this.tareas.filter(t => !t.completada).length;

        if (this.charts.status) {
            this.charts.status.destroy();
        }

        this.charts.status = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Completadas', 'Activas'],
                datasets: [{
                    data: [completadas, activas],
                    backgroundColor: ['#10b981', '#06b6d4'],
                    borderColor: ['#059669', '#0891b2'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { padding: 15, font: { size: 12 } }
                    }
                }
            }
        });
    }

    // Modal y Confirmaciones
    mostrarConfirmacion(accion, id = null) {
        this.accionConfirmacion = accion;
        this.idSeleccionado = id;

        const modal = document.getElementById('confirmModal');
        const titulo = document.getElementById('modalTitle');
        const mensaje = document.getElementById('modalMessage');

        if (accion === 'eliminar') {
            titulo.textContent = '¿Eliminar tarea?';
            mensaje.textContent = 'Esta acción no se puede deshacer. ¿Estás seguro de que deseas eliminar esta tarea?';
        } else if (accion === 'eliminar-todo') {
            titulo.textContent = '¿Eliminar todas las tareas?';
            mensaje.textContent = 'Esto eliminará permanentemente todas tus tareas. ¿Estás completamente seguro?';
        }

        modal.classList.add('active');
    }

    cerrarModal() {
        document.getElementById('confirmModal').classList.remove('active');
    }

    ejecutarAccion() {
        if (this.accionConfirmacion === 'eliminar') {
            this.tareas = this.tareas.filter(t => t.id != this.idSeleccionado);
            this.guardarTareas();
            this.renderizarTareas();
            this.actualizarEstadisticas();
        } else if (this.accionConfirmacion === 'eliminar-todo') {
            this.tareas = [];
            this.guardarTareas();
            this.renderizarTareas();
            this.actualizarEstadisticas();
        }
        this.cerrarModal();
    }

    // Utilidades
    capitalizarPrioridad(prioridad) {
        return prioridad.charAt(0).toUpperCase() + prioridad.slice(1);
    }

    escaparHTML(texto) {
        const div = document.createElement('div');
        div.textContent = texto;
        return div.innerHTML;
    }
}

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
    new GestorTareas();
});
