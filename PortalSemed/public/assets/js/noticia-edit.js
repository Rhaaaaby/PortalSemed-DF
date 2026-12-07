window.addEventListener('DOMContentLoaded', () => {
    const contentEditor = document.getElementById('conteudo');
    if (contentEditor) window.createPortalRichTextEditor(contentEditor);
});
