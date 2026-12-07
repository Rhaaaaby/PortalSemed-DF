const INSTITUTIONAL_API = `${window.location.origin}/api`;
let institutionalCsrf = '';
let faqItems = [];
let institutionalPermissions = {};
let institutionalIsAdmin = false;
let aboutEditorInitialized = false;

async function institutionalRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.method && options.method !== 'GET') headers.set('X-CSRF-Token', institutionalCsrf);
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(`${INSTITUTIONAL_API}/${path}`, {
        ...options,
        headers,
        credentials: 'same-origin',
    });
    const payload = await response.json();
    if (response.status === 401) window.location.href = '/login.html';
    if (!response.ok) throw new Error(payload.erro || 'Não foi possível concluir a operação.');
    return payload;
}

function showInstitutionalMessage(message, type = 'success') {
    window.portalNotify(message, type);
}

function renderFaqEditor() {
    const list = document.getElementById('faq-editor-list');
    list.querySelectorAll('textarea[data-rich-text]').forEach(window.destroyPortalRichTextEditor);
    list.replaceChildren(...faqItems.map((item, index) => {
        const disclosure = document.createElement('details');
        disclosure.className = 'faq-accordion faq-admin-accordion';
        const questionSummary = document.createElement('summary');
        questionSummary.className = 'faq-question';
        questionSummary.textContent = item.question || 'Pergunta sem título';

        const fields = document.createElement('div');
        fields.className = 'faq-accordion-content faq-admin-content';
        const question = document.createElement('input');
        question.value = item.question;
        question.maxLength = 300;
        question.setAttribute('aria-label', 'Pergunta');
        question.addEventListener('input', () => {
            item.question = question.value;
            questionSummary.textContent = question.value || 'Pergunta sem título';
        });
        const answer = document.createElement('textarea');
        answer.value = item.answer;
        answer.maxLength = 10000;
        answer.rows = 4;
        answer.setAttribute('aria-label', 'Resposta');
        answer.dataset.richText = '';
        answer.addEventListener('input', () => { item.answer = answer.value; });
        const initializeAnswerEditor = () => {
            if (answer.dataset.editorInitialized) return;
            window.createPortalRichTextEditor(answer, item.answer, value => {
                item.answer = value;
            });
            answer.dataset.editorInitialized = 'true';
        };
        disclosure.addEventListener('toggle', () => {
            if (disclosure.open) initializeAnswerEditor();
        });

        const questionLabel = document.createElement('label');
        questionLabel.textContent = 'Pergunta';
        questionLabel.appendChild(question);
        const answerLabel = document.createElement('label');
        answerLabel.className = 'rich-text-field';
        answerLabel.textContent = 'Resposta';
        answerLabel.appendChild(answer);
        fields.append(questionLabel, answerLabel);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'portal-admin-button portal-admin-button-danger';
        remove.textContent = 'Remover';
        remove.addEventListener('click', async () => {
            faqItems.splice(index, 1);
            renderFaqEditor();
            await saveFaq('Pergunta removida do FAQ.');
        });
        fields.appendChild(remove);
        disclosure.append(questionSummary, fields);
        return disclosure;
    }));
}

function renderAboutImages(images) {
    const list = document.getElementById('about-image-list');
    list.replaceChildren(...images.map(item => {
        const card = document.createElement('article');
        card.className = 'portal-admin-carousel-card';
        const image = document.createElement('img');
        image.src = item.image_path;
        image.alt = item.alt_text;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'portal-admin-button portal-admin-button-danger';
        remove.textContent = 'Remover foto';
        remove.addEventListener('click', async () => {
            try {
                await institutionalRequest(`admin/portal/about/images/${item.id}`, { method: 'DELETE' });
                await loadInstitutionalContent();
                showInstitutionalMessage('Foto removida.');
            } catch (error) {
                showInstitutionalMessage(error.message, 'error');
            }
        });
        card.append(image, remove);
        return card;
    }));
}

async function saveFaq(successMessage = 'FAQ salvo.') {
    const saveButton = document.getElementById('faq-save');
    saveButton.disabled = true;
    try {
        window.syncPortalRichTextEditors();
        await institutionalRequest('admin/portal/faq', {
            method: 'PUT',
            body: JSON.stringify({ items: faqItems }),
        });
        await loadInstitutionalContent();
        showInstitutionalMessage(successMessage);
        return true;
    } catch (error) {
        showInstitutionalMessage(error.message, 'error');
        return false;
    } finally {
        saveButton.disabled = false;
    }
}

async function loadInstitutionalContent() {
    const content = await institutionalRequest('admin/portal');
    institutionalPermissions = content.permissions;
    faqItems = content.faq.map(item => ({ question: item.question, answer: item.answer }));
    document.querySelectorAll('[data-permission]').forEach(section => {
        const permitted = institutionalIsAdmin || institutionalPermissions[section.dataset.permission];
        section.hidden = !permitted;
    });

    const aboutForm = document.getElementById('about-form');
    if (!aboutEditorInitialized) {
        aboutForm.elements.namedItem('title').value = content.about.title;
        const aboutBody = aboutForm.elements.namedItem('body');
        aboutBody.value = content.about.body;
        window.createPortalRichTextEditor(aboutBody);
        aboutEditorInitialized = true;
    }
    renderFaqEditor();
    renderAboutImages(content.about.images);
}

window.addEventListener('DOMContentLoaded', async () => {
    try {
        const sessionResponse = await fetch(`${INSTITUTIONAL_API}/auth/me`, { credentials: 'same-origin' });
        const session = await sessionResponse.json();
        if (!sessionResponse.ok || !session.user) {
            window.location.href = '/login.html';
            return;
        }
        institutionalCsrf = session.csrf_token;
        institutionalIsAdmin = session.user.role === 'admin';
        if (!institutionalIsAdmin) {
            document.getElementById('institutional-back').href = '/perfil-funcionario.html';
        }
        await loadInstitutionalContent();
    } catch (error) {
        showInstitutionalMessage(error.message, 'error');
        return;
    }

    window.createPortalRichTextEditor(
        document.querySelector('#faq-add-form textarea[name="answer"]')
    );

    document.getElementById('faq-add-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const addButton = form.querySelector('button[type="submit"]');
        window.syncPortalRichTextEditors(form);
        const answerField = form.elements.namedItem('answer');
        const data = Object.fromEntries(new FormData(form));
        faqItems.push(data);
        form.reset();
        window.resetPortalRichTextEditor(answerField);
        renderFaqEditor();
        addButton.disabled = true;
        await saveFaq('Pergunta adicionada e publicada no FAQ.');
        addButton.disabled = false;
    });
    document.getElementById('faq-save').addEventListener('click', async () => {
        await saveFaq();
    });

    document.getElementById('about-form').addEventListener('submit', async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
            await institutionalRequest('admin/portal/about', { method: 'PUT', body: JSON.stringify(data) });
            showInstitutionalMessage('Página Sobre salva.');
        } catch (error) {
            showInstitutionalMessage(error.message, 'error');
        }
    });
    document.getElementById('about-image-form').addEventListener('submit', async event => {
        event.preventDefault();
        const form = event.currentTarget;
        try {
            await institutionalRequest('admin/portal/about/images', {
                method: 'POST',
                body: new FormData(form),
            });
            form.reset();
            await loadInstitutionalContent();
            showInstitutionalMessage('Foto adicionada.');
        } catch (error) {
            showInstitutionalMessage(error.message, 'error');
        }
    });

});
