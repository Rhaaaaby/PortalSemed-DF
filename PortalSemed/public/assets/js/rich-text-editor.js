(function () {
    const editors = new WeakMap();
    const syncedForms = new WeakSet();

    function create(textarea, value, onChange) {
        if (!window.SUNEDITOR || !window.SUNEDITOR_LANG?.pt_br) {
            const error = new Error('O editor de texto não carregou. Verifique a conexão e recarregue a página.');
            console.error(error);
            window.portalNotify(error.message, 'error');
            return null;
        }

        const editor = window.SUNEDITOR.create(textarea, {
            plugins: window.SUNEDITOR.plugins,
            lang: window.SUNEDITOR_LANG.pt_br,
            externalLibs: {
                codeMirror: { src: window.CodeMirror },
            },
            toolbar_sticky: false,
            value: typeof value === 'string' ? value : textarea.value,
            buttonList: [
                ['undo', 'redo'],
                '|',
                ['blockStyle', 'font', 'fontSize'],
                '|',
                ['bold', 'italic', 'underline', 'strike'],
                '|',
                ['fontColor', 'backgroundColor'],
                '|',
                ['removeFormat'],
                '/',
                ['outdent', 'indent', 'align', 'list'],
                '|',
                ['table', 'link'],
                '|',
                ['fullScreen', 'codeView'],
                [
                    '%992',
                    [
                        ['undo', 'redo'],
                        '|',
                        [':Format-default.more_paragraph', 'blockStyle', 'font', 'fontSize'],
                        ['bold', 'italic', 'underline', 'strike'],
                        '|',
                        ['fontColor', 'backgroundColor'],
                        '|',
                        ['removeFormat'],
                        '|',
                        ['outdent', 'indent', 'align', 'list'],
                        '|',
                        ['table', 'link'],
                        '|',
                        ['fullScreen', 'codeView'],
                    ],
                ],
                [
                    '%768',
                    [
                        ['undo', 'redo'],
                        '|',
                        [':Format-default.more_paragraph', 'blockStyle', 'font', 'fontSize', '|', 'removeFormat'],
                        ['bold', 'italic', 'underline', 'strike'],
                        '|',
                        ['fontColor', 'backgroundColor'],
                        ['outdent', 'indent', 'align', 'list'],
                        '|',
                        ['table', 'link'],
                        '|',
                        ['fullScreen', 'codeView'],
                    ],
                ],
                [
                    '%576',
                    [
                        ['undo', 'redo'],
                        '|',
                        [':Format-default.more_paragraph', 'blockStyle', 'font', 'fontSize'],
                        [':Text-default.more_text', 'bold', 'italic', 'underline', 'strike', '|', 'fontColor', 'backgroundColor', '|', 'removeFormat'],
                        ['outdent', 'indent', 'align', 'list'],
                        '|',
                        ['table', 'link'],
                        ['-right', 'fullScreen', 'codeView'],
                    ],
                ],
            ],
        });

        editor.events.onChange = ({ data }) => {
            textarea.value = data;
            if (onChange) onChange(data);
        };
        editors.set(textarea, { editor, onChange });
        if (textarea.form && !syncedForms.has(textarea.form)) {
            textarea.form.addEventListener('submit', event => sync(event.currentTarget));
            syncedForms.add(textarea.form);
        }

        return editor;
    }

    function sync(form) {
        const fields = form
            ? form.querySelectorAll('textarea[data-rich-text]')
            : document.querySelectorAll('textarea[data-rich-text]');

        fields.forEach(textarea => {
            const instance = editors.get(textarea);
            if (!instance) return;
            const value = instance.editor.$.html.get();
            textarea.value = value;
            if (instance.onChange) instance.onChange(value);
        });
    }

    function destroy(textarea) {
        const instance = editors.get(textarea);
        if (!instance) return;
        instance.editor.destroy();
        editors.delete(textarea);
    }

    function reset(textarea, value = '') {
        const instance = editors.get(textarea);
        if (instance) {
            destroy(textarea);
            textarea.value = value;
            create(textarea, value, instance.onChange);
            return;
        }

        textarea.value = value;
    }

    window.createPortalRichTextEditor = create;
    window.syncPortalRichTextEditors = sync;
    window.destroyPortalRichTextEditor = destroy;
    window.resetPortalRichTextEditor = reset;
})();
