<?php

namespace App\Actions\Feeds;

use App\Models\FeedItem;
use DOMComment;
use DOMDocument;
use DOMElement;
use DOMNode;
use DOMXPath;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerAction;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

/**
 * Turns the untrusted HTML of an item into safe HTML that only holds the article.
 */
class PrepareArticle
{
    private const REMOVED_ELEMENTS = [
        'applet', 'base', 'button', 'canvas', 'dialog', 'embed', 'form', 'head', 'input', 'link', 'math', 'menu', 'meta',
        'nav', 'noscript', 'object', 'script', 'select', 'style', 'svg', 'template', 'textarea', 'title',
    ];

    private const CLUTTER_CLASSES = '/(?:^|[-_\s])(?:ads?|advert\w*|sponsor\w*|promo\w*|newsletter\w*|subscri\w+|share|sharing|sharedaddy|social|relatedposts|related-posts|feedflare|outbrain|taboola)(?:$|[-_\s])/i';

    private const INLINE_ELEMENTS = [
        'a', 'abbr', 'b', 'br', 'cite', 'code', 'del', 'dfn', 'em', 'font', 'i', 'img', 'ins', 'kbd', 'mark', 'q', 's',
        'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'tt', 'u', 'var', 'wbr',
    ];

    /** An element that looks like clutter is kept when it holds more than this share of the text. */
    private const MAX_CLUTTER_SHARE = 0.3;

    private const TRACKERS = '#^https?://(?:pixel\.|stats?\.|feeds\.feedburner\.com/~|medium\.com/_/stat)#i';

    /** @var array<string, list<string>> */
    private const ALLOWED_ELEMENTS = [
        'a' => ['href'],
        'abbr' => ['title'],
        'audio' => ['src', 'controls', 'preload'],
        'b' => [],
        'blockquote' => [],
        'br' => [],
        'caption' => [],
        'cite' => [],
        'code' => [],
        'dd' => [],
        'del' => [],
        'details' => [],
        'dfn' => [],
        'div' => [],
        'dl' => [],
        'dt' => [],
        'em' => [],
        'figcaption' => [],
        'figure' => [],
        'h2' => [],
        'h3' => [],
        'h4' => [],
        'h5' => [],
        'h6' => [],
        'hr' => [],
        'i' => [],
        'img' => ['src', 'alt', 'width', 'height'],
        'ins' => [],
        'kbd' => [],
        'li' => [],
        'mark' => [],
        'ol' => ['start', 'reversed'],
        'p' => [],
        'pre' => [],
        'q' => [],
        's' => [],
        'samp' => [],
        'small' => [],
        'source' => ['src', 'type'],
        'strong' => [],
        'sub' => [],
        'summary' => [],
        'sup' => [],
        'table' => [],
        'tbody' => [],
        'td' => ['colspan', 'rowspan'],
        'tfoot' => [],
        'th' => ['colspan', 'rowspan', 'scope'],
        'thead' => [],
        'time' => ['datetime'],
        'tr' => [],
        'u' => [],
        'ul' => [],
        'var' => [],
        'video' => ['src', 'poster', 'width', 'height', 'controls', 'preload'],
        'wbr' => [],
    ];

    public function __construct(private FeedText $text) {}

    /**
     * Get the safe HTML of the article, or null when the feed did not include it.
     */
    public function handle(FeedItem $item): ?string
    {
        if (blank($item->content)) {
            return null;
        }

        $document = $this->load($item->content);
        $body = $document->getElementsByTagName('body')->item(0);

        if ($body === null) {
            return null;
        }

        $this->replaceEmbeds($document);
        $this->removeClutter($document, $body);
        $this->fixImages($document);
        $this->resolveLinks($document, $item->url ?? $item->feed->site_url ?? $item->feed->url);
        $this->removeRepeatedTitle($document, $item->title);
        $this->shiftHeadings($document);
        $this->removeEmptyParagraphs($document);
        $this->wrapLooseText($document);

        $html = '';

        foreach ($body->childNodes as $node) {
            $html .= $document->saveHTML($node);
        }

        // The cleanup above is for readability. Safety depends only on the sanitizer, so it must run last.
        $html = trim($this->sanitizer()->sanitize($html));

        return $html === '' ? null : $this->makeScrollable($html);
    }

    private function load(string $html): DOMDocument
    {
        $previous = libxml_use_internal_errors(true);
        $document = new DOMDocument;
        $document->loadHTML('<?xml encoding="UTF-8"?><body>'.$html.'</body>', LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        return $document;
    }

    /**
     * Link to embedded videos and pages instead of loading them, because embeds track readers.
     */
    private function replaceEmbeds(DOMDocument $document): void
    {
        foreach ($this->find($document, '//iframe | //lite-youtube') as $embed) {
            $source = $embed->nodeName === 'iframe'
                ? $embed->getAttribute('src')
                : 'https://www.youtube.com/watch?v='.rawurlencode($embed->getAttribute('videoid'));

            if (str_starts_with($source, '//')) {
                $source = 'https:'.$source;
            }

            if (preg_match('#^https?://#i', $source) !== 1) {
                $embed->remove();

                continue;
            }

            if (preg_match('#youtube(?:-nocookie)?\.com/embed/([\w-]+)#i', $source, $matches) === 1) {
                $source = 'https://www.youtube.com/watch?v='.$matches[1];
            }

            $host = preg_replace('/^www\./', '', (string) parse_url($source, PHP_URL_HOST));
            $title = trim($embed->getAttribute('title') ?: $embed->getAttribute('playlabel'));

            $link = $document->createElement('a');
            $link->setAttribute('href', $source);
            $link->append(__('Open embedded content on :host', ['host' => $host]).($title === '' ? '' : ": {$title}"));

            $paragraph = $document->createElement('p');
            $paragraph->append($link);
            $embed->replaceWith($paragraph);
        }
    }

    private function removeClutter(DOMDocument $document, DOMElement $body): void
    {
        foreach ($this->find($document, '//'.implode(' | //', self::REMOVED_ELEMENTS)) as $element) {
            $element->remove();
        }

        $length = max(1, mb_strlen(trim($body->textContent)));

        foreach ($this->find($document, '//*[@class]') as $element) {
            if (preg_match(self::CLUTTER_CLASSES, $element->getAttribute('class')) === 1
                && mb_strlen(trim($element->textContent)) / $length <= self::MAX_CLUTTER_SHARE) {
                $element->remove();
            }
        }

        foreach ($this->find($document, '//section | //article | //header | //footer | //main | //aside | //center') as $element) {
            $replacement = $document->createElement('div');
            $replacement->append(...iterator_to_array($element->childNodes));
            $element->replaceWith($replacement);
        }

        // WordPress ends each item with "The post ... appeared first on ...".
        foreach (array_slice($this->find($document, '//p'), -2) as $paragraph) {
            if (preg_match('/^The post .+ (?:appeared first|first appeared) on .+$/su', trim($paragraph->textContent)) === 1) {
                $paragraph->remove();
            }
        }
    }

    private function fixImages(DOMDocument $document): void
    {
        foreach ($this->find($document, '//picture/source') as $source) {
            $source->remove();
        }

        foreach ($this->find($document, '//img') as $image) {
            $source = $image->getAttribute('src');

            // Images that load while scrolling only have a placeholder as their source.
            if ($source === '' || str_starts_with($source, 'data:')) {
                $source = $image->getAttribute('data-src') ?: $image->getAttribute('data-lazy-src');
                $image->setAttribute('src', $source);
            }

            if ($source === '' || $this->isTracker($image, $source)) {
                $image->remove();

                continue;
            }

            if (! $image->hasAttribute('alt')) {
                $image->setAttribute('alt', '');
            }
        }

        // A link around an image without a description would have no name for screen readers.
        foreach ($this->find($document, '//a[.//img]') as $link) {
            if (trim($link->textContent) === '' && $this->find($document, './/img[normalize-space(@alt) != ""]', $link) === []) {
                $link->replaceWith(...iterator_to_array($link->childNodes));
            }
        }
    }

    private function isTracker(DOMElement $image, string $source): bool
    {
        foreach (['width', 'height'] as $side) {
            if (in_array($image->getAttribute($side), ['0', '1', '2'], true)) {
                return true;
            }
        }

        return preg_match(self::TRACKERS, $source) === 1;
    }

    private function resolveLinks(DOMDocument $document, string $base): void
    {
        foreach (['href', 'src', 'poster'] as $attribute) {
            foreach ($this->find($document, "//*[@{$attribute}]") as $element) {
                try {
                    $url = UriResolver::resolve(new Uri($base), new Uri(trim($element->getAttribute($attribute))));
                    $element->setAttribute($attribute, (string) $url);
                } catch (MalformedUriException) {
                    $element->removeAttribute($attribute);
                }
            }
        }
    }

    private function removeRepeatedTitle(DOMDocument $document, string $title): void
    {
        $heading = $this->find($document, '//h1 | //h2')[0] ?? null;

        if ($heading !== null && mb_strtolower($this->text->plain($heading->textContent)) === mb_strtolower($title)) {
            $heading->remove();
        }
    }

    /**
     * Make the highest heading an h2, because the title of the article is the h1, and close gaps between levels.
     */
    private function shiftHeadings(DOMDocument $document): void
    {
        $headings = $this->find($document, '//h1 | //h2 | //h3 | //h4 | //h5 | //h6');
        $levels = array_values(array_unique(array_map(fn (DOMElement $heading): string => $heading->nodeName, $headings)));
        sort($levels);

        foreach ($headings as $heading) {
            $level = min(6, (int) array_search($heading->nodeName, $levels, true) + 2);
            $replacement = $document->createElement("h{$level}");
            $replacement->append(...iterator_to_array($heading->childNodes));
            $heading->replaceWith($replacement);
        }
    }

    private function removeEmptyParagraphs(DOMDocument $document): void
    {
        foreach ($this->find($document, '//p[not(.//img or .//video or .//audio)] | //h2 | //h3 | //h4 | //h5 | //h6') as $element) {
            if (preg_replace('/[\s\x{00A0}]+/u', '', $element->textContent) === '' && $this->find($document, './/img', $element) === []) {
                $element->remove();
            }
        }
    }

    /**
     * Put text that stands between other blocks in a paragraph, so it does not run into them.
     */
    private function wrapLooseText(DOMDocument $document): void
    {
        foreach ($this->find($document, '//body | //div') as $container) {
            $children = iterator_to_array($container->childNodes);

            if (array_all($children, fn (DOMNode $child): bool => $this->isInline($document, $child))) {
                continue;
            }

            $run = [];

            foreach ([...$children, null] as $child) {
                if ($child !== null && $this->isInline($document, $child)) {
                    $run[] = $child;

                    continue;
                }

                $text = implode('', array_map(fn (DOMNode $node): string => $node->textContent, $run));

                if (preg_replace('/[\s\x{00A0}]+/u', '', $text) !== '') {
                    $paragraph = $document->createElement('p');
                    $container->insertBefore($paragraph, $run[0]);
                    $paragraph->append(...$run);
                }

                $run = [];
            }
        }
    }

    private function isInline(DOMDocument $document, DOMNode $node): bool
    {
        if (! $node instanceof DOMElement) {
            return ! $node instanceof DOMComment;
        }

        return in_array($node->nodeName, self::INLINE_ELEMENTS, true)
            && array_all($this->find($document, './/*', $node), fn (DOMElement $child): bool => in_array($child->nodeName, self::INLINE_ELEMENTS, true));
    }

    /**
     * Let keyboard users scroll wide code and tables, which have their own scroll area.
     */
    private function makeScrollable(string $html): string
    {
        return strtr($html, [
            '<pre>' => '<pre tabindex="0" role="group" aria-label="'.__('Code').'">',
            '<table>' => '<div class="article-table" tabindex="0" role="group" aria-label="'.__('Table').'"><table>',
            '</table>' => '</table></div>',
        ]);
    }

    /**
     * @return list<DOMElement>
     */
    private function find(DOMDocument $document, string $query, ?DOMNode $context = null): array
    {
        $elements = [];

        foreach ((new DOMXPath($document))->query($query, $context) ?: [] as $node) {
            if ($node instanceof DOMElement) {
                $elements[] = $node;
            }
        }

        return $elements;
    }

    private function sanitizer(): HtmlSanitizer
    {
        $config = (new HtmlSanitizerConfig)
            ->defaultAction(HtmlSanitizerAction::Block)
            ->allowLinkSchemes(['http', 'https', 'mailto'])
            ->allowMediaSchemes(['http', 'https'])
            ->withMaxInputLength(ParseFeed::MAX_CONTENT_BYTES * 2);

        foreach (self::REMOVED_ELEMENTS as $element) {
            $config = $config->dropElement($element);
        }

        foreach (self::ALLOWED_ELEMENTS as $element => $attributes) {
            $config = $config->allowElement($element, $attributes);
        }

        return new HtmlSanitizer($config
            ->forceAttribute('a', 'target', '_blank')
            ->forceAttribute('a', 'rel', 'noopener noreferrer nofollow')
            ->forceAttribute('img', 'loading', 'lazy')
            ->forceAttribute('img', 'decoding', 'async')
            ->forceAttribute('img', 'referrerpolicy', 'no-referrer')
            ->forceAttribute('audio', 'controls', 'controls')
            ->forceAttribute('audio', 'preload', 'none')
            ->forceAttribute('video', 'controls', 'controls')
            ->forceAttribute('video', 'preload', 'none'));
    }
}
