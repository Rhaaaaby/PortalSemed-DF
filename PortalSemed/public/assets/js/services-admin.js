const SERVICES_ADMIN_API = `${window.location.origin}/api`;
let servicesAdminCsrfToken = '';
let servicesAdminNavigation = [];
let servicesAdminNavigationSaving = false;

function showServicesAdminMessage(message, type = 'success') {
    window.portalNotify(message, type);
}

async function servicesAdminRequest(endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.method && options.method !== 'GET') {
        headers.set('X-CSRF-Token', servicesAdminCsrfToken);
    }
    if (options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${SERVICES_ADMIN_API}/${endpoint}`, {
        ...options,
        headers,
        credentials: 'same-origin',
    });
    const responseText = await response.text();
    let payload;
    try {
        payload = JSON.parse(responseText);
    } catch {
        throw new Error(`O servidor retornou uma resposta inválida (HTTP ${response.status}).`);
    }

    if (response.status === 401) {
        window.location.href = '/login.html';
    }
    if (!response.ok) {
        throw new Error(payload.erro || 'Não foi possível concluir a operação.');
    }
    return payload;
}

function createServiceEditor(service) {
    const row = document.createElement('article');
    row.className = 'portal-admin-service-row';

    const details = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = `${service.icon} ${service.title}`;
    const description = document.createElement('p');
    description.textContent = service.is_public ? 'Publicado' : 'Oculto';
    details.append(title, description);

    const controls = document.createElement('div');
    controls.className = 'portal-admin-service-editor';

    const fields = [
        ['title', 'Nome', service.title, 100],
        ['description', 'Descrição', service.description, 300],
        ['icon', 'Ícone', service.icon, 16],
        ['href', 'Link', service.href, 255],
    ];
    const inputs = {};
    for (const [name, label, value, maxLength] of fields) {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = value;
        input.maxLength = maxLength;
        input.setAttribute('aria-label', `${label} de ${service.title}`);
        if (name === 'title' || name === 'description') input.required = true;
        inputs[name] = input;
        controls.appendChild(input);
    }

    const saveButton = document.createElement('button');
    saveButton.type = 'button';
    saveButton.className = 'portal-admin-button';
    saveButton.textContent = 'Salvar alterações';
    saveButton.addEventListener('click', async () => {
        saveButton.disabled = true;
        try {
            await servicesAdminRequest(`portal/services/${encodeURIComponent(service.slug)}`, {
                method: 'PATCH',
                body: JSON.stringify({
                    title: inputs.title.value,
                    description: inputs.description.value,
                    icon: inputs.icon.value,
                    href: inputs.href.value,
                    is_public: service.is_public,
                }),
            });
            await loadManageableServices();
            showServicesAdminMessage('Serviço atualizado.');
        } catch (error) {
            saveButton.disabled = false;
            showServicesAdminMessage(error.message, 'error');
        }
    });

    const visibilityButton = document.createElement('button');
    visibilityButton.type = 'button';
    visibilityButton.className = service.is_public
        ? 'portal-admin-button portal-admin-button-danger'
        : 'portal-admin-button';
    visibilityButton.textContent = service.is_public ? 'Ocultar' : 'Exibir';
    visibilityButton.setAttribute('aria-pressed', String(service.is_public));
    visibilityButton.addEventListener('click', async () => {
        visibilityButton.disabled = true;
        try {
            await servicesAdminRequest(`portal/services/${encodeURIComponent(service.slug)}`, {
                method: 'PATCH',
                body: JSON.stringify({ is_public: !service.is_public }),
            });
            await loadManageableServices();
            showServicesAdminMessage('Visibilidade do serviço atualizada.');
        } catch (error) {
            visibilityButton.disabled = false;
            showServicesAdminMessage(error.message, 'error');
        }
    });

    controls.append(saveButton, visibilityButton);
    row.append(details, controls);
    return row;
}

async function loadManageableServices() {
    const payload = await servicesAdminRequest('portal/services');
    document.getElementById('services-admin-list').replaceChildren(
        ...payload.services.map(createServiceEditor)
    );
}

function renderNavigationLinks() {
    const list = document.getElementById('navigation-admin-list');
    list.replaceChildren(...servicesAdminNavigation.map((link, index) => {
        const row = document.createElement('article');
        row.className = 'portal-admin-service-row';

        const fields = document.createElement('div');
        fields.className = 'institutional-editor-fields';

        const location = document.createElement('select');
        location.setAttribute('aria-label', 'Local do link');
        for (const [value, label] of [['header', 'Cabeçalho'], ['footer', 'Rodapé']]) {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = label;
            location.appendChild(option);
        }
        location.value = link.location;
        location.addEventListener('change', () => { link.location = location.value; });

        const label = document.createElement('input');
        label.value = link.label;
        label.maxLength = 80;
        label.setAttribute('aria-label', 'Nome do link');
        label.addEventListener('input', () => { link.label = label.value; });

        const href = document.createElement('input');
        href.value = link.href;
        href.maxLength = 255;
        href.setAttribute('aria-label', 'Endereço do link');
        href.addEventListener('input', () => { link.href = href.value; });

        fields.append(location, label, href);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'portal-admin-button portal-admin-button-danger';
        remove.textContent = 'Remover';
        remove.addEventListener('click', async () => {
            const previousLinks = servicesAdminNavigation.map(item => ({ ...item }));
            servicesAdminNavigation.splice(index, 1);
            renderNavigationLinks();
            await persistNavigationLinks(previousLinks, 'Link removido.');
        });

        row.append(fields, remove);
        return row;
    }));
}

async function persistNavigationLinks(previousLinks, successMessage) {
    if (servicesAdminNavigationSaving) return false;

    servicesAdminNavigationSaving = true;
    const section = document.getElementById('navigation-admin-section');
    section.querySelectorAll('button').forEach(button => { button.disabled = true; });
    try {
        await servicesAdminRequest('admin/portal/navigation', {
            method: 'PUT',
            body: JSON.stringify({ links: servicesAdminNavigation }),
        });
        window.renderPortalNavigation?.(servicesAdminNavigation);
        showServicesAdminMessage(successMessage);
        return true;
    } catch (error) {
        if (previousLinks) {
            servicesAdminNavigation = previousLinks;
            renderNavigationLinks();
        }
        showServicesAdminMessage(error.message, 'error');
        return false;
    } finally {
        servicesAdminNavigationSaving = false;
        section.querySelectorAll('button').forEach(button => { button.disabled = false; });
    }
}

async function loadManageableNavigation(canManageNavigation) {
    const section = document.getElementById('navigation-admin-section');
    if (!canManageNavigation) {
        section.hidden = true;
        return;
    }

    section.hidden = false;
    const content = await servicesAdminRequest('portal');
    servicesAdminNavigation = content.navigation.map(link => ({
        location: link.location,
        label: link.label,
        href: link.href,
    }));
    renderNavigationLinks();
}

window.addEventListener('DOMContentLoaded', async () => {
    try {
        const sessionResponse = await fetch(`${SERVICES_ADMIN_API}/auth/me`, {
            credentials: 'same-origin',
        });
        const session = await sessionResponse.json();
        if (!sessionResponse.ok || !session.user ||
            !['admin', 'funcionario'].includes(session.user.role)) {
            window.location.href = '/login.html';
            return;
        }

        servicesAdminCsrfToken = session.csrf_token;
        document.getElementById('services-admin-back').href =
            session.user.role === 'admin' ? '/perfil-admin.html' : '/perfil-funcionario.html';
        const featureAccess = await servicesAdminRequest('portal/permissions');
        const isAdmin = session.user.role === 'admin';
        const canManageServices = isAdmin || featureAccess.permissions.services_manage;
        const canManageNavigation = isAdmin || featureAccess.permissions.navigation_manage;
        if (canManageServices) {
            document.getElementById('services-admin-create-section').hidden = false;
            document.getElementById('services-admin-list-section').hidden = false;
            await loadManageableServices();
        }
        await loadManageableNavigation(canManageNavigation);
        if (!canManageServices && !canManageNavigation) {
            showServicesAdminMessage('Seu perfil não tem permissão para gerenciar serviços ou links.', 'error');
        }
    } catch (error) {
        showServicesAdminMessage(error.message, 'error');
    }

    document.getElementById('create-service-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        try {
            await servicesAdminRequest('portal/services', {
                method: 'POST',
                body: JSON.stringify(data),
            });
            form.reset();
            form.elements.namedItem('icon').value = '🔗';
            await loadManageableServices();
            showServicesAdminMessage('Serviço criado e publicado nas páginas Início e Serviços.');
        } catch (error) {
            showServicesAdminMessage(error.message, 'error');
        }
    });

    document.getElementById('navigation-admin-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const previousLinks = servicesAdminNavigation.map(item => ({ ...item }));
        servicesAdminNavigation.push(Object.fromEntries(new FormData(form)));
        renderNavigationLinks();
        const saved = await persistNavigationLinks(previousLinks, 'Link adicionado.');
        if (saved) form.reset();
    });

    document.getElementById('navigation-admin-save').addEventListener('click', async event => {
        await persistNavigationLinks(null, 'Links do cabeçalho e rodapé salvos.');
    });
});
