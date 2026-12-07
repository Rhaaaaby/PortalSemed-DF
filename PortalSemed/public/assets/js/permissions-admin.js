const PERMISSIONS_API = `${window.location.origin}/api`;
let permissionsCsrfToken = '';

function showPermissionsMessage(message, type = 'error') {
    window.portalNotify(message, type);
}

async function permissionsRequest(endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.method && options.method !== 'GET') {
        headers.set('X-CSRF-Token', permissionsCsrfToken);
    }
    if (options.body) headers.set('Content-Type', 'application/json');

    const response = await fetch(`${PERMISSIONS_API}/${endpoint}`, {
        ...options,
        headers,
        credentials: 'same-origin',
    });
    const payload = await response.json();
    if (!response.ok) {
        throw new Error(payload.erro || 'Não foi possível concluir a operação.');
    }
    return payload;
}

function renderFeaturePermissions(labels, permissions) {
    const form = document.getElementById('feature-permissions-form');
    form.replaceChildren(...Object.entries(labels).map(([feature, label]) => {
        const wrapper = document.createElement('label');
        wrapper.className = 'portal-permission-item';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.name = feature;
        checkbox.checked = Boolean(permissions[feature]);
        const text = document.createElement('span');
        text.textContent = label;
        wrapper.append(checkbox, text);
        return wrapper;
    }));
}

window.addEventListener('DOMContentLoaded', async () => {
    const saveButton = document.getElementById('save-feature-permissions');
    try {
        const sessionResponse = await fetch(`${PERMISSIONS_API}/auth/me`, {
            credentials: 'same-origin',
        });
        const session = await sessionResponse.json();
        if (!sessionResponse.ok || session.user?.role !== 'admin') {
            window.location.href = '/login.html';
            return;
        }

        permissionsCsrfToken = session.csrf_token;
        const content = await permissionsRequest('admin/portal');
        renderFeaturePermissions(content.permission_labels, content.permissions);
    } catch (error) {
        showPermissionsMessage(error.message);
        saveButton.disabled = true;
        return;
    }

    saveButton.addEventListener('click', async () => {
        const permissions = Object.fromEntries(
            Array.from(document.querySelectorAll('#feature-permissions-form input[type="checkbox"]'))
                .map(input => [input.name, input.checked])
        );
        saveButton.disabled = true;
        try {
            await permissionsRequest('admin/portal/permissions', {
                method: 'PUT',
                body: JSON.stringify({ permissions }),
            });
            showPermissionsMessage('Permissões dos funcionários atualizadas.', 'success');
        } catch (error) {
            showPermissionsMessage(error.message);
        } finally {
            saveButton.disabled = false;
        }
    });
});
