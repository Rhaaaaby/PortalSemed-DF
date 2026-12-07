<?php

namespace App\Services;

class RichTextContent
{
    private static ?\HTMLPurifier $purifier = null;

    public static function sanitize(string $content): string
    {
        if (!preg_match('/<\s*\/?\s*[a-z][^>]*>/i', $content)) {
            return nl2br(htmlspecialchars($content, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'), false);
        }

        return self::purifier()->purify($content);
    }

    public static function plainText(string $content): string
    {
        return trim(html_entity_decode(strip_tags(self::sanitize($content)), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    private static function purifier(): \HTMLPurifier
    {
        if (self::$purifier !== null) {
            return self::$purifier;
        }

        $cachePath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'portalsemed-htmlpurifier';
        if (!is_dir($cachePath) && !mkdir($cachePath, 0700, true) && !is_dir($cachePath)) {
            throw new \RuntimeException('Não foi possível preparar o cache do sanitizador de conteúdo.');
        }

        $config = \HTMLPurifier_Config::createDefault();
        $config->set(
            'HTML.Allowed',
            'p[style],br,strong,b,em,i,u,s,strike,del,ul,ol,li,blockquote,h1[style],h2[style],h3[style],h4[style],hr,span[style],div[style],a[href|title],table,thead,tbody,tfoot,tr,th[colspan|rowspan|style],td[colspan|rowspan|style]'
        );
        $config->set('CSS.AllowedProperties', [
            'text-align',
            'color',
            'background-color',
            'font-size',
            'font-family',
            'font-weight',
            'font-style',
            'text-decoration',
        ]);
        $config->set('URI.AllowedSchemes', [
            'http' => true,
            'https' => true,
            'mailto' => true,
        ]);
        $config->set('Cache.SerializerPath', $cachePath);

        self::$purifier = new \HTMLPurifier($config);
        return self::$purifier;
    }
}
