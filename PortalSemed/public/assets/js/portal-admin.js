const PORTAL_ADMIN_API = `${window.location.origin}/api`;
let portalAdminCsrfToken = '';
let portalAdminIsAdmin = false;

function showPortalAdminMessage(message, type = 'success') {
    window.portalNotify(message, type);
}

async function portalAdminRequest(endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.method && options.method !== 'GET') {
        headers.set('X-CSRF-Token', portalAdminCsrfToken);
    }

    if (options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${PORTAL_ADMIN_API}/${endpoint}`, {
        ...options,
        headers,
        credentials: 'same-origin',
    });

    const responseText = await response.text();
    let payload;
    try {
        payload = JSON.parse(responseText);
    } catch {
        throw new Error(`O servidor retornou uma resposta inválida (HTTP ${response.status}). Consulte os logs.`);
    }

    if (response.status === 401) {
        window.location.href = '/login.html';
    }
    if (!response.ok) {
        throw new Error(payload.erro || 'Não foi possível concluir a operação.');
    }

    return payload;
}

function applyPortalAdminSettings(settings) {
    const form = document.getElementById('theme-form');
    const socialForm = document.getElementById('social-form');
    const contactForm = document.getElementById('contact-form');
    for (const [field, value] of Object.entries(settings)) {
        const input = form.elements.namedItem(field);
        if (input) input.value = value;
        const socialInput = socialForm.elements.namedItem(field);
        if (socialInput) socialInput.value = value;
        const contactInput = contactForm.elements.namedItem(field);
        if (contactInput) contactInput.value = value;
    }

    const root = document.documentElement;
    root.style.setProperty('--primary-color', settings.primary_color);
    root.style.setProperty('--accent-color', settings.accent_color);
    root.style.setProperty('--background-color', settings.background_color);
    root.style.setProperty('--text-dark', settings.text_color);
}

function makeAdminCarouselCard(item) {
    const card = document.createElement('article');
    card.className = 'portal-admin-carousel-card';

    const image = document.createElement('img');
    image.src = item.image_path;
    image.alt = item.alt_text;
    card.appendChild(image);

    if (item.caption) {
        const caption = document.createElement('p');
        caption.textContent = item.caption;
        card.appendChild(caption);
    }

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'portal-admin-button portal-admin-button-danger';
    remove.textContent = 'Remover imagem';
    remove.addEventListener('click', async () => {
        if (!window.confirm('Remover esta imagem do carrossel público?')) return;

        try {
            await portalAdminRequest(`admin/portal/carousel/${item.id}`, { method: 'DELETE' });
            await loadPortalAdminContent();
            showPortalAdminMessage('Imagem removida do carrossel.');
        } catch (error) {
            showPortalAdminMessage(error.message, 'error');
        }
    });
    card.appendChild(remove);
    return card;
}

async function loadPortalAdminContent() {
    const content = await portalAdminRequest('admin/portal');
    applyPortalAdminSettings(content.settings);
    document.querySelectorAll('[data-permission]').forEach(section => {
        section.hidden = !portalAdminIsAdmin && !content.permissions[section.dataset.permission];
    });
    document.querySelectorAll('[data-permission-any]').forEach(section => {
        const features = section.dataset.permissionAny.split(',');
        section.hidden = !portalAdminIsAdmin && !features.some(feature => content.permissions[feature]);
    });
    document.getElementById('portal-admin-carousel').replaceChildren(
        ...content.carousel.map(makeAdminCarouselCard)
    );
}

window.addEventListener('DOMContentLoaded', async () => {
    try {
        const sessionResponse = await fetch(`${PORTAL_ADMIN_API}/auth/me`, {
            credentials: 'same-origin',
        });
        const session = await sessionResponse.json();
        if (!sessionResponse.ok || !session.user ||
            !['admin', 'funcionario'].includes(session.user.role)) {
            window.location.href = '/login.html';
            return;
        }
        portalAdminIsAdmin = session.user.role === 'admin';
        if (!portalAdminIsAdmin) {
            document.getElementById('portal-admin-back').href = '/perfil-funcionario.html';
            document.querySelectorAll('[data-admin-only]').forEach(section => { section.hidden = true; });
        }
        portalAdminCsrfToken = session.csrf_token;
        await loadPortalAdminContent();
    } catch (error) {
        showPortalAdminMessage(error.message, 'error');
    }

    document.getElementById('theme-form').addEventListener('submit', async event => {
        event.preventDefault();
        const settings = Object.fromEntries(new FormData(event.currentTarget));
        try {
            await portalAdminRequest('admin/portal/settings', {
                method: 'PUT',
                body: JSON.stringify(settings),
            });
            await loadPortalAdminContent();
            showPortalAdminMessage('Cores atualizadas com sucesso.');
        } catch (error) {
            showPortalAdminMessage(error.message, 'error');
        }
    });

    document.getElementById('logo-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const formData = new FormData(form);
        try {
            const result = await portalAdminRequest('admin/portal/logo', { method: 'POST', body: formData });
            const logo = document.getElementById('portal-logo');
            if (logo) logo.src = `${result.logo_path}?v=${Date.now()}`;
            form.reset();
            showPortalAdminMessage('Logo atualizada com sucesso.');
        } catch (error) {
            showPortalAdminMessage(error.message, 'error');
        }
    });

    document.getElementById('carousel-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const formData = new FormData(form);
        try {
            await portalAdminRequest('admin/portal/carousel', { method: 'POST', body: formData });
            form.reset();
            await loadPortalAdminContent();
            showPortalAdminMessage('Imagem adicionada ao carrossel.');
        } catch (error) {
            showPortalAdminMessage(error.message, 'error');
        }
    });

    document.getElementById('social-form').addEventListener('submit', async event => {
        event.preventDefault();
        const links = Object.fromEntries(new FormData(event.currentTarget));
        try {
            await portalAdminRequest('admin/portal/social-links', {
                method: 'PUT',
                body: JSON.stringify(links),
            });
            await loadPortalAdminContent();
            showPortalAdminMessage('Links das redes sociais atualizados.');
        } catch (error) {
            showPortalAdminMessage(error.message, 'error');
        }
    });

    document.getElementById('contact-form').addEventListener('submit', async event => {
        event.preventDefault();
        const contact = Object.fromEntries(new FormData(event.currentTarget));
        try {
            await portalAdminRequest('admin/portal/contact', {
                method: 'PUT',
                body: JSON.stringify(contact),
            });
            await loadPortalAdminContent();
            showPortalAdminMessage('Informações de contato atualizadas.');
        } catch (error) {
            showPortalAdminMessage(error.message, 'error');
        }
    });
});
