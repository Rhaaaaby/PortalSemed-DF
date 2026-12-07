<?php
$utcTimezone = new \DateTimeZone('UTC');
$localTimezone = new \DateTimeZone('America/Araguaina');
$publishedAt = isset($noticia['created_at'])
    ? (new \DateTimeImmutable((string) $noticia['created_at'], $utcTimezone))->setTimezone($localTimezone)
    : null;
$updatedAt = !empty($noticia['updated_at'])
    ? (new \DateTimeImmutable((string) $noticia['updated_at'], $utcTimezone))->setTimezone($localTimezone)
    : null;
?>
<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo htmlspecialchars($noticia['title']); ?> - SEMED</title>
    <link rel="stylesheet" href="/assets/css/style.css">
    <link rel="stylesheet" href="/assets/css/noticias.css">
    <link rel="stylesheet" href="/assets/css/responsive.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/suneditor@3.4.3/dist/suneditor-contents.min.css">
</head>
<body>
    <div id="header"></div>

    <main class="noticia-main-content">
        <article class="news-article-container">

            <h1 class="news-title">
                <?php 
                    echo htmlspecialchars($noticia['title']); 
                ?>
            </h1>

            <div class="news-meta">
                <span>Categoria:
                    <strong>
                        <?php 
                            echo htmlspecialchars($noticia['categoria'] ?? 'Geral'); 
                        ?>
                    </strong>
                </span>
                <?php if ($publishedAt): ?>
                    <span>Publicado em:
                        <time datetime="<?php echo htmlspecialchars($publishedAt->format(DATE_ATOM), ENT_QUOTES, 'UTF-8'); ?>">
                            <strong><?php echo htmlspecialchars($publishedAt->format('d/m/Y H:i'), ENT_QUOTES, 'UTF-8'); ?></strong>
                        </time>
                    </span>
                <?php endif; ?>
                <?php if ($updatedAt): ?>
                    <span>Editada em:
                        <time datetime="<?php echo htmlspecialchars($updatedAt->format(DATE_ATOM), ENT_QUOTES, 'UTF-8'); ?>">
                            <strong><?php echo htmlspecialchars($updatedAt->format('d/m/Y H:i'), ENT_QUOTES, 'UTF-8'); ?></strong>
                        </time>
                    </span>
                <?php endif; ?>
            </div>

            <?php if (!empty($noticia['imagem'])): ?>
                <?php $imagemUrl = \App\Services\ImageStorage::publicUrl((string) $noticia['imagem']); ?>

                <img src="<?php echo htmlspecialchars($imagemUrl ?? '', ENT_QUOTES, 'UTF-8'); ?>"
                     alt="<?php echo htmlspecialchars($noticia['title'], ENT_QUOTES, 'UTF-8'); ?>"
                     class="news-image">

            <?php endif; ?>

            <div class="news-content sun-editor-editable">

                <?php 
                    echo \App\Services\RichTextContent::sanitize((string) $noticia['content']);
                ?>
            </div>

            <div class="btn-back-container">
                <a href="/" class="news-back-button">
                    Voltar para o Início
                </a>
            </div>
        </article>

        <?php if ($maisNoticias !== []): ?>
            <section id="more-news-carousel" class="more-news-section" aria-labelledby="more-news-title">
                <h2 id="more-news-title">Mais notícias</h2>
                <div class="more-news-carousel">
                    <button class="more-news-control" type="button" data-more-news-direction="-1" aria-label="Notícias anteriores">‹</button>
                    <div id="more-news-track" class="more-news-track">
                        <?php foreach ($maisNoticias as $item): ?>
                            <?php
                            $itemTitle = (string) $item['title'];
                            $itemPublishedAt = (new \DateTimeImmutable((string) $item['created_at'], $utcTimezone))
                                ->setTimezone($localTimezone);
                            $itemSummary = preg_replace('/\s+/u', ' ', \App\Services\RichTextContent::plainText((string) $item['content'])) ?? '';
                            ?>
                            <a class="noticia-link" href="/noticias?action=view&amp;id=<?php echo (int) $item['id']; ?>">
                                <article class="card-noticia">
                                    <div class="img-placeholder">
                                        <?php if (!empty($item['imagem'])): ?>
                                            <img src="<?php echo htmlspecialchars((string) $item['imagem'], ENT_QUOTES, 'UTF-8'); ?>"
                                                 alt="<?php echo htmlspecialchars($itemTitle, ENT_QUOTES, 'UTF-8'); ?>"
                                                 loading="lazy">
                                        <?php else: ?>
                                            <span>SEMED Informa</span>
                                        <?php endif; ?>
                                    </div>
                                    <div class="card-noticia-content">
                                        <h3><?php echo htmlspecialchars($itemTitle, ENT_QUOTES, 'UTF-8'); ?></h3>
                                        <p class="more-news-summary"><?php echo htmlspecialchars($itemSummary, ENT_QUOTES, 'UTF-8'); ?></p>
                                        <time class="news-published-at" datetime="<?php echo htmlspecialchars($itemPublishedAt->format(DATE_ATOM), ENT_QUOTES, 'UTF-8'); ?>">
                                            Publicada em <?php echo htmlspecialchars($itemPublishedAt->format('d/m/Y H:i'), ENT_QUOTES, 'UTF-8'); ?>
                                        </time>
                                    </div>
                                </article>
                            </a>
                        <?php endforeach; ?>
                    </div>
                    <button class="more-news-control" type="button" data-more-news-direction="1" aria-label="Próximas notícias">›</button>
                </div>
            </section>
        <?php endif; ?>
    </main>

    <div id="footer"></div>
    
    <script src="/assets/js/config.js"></script>
    <script src="/assets/js/include-components.js"></script>
    <script>
        document.addEventListener('DOMContentLoaded', () => {
            const track = document.getElementById('more-news-track');
            if (!track) return;

            const cards = Array.from(track.querySelectorAll('.noticia-link'));
            const controls = document.querySelectorAll('[data-more-news-direction]');
            if (cards.length < 2) {
                controls.forEach(control => { control.hidden = true; });
                return;
            }

            controls.forEach(control => {
                control.addEventListener('click', () => {
                    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
                    const distance = cards[0].getBoundingClientRect().width + gap;
                    track.scrollBy({
                        left: Number(control.dataset.moreNewsDirection) * distance,
                        behavior: 'smooth',
                    });
                });
            });
        });
    </script>
    <!-- <script>
    document.addEventListener('DOMContentLoaded', () => {
        const useLocalStorage = <?php echo USE_LOCALSTORAGE ? 'true' : 'false'; ?>;
        if (!useLocalStorage) return;

        const urlParams = new URLSearchParams(window.location.search);
        const id = parseInt(urlParams.get('id'));

        const noticias = JSON.parse(localStorage.getItem('noticias')) || [];
        const noticia = noticias.find(n => n.id === id);

        if (!noticia) {
            alert('Notícia não encontrada!');
            window.location.href = '/';
            return;
        }

        // Preencher DOM
        document.title = `${noticia.title} - SEMED`;
        document.querySelector('.news-title').textContent = noticia.title;
        
        const dataFormatada = new Date(noticia.created_at).toLocaleString('pt-BR');
        document.querySelector('.news-meta').innerHTML = `
            <span>Categoria: <strong>${noticia.categoria || 'Geral'}</strong></span>
            <span style="margin-left: 20px;">Publicado em: <strong>${dataFormatada}</strong></span>
        `;

        const container = document.querySelector('.news-article-container');
        const oldImg = container.querySelector('.news-image');
        if (oldImg) oldImg.remove();

        if (noticia.imagem) {
            const img = document.createElement('img');
            img.src = noticia.imagem;
            img.className = 'news-image';
            img.alt = noticia.title;
            const newsContent = container.querySelector('.news-content');
            container.insertBefore(img, newsContent);
        }

        document.querySelector('.news-content').textContent = noticia.content;
    });
    </script>
    -->
</body>
</html>