function createServiceTooltip(service) {
    if (!service.description) return null;

    const tooltip = document.createElement('span');
    tooltip.className = 'portal-service-tooltip';
    tooltip.id = `service-info-${service.slug}`;
    tooltip.setAttribute('role', 'tooltip');
    tooltip.textContent = service.description;
    return tooltip;
}

function createPortalService(service, isServicePage = false) {
    const card = document.createElement('article');
    card.className = isServicePage ? 'servico-card' : 'portal-service-card';

    const title = document.createElement('h3');
    title.textContent = `${service.icon} ${service.title}`;
    card.appendChild(title);

    const description = document.createElement('p');
    description.textContent = service.description;
    card.appendChild(description);

    if (isServicePage) {
        const link = document.createElement('a');
        link.className = 'btn-servico verde';
        link.href = service.href;
        link.textContent = 'Acessar';
        const tooltip = createServiceTooltip(service);
        const action = document.createElement('div');
        action.className = 'portal-service-action';
        if (tooltip) {
            link.setAttribute('aria-describedby', tooltip.id);
            action.append(link, tooltip);
        } else {
            action.appendChild(link);
        }
        if (/^https:\/\//i.test(service.href)) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
        }
        card.appendChild(action);
        return card;
    }

    const wrapper = document.createElement('a');
    wrapper.className = 'portal-service-card-link';
    wrapper.href = service.href;
    if (/^https:\/\//i.test(service.href)) {
        wrapper.target = '_blank';
        wrapper.rel = 'noopener noreferrer';
    }
    wrapper.setAttribute('aria-label', `Acessar ${service.title}`);
    const tooltip = createServiceTooltip(service);
    if (tooltip) wrapper.setAttribute('aria-describedby', tooltip.id);
    wrapper.appendChild(card);
    if (tooltip) wrapper.appendChild(tooltip);
    return wrapper;
}

function renderPortalCarousel(items) {
    const container = document.getElementById('portal-carousel');
    if (!container || items.length === 0) return;

    let currentIndex = 0;
    const image = document.createElement('img');
    image.className = 'portal-carousel-image';
    image.alt = '';
    container.appendChild(image);

    const caption = document.createElement('p');
    caption.className = 'portal-carousel-caption';
    container.appendChild(caption);
    container.setAttribute('aria-live', 'off');

    const showItem = () => {
        const item = items[currentIndex];
        image.src = item.image_path;
        image.alt = item.alt_text;
        caption.textContent = item.caption;
        caption.hidden = !item.caption;
        container.dataset.currentItem = String(currentIndex + 1);
    };

    if (items.length > 1) {
        const previous = document.createElement('button');
        previous.type = 'button';
        previous.className = 'portal-carousel-control portal-carousel-previous';
        previous.setAttribute('aria-label', 'Imagem anterior');
        previous.textContent = '‹';
        previous.addEventListener('click', () => {
            currentIndex = (currentIndex - 1 + items.length) % items.length;
            showItem();
        });

        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'portal-carousel-control portal-carousel-next';
        next.setAttribute('aria-label', 'Próxima imagem');
        next.textContent = '›';
        next.addEventListener('click', () => {
            currentIndex = (currentIndex + 1) % items.length;
            showItem();
        });

        container.append(previous, next);
        const interval = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 5000;
        if (interval) {
            let timer = window.setInterval(() => {
                currentIndex = (currentIndex + 1) % items.length;
                showItem();
            }, interval);
            const pause = () => {
                window.clearInterval(timer);
                timer = 0;
            };
            const resume = () => {
                if (timer) return;
                timer = window.setInterval(() => {
                    currentIndex = (currentIndex + 1) % items.length;
                    showItem();
                }, interval);
            };
            container.addEventListener('mouseenter', pause);
            container.addEventListener('mouseleave', resume);
            container.addEventListener('focusin', pause);
            container.addEventListener('focusout', resume);
        }
    }

    showItem();
}

async function loadPortalContent() {
    try {
        const response = await fetch(`${window.location.origin}/api/portal`);
        if (!response.ok) {
            throw new Error(`Falha ao carregar os serviços do portal (${response.status}).`);
        }

        const content = await response.json();
        const homeServices = document.getElementById('home-services');
        if (homeServices) {
            homeServices.replaceChildren(...content.services.map(service => createPortalService(service)));
        }

        const servicesPage = document.getElementById('services-page-grid');
        if (servicesPage) {
            servicesPage.replaceChildren(...content.services.map(service => createPortalService(service, true)));
        }

        renderPortalCarousel(content.carousel);
    } catch (error) {
        console.error('Não foi possível carregar o conteúdo público do portal:', error);
    }
}

window.addEventListener('DOMContentLoaded', loadPortalContent);
