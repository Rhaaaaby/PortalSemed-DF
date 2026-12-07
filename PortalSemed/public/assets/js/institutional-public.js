function renderFaq(items) {
    const container = document.getElementById('faq-list');
    if (!container) return;
    if (items.length === 0) {
        container.textContent = 'Ainda não há perguntas frequentes cadastradas.';
        return;
    }

    container.replaceChildren(...items.map(item => {
        const disclosure = document.createElement('details');
        disclosure.className = 'faq-accordion';
        const question = document.createElement('summary');
        question.className = 'faq-question';
        question.textContent = item.question;
        const answer = document.createElement('div');
        answer.className = 'faq-accordion-content sun-editor-editable institutional-text';
        answer.innerHTML = item.answer;
        disclosure.append(question, answer);
        return disclosure;
    }));
}

function renderAbout(about) {
    const title = document.getElementById('about-title');
    const body = document.getElementById('about-body');
    const images = document.getElementById('about-images');
    if (title) title.textContent = about.title;
    if (body) {
        body.classList.add('sun-editor-editable');
        body.innerHTML = about.body;
    }
    if (images) {
        images.replaceChildren(...about.images.map(item => {
            const figure = document.createElement('figure');
            figure.className = 'portal-admin-carousel-card';
            const image = document.createElement('img');
            image.src = item.image_path;
            image.alt = item.alt_text;
            figure.appendChild(image);
            return figure;
        }));
    }
}

window.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch(`${window.location.origin}/api/portal`);
        if (!response.ok) throw new Error('Não foi possível carregar o conteúdo institucional.');
        const content = await response.json();
        renderFaq(content.faq || []);
        renderAbout(content.about || { title: 'Sobre a SEMED', body: '', images: [] });
    } catch (error) {
        const container = document.getElementById('faq-list') || document.getElementById('about-body');
        if (container) container.textContent = error.message;
    }
});
