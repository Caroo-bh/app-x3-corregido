class BaseView {
    #element;

    constructor(element) {
        this.#element = element;
    }
    // Getter
    get element() {
        return this.#element;
    }
    // Setters
    show() {
        this.#element.style.display = 'block';
    }

    hide() {
        this.#element.style.display = 'none';
    }
}

class EventManager {
    static AVAILABLE_VIEW_NAME = 'available';
    static INSCRIBED_VIEW_NAME = 'inscribed';

    #isLoggedIn = false;
    #inscribedEventIDs = [];
    #domElements = {};
    #activeEventId = null;

    #eventData = [
        {
            id: "1",
            title: "Conferencia de Liderazgo Femenino",
            date: "20 de julio de 2025, 09:00",
            location: "Oficinas del Centenario",
            category: "Conferencia",
            capacity: "50/150",
            description: "Únete a un grupo de mujeres líderes inspiradoras para discutir el avance profesional y el empoderamiento."
        },
        {
            id: "2",
            title: "Taller de Programación Creativa",
            date: "1 de septiembre de 2025, 14:00",
            location: "Campus Universitario",
            category: "Taller",
            capacity: "40/50",
            description: "Aprende los fundamentos de la programación a través de ejercicios visuales y creativos con JavaScript. Ideal para principiantes que quieren una introducción divertida."
        },
        {
            id: "3",
            title: "Festival de Arte y Diseño Floral",
            date: "10 de agosto de 2025, 17:00",
            location: "Plaza Central",
            category: "Festival",
            capacity: "299/300",
            description: "Una tarde de exposición con los mejores diseñadores florales de la región. Música en vivo, comida y arte. Trae tu cámara y disfruta de los colores."
        },
        {
            id: "4",
            title: "Retiro de Bienestar y Yoga",
            date: "5 de octubre de 2025, 08:00",
            location: "Parque Néstor Martos",
            category: "Bienestar",
            capacity: "9/30",
            description: "Un retiro de un día para desconectar y recargar energías. Incluye sesiones de yoga, meditación y alimentación saludable. Se recomienda llevar colchoneta propia."
        }
    ];

    constructor() {
        this.#loadDOMElements();
        this.#setupEventListeners();
        this.updateUI();
    }

    // Getter para el estado de sesión
    get isLoggedIn() {
        return this.#isLoggedIn;
    }

    setLoggedIn(state, username = '') {
        this.#isLoggedIn = state;
        if (state) {
            this.#domElements.welcomeMessage.textContent = `Hola, ${username.split(' ')[0].toLowerCase()}`;
        }
    }

    #loadDOMElements() {
        const getById = (id) => document.getElementById(id);
        const getCardElements = (id) => document.querySelectorAll(`${id} > .event-card`);

        this.#domElements = {
            loginBtn: getById('iniciar-sesion-btn'),
            logoutBtn: getById('cerrar-sesion-btn'),
            availableEventsLink: getById('available-events-link'),
            misInscripcionesLink: getById('mis-inscripciones-link'),
            welcomeMessage: getById('welcome-message'),

            loginModal: new BaseView(getById('login-modal')),
            detailsModal: new BaseView(getById('details-modal')),
            availableView: new BaseView(getById('available-events-view')),
            inscribedView: new BaseView(getById('inscribed-events-view')),

            loginForm: getById('login-form'),
            modalClose: getById('login-modal').querySelector('.modal-close'),
            detailsModalClose: getById('details-modal').querySelector('.modal-close-details'),
            closeDetailsBtn: getById('close-details-btn'),
            cancelDetailsBtn: getById('cancel-details-btn'),
            viewTitle: getById('view-title'),
            inscribedEventsGrid: getById('inscribed-events-grid'),
            allAvailableCards: getCardElements('#available-events-grid')
        };

        // Referencias a los elementos dentro del modal de detalles para rellenarlos
        this.#domElements.detailTitle = getById('detail-title');
        this.#domElements.detailsDate = getById('details-date');
        this.#domElements.detailsLocation = getById('details-location');
        this.#domElements.detailsCategory = getById('details-category');
        this.#domElements.detailCapacity = getById('detail-capacity');
        this.#domElements.detailDescription = getById('detail-description');
    }

    #setupEventListeners() {
        const elements = this.#domElements;

        // Navegación
        elements.availableEventsLink.onclick = (e) => { e.preventDefault(); this.switchView(EventManager.AVAILABLE_VIEW_NAME); };
        elements.misInscripcionesLink.onclick = (e) => { e.preventDefault(); this.switchView(EventManager.INSCRIBED_VIEW_NAME); };

        // Modales de Login
        elements.loginBtn.onclick = () => { elements.loginModal.show(); };
        elements.modalClose.onclick = () => { elements.loginModal.hide(); };
        window.onclick = (event) => {
            if (event.target === elements.loginModal.element) { elements.loginModal.hide(); }
            if (event.target === elements.detailsModal.element) { elements.detailsModal.hide(); }
        };

        // Modales de Detalles
        elements.detailsModalClose.onclick = () => { elements.detailsModal.hide(); };
        elements.closeDetailsBtn.onclick = () => { elements.detailsModal.hide(); };
        elements.cancelDetailsBtn.onclick = () => { this.#handleModalCancelInscription(); };

        // Sesión
        elements.logoutBtn.onclick = () => {
            this.#inscribedEventIDs = [];
            this.setLoggedIn(false);
            this.updateUI();
        };

        elements.loginForm.onsubmit = (e) => {
            e.preventDefault();
            const usernameInput = document.getElementById('username').value;
            if (usernameInput) {
                this.setLoggedIn(true, usernameInput);
                elements.loginModal.hide();
                document.getElementById('username').value = '';
                document.getElementById('password').value = '';
                this.updateUI();
            }
        };

        // Lógica de Tarjetas
        this.#setupCardEventListeners(elements.allAvailableCards);
    }

    // Conecta la lógica de inscripción/login y detalles a los botones de las tarjetas
    #setupCardEventListeners(cards) {
        cards.forEach(card => {
            const loginButton = card.querySelector('.login-action');
            const detailsButton = card.querySelector('.details-button');
            const eventId = card.getAttribute('data-event-id');

            // Botón de Inscribirse/Inscrita
            loginButton.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!this.isLoggedIn) {
                    this.#domElements.loginModal.show();
                } else {
                    this.#handleInscription(card, eventId);
                }
            });

            // Botón de Ver Detalles (Abre el modal específico)
            detailsButton.addEventListener('click', (e) => {
                e.stopPropagation();
                this.showDetailsModal(eventId);
            });
        });
    }

    // Muestra el modal de detalles, cargando la información específica
    showDetailsModal(eventId) {
        this.#activeEventId = eventId;
        const event = this.#eventData.find(e => e.id === eventId);
        const elements = this.#domElements;

        if (!event) return;

        // Rellena la plantilla del modal
        elements.detailTitle.textContent = event.title;
        elements.detailsDate.textContent = event.date;
        elements.detailsLocation.textContent = event.location;
        elements.detailsCategory.textContent = event.category;
        elements.detailCapacity.textContent = event.capacity;
        elements.detailDescription.textContent = event.description;

        // Muestra u oculta el botón de cancelar inscripción basado en el estado
        const isEnrolled = this.#inscribedEventIDs.includes(eventId);
        elements.cancelDetailsBtn.style.display = isEnrolled ? 'block' : 'none';

        elements.detailsModal.show();
    }

    // Maneja la cancelación desde el modal de detalles
    #handleModalCancelInscription() {
        if (!this.#activeEventId) return;

        this.#inscribedEventIDs = this.#inscribedEventIDs.filter(id => id !== this.#activeEventId);

        // Encontrar el título para la alerta
        const event = this.#eventData.find(e => e.id === this.#activeEventId);
        const title = event ? event.title : 'un evento';

        alert(`Inscripción cancelada para: ${title}`);
        this.#domElements.detailsModal.hide();
        this.updateAvailableCardButton(this.#activeEventId, false);

        // Si estamos en la vista de inscripciones, forzamos la recarga para que desaparezca
        if (this.#domElements.inscribedView.element.style.display === 'block') {
            this.renderInscribedEvents();
        }
    }


    // Maneja la inscripción en la vista disponible
    #handleInscription(cardElement, eventId) {
        if (!this.#inscribedEventIDs.includes(eventId)) {
            this.#inscribedEventIDs.push(eventId);
            alert(`¡Inscripción exitosa en "${cardElement.querySelector('.card-title').textContent}"!`);
            this.updateAvailableCardButton(eventId, true);
        } else {
            alert("Ya estás inscrito/a.");
        }
    }

    updateUI() {
        const { loginBtn, logoutBtn, misInscripcionesLink, welcomeMessage, allAvailableCards } = this.#domElements;

        // Visibilidad de elementos de la Navbar
        if (this.isLoggedIn) {
            loginBtn.style.display = 'none';
            logoutBtn.style.display = 'block';
            misInscripcionesLink.style.display = 'block';
            welcomeMessage.style.display = 'block';
        } else {
            loginBtn.style.display = 'block';
            logoutBtn.style.display = 'none';
            misInscripcionesLink.style.display = 'none';
            welcomeMessage.style.display = 'none';
        }

        // Si se cierra sesión, siempre volvemos a eventos disponibles
        if (!this.isLoggedIn) {
            this.switchView(EventManager.AVAILABLE_VIEW_NAME);
        }

        // Actualiza el estado visual de todos los botones de tarjetas
        allAvailableCards.forEach(card => {
            const eventId = card.getAttribute('data-event-id');
            this.updateAvailableCardButton(eventId, this.#inscribedEventIDs.includes(eventId));
        });
    }

    switchView(viewName) {
        const { availableView, inscribedView, viewTitle, availableEventsLink, misInscripcionesLink } = this.#domElements;

        if (viewName === EventManager.AVAILABLE_VIEW_NAME) {
            availableView.show();
            inscribedView.hide();
            viewTitle.textContent = 'Eventos Disponibles';
            availableEventsLink.classList.add('active-link');
            misInscripcionesLink.classList.remove('active-link');
        } else if (viewName === EventManager.INSCRIBED_VIEW_NAME) {
            if (!this.isLoggedIn) return;

            availableView.hide();
            inscribedView.show();
            viewTitle.textContent = 'Mis Inscripciones';
            availableEventsLink.classList.remove('active-link');
            misInscripcionesLink.classList.add('active-link');
            this.renderInscribedEvents();
        }
    }

    updateAvailableCardButton(eventId, isEnrolled) {
        const card = document.querySelector(`.event-card[data-event-id="${eventId}"]`);
        if (!card) return;

        const button = card.querySelector('.login-action');
        if (isEnrolled) {
            button.textContent = 'Inscrita';
            button.classList.remove('secondary-button');
            button.classList.add('inscribed-button');
        } else {
            button.textContent = 'Inscribirse';
            button.classList.remove('inscribed-button');
            button.classList.add('secondary-button');
        }
    }

    // Renderiza los eventos inscritos en la vista "Mis Inscripciones"
    renderInscribedEvents() {
        const { inscribedEventsGrid, allAvailableCards } = this.#domElements;
        inscribedEventsGrid.innerHTML = '';

        if (this.#inscribedEventIDs.length === 0) {
            inscribedEventsGrid.innerHTML = '<p style="text-align: center; margin-top: 30px; font-size: 1.2rem; color: #666;">No tienes eventos inscritos.</p>';
            return;
        }

        allAvailableCards.forEach(card => {
            const eventId = card.getAttribute('data-event-id');

            if (this.#inscribedEventIDs.includes(eventId)) {
                const inscribedCard = card.cloneNode(true);

                // Configura el botón de Cancelar Inscripción
                const actionButton = inscribedCard.querySelector('.login-action');
                actionButton.textContent = 'Cancelar Inscripción';
                actionButton.classList.remove('secondary-button');
                actionButton.classList.add('inscribed-button');

                actionButton.onclick = (e) => {
                    e.stopPropagation();
                    this.#inscribedEventIDs = this.#inscribedEventIDs.filter(id => id !== eventId);
                    alert(`Inscripción cancelada para: ${inscribedCard.querySelector('.card-title').textContent}`);

                    this.renderInscribedEvents();
                    this.updateAvailableCardButton(eventId, false);
                };

                // Configura el botón Ver Detalles en la tarjeta inscrita
                const detailsButton = inscribedCard.querySelector('.details-button');
                detailsButton.onclick = (e) => {
                    e.stopPropagation();
                    this.showDetailsModal(eventId);
                };

                inscribedEventsGrid.appendChild(inscribedCard);
            }
        });
    }
}

// Inicialización de la Aplicación
document.addEventListener('DOMContentLoaded', () => {
    new EventManager();
});