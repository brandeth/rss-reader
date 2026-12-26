<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;
use Carbon\CarbonImmutable;
use DOMElement;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;
use Illuminate\Support\Str;

class ParseFeed
{
    private const ATOM = 'http://www.w3.org/2005/Atom';

    private const CONTENT = 'http://purl.org/rss/1.0/modules/content/';

    private const DUBLIN_CORE = 'http://purl.org/dc/elements/1.1/';

    private const PREFIXES = [
        self::ATOM => 'atom',
        self::CONTENT => 'content',
        self::DUBLIN_CORE => 'dc',
    ];

    private const XHTML = 'http://www.w3.org/1999/xhtml';

    private const SUMMARY_LENGTH = 300;

    private const MIN_ARTICLE_LENGTH = 400;

    public const MAX_CONTENT_BYTES = 500_000;

    public function __construct(
        private LoadFeedXml $loadXml,
        private ParseFeedDate $parseDate,
        private FeedText $text,
        private FindItemImage $findImage,
    ) {}

    /**
     * Parse an RSS 2.0, RSS 1.0 or Atom feed.
     *
     * @param  string  $url  Where the feed was found, used to complete relative links.
     *
     * @throws FeedException
     */
    public function handle(string $body, ?string $contentType, string $url): ParsedFeed
    {
        $root = $this->loadXml->handle($body, $contentType, $url)->documentElement;

        return match ($root?->localName) {
            'rss', 'RDF' => $this->parseRss($root),
            'feed' => $this->parseAtom($root),
            default => throw new FeedException(FeedError::NotAFeed),
        };
    }

    private function parseRss(DOMElement $root): ParsedFeed
    {
        $channel = $this->child($root, 'channel') ?? throw new FeedException(FeedError::Malformed);

        return new ParsedFeed(
            title: $this->feedTitle($channel),
            description: $this->feedDescription($this->child($channel, 'description')),
            siteUrl: $this->url($this->child($channel, 'link')),
            iconUrl: $this->url($this->child($channel, 'icon', self::ATOM)),
            items: $this->items(
                [...$this->children($channel, 'item'), ...$this->children($root, 'item')],
                $this->parseRssItem(...),
            ),
        );
    }

    private function parseAtom(DOMElement $root): ParsedFeed
    {
        $feedAuthor = $this->atomAuthor($root);

        return new ParsedFeed(
            title: $this->feedTitle($root),
            description: $this->feedDescription($this->child($root, 'subtitle') ?? $this->child($root, 'tagline')),
            siteUrl: $this->atomLink($root),
            iconUrl: $this->url($this->child($root, 'icon')),
            items: $this->items(
                $this->children($root, 'entry'),
                fn (DOMElement $entry): ?ParsedItem => $this->parseAtomEntry($entry, $feedAuthor),
            ),
        );
    }

    private function parseRssItem(DOMElement $item): ?ParsedItem
    {
        $guid = $this->child($item, 'guid');
        $url = $this->url($this->child($item, 'link')) ?? $this->atomLink($item);

        if ($url === null && $guid !== null && $guid->getAttribute('isPermaLink') !== 'false' && Str::isUrl(trim($guid->textContent), ['http', 'https'])) {
            $url = trim($guid->textContent);
        }

        return $this->item(
            element: $item,
            guid: trim((string) $guid?->textContent),
            url: $url,
            title: $this->html($this->child($item, 'title')),
            author: $this->rssAuthor($item),
            description: $this->html($this->child($item, 'description')),
            content: $this->html($this->child($item, 'encoded', self::CONTENT)),
            publishedAt: $this->date($item, ['pubDate'])
                ?? $this->parseDate->handle($this->child($item, 'date', self::DUBLIN_CORE)?->textContent)
                ?? $this->parseDate->handle($this->child($item, 'published', self::ATOM)?->textContent)
                ?? $this->parseDate->handle($this->child($item, 'updated', self::ATOM)?->textContent),
        );
    }

    private function parseAtomEntry(DOMElement $entry, ?string $feedAuthor): ?ParsedItem
    {
        return $this->item(
            element: $entry,
            guid: trim((string) $this->child($entry, 'id')?->textContent),
            url: $this->atomLink($entry),
            title: $this->html($this->child($entry, 'title')),
            author: $this->atomAuthor($entry) ?? $feedAuthor,
            description: $this->html($this->child($entry, 'summary')),
            content: $this->html($this->child($entry, 'content')),
            publishedAt: $this->date($entry, ['published', 'issued', 'updated', 'modified']),
        );
    }

    private function item(
        DOMElement $element,
        string $guid,
        ?string $url,
        string $title,
        ?string $author,
        string $description,
        string $content,
        ?CarbonImmutable $publishedAt,
    ): ?ParsedItem {
        $title = $this->text->title($title);
        $plainDescription = $this->text->plain($description);
        $plain = $plainDescription !== '' ? $plainDescription : $this->text->plain($content);

        if ($title === '' && $plain === '' && $url === null) {
            return null;
        }

        return new ParsedItem(
            guid: $guid !== '' ? $guid : ($url ?? $title.'|'.$plain),
            url: $url,
            title: $title !== '' ? $title : (Str::limit($plain, 80, '…', preserveWords: true) ?: 'Untitled'),
            author: $author,
            summary: $this->text->excerpt($plain, self::SUMMARY_LENGTH) ?: null,
            content: $this->readableContent($content !== '' ? $content : $description),
            publishedAt: $publishedAt,
            imageUrl: $this->findImage->handle($element, $content.$description, $url ?? (string) $element->baseURI),
        );
    }

    /**
     * Keep the HTML only when it clearly holds more than the summary already shows, and is not a teaser for the full article.
     */
    private function readableContent(string $html): ?string
    {
        if (strlen($html) > self::MAX_CONTENT_BYTES) {
            return null;
        }

        $plain = $this->text->plain($html);

        if ($this->text->isTeaser($plain)) {
            return null;
        }

        $hasMore = mb_strlen($plain) >= self::MIN_ARTICLE_LENGTH
            || preg_match('/<(img|picture|video|audio|iframe|pre)\b/i', $html) === 1;

        return $hasMore ? trim($html) : null;
    }

    /**
     * Parse each element, skipping empty items and repeated identifiers.
     *
     * @param  list<DOMElement>  $elements
     * @param  callable(DOMElement): ?ParsedItem  $parse
     * @return list<ParsedItem>
     */
    private function items(array $elements, callable $parse): array
    {
        $items = [];

        foreach ($elements as $element) {
            $item = $parse($element);

            if ($item !== null) {
                $items[hash('sha256', $item->guid)] ??= $item;
            }
        }

        return array_values($items);
    }

    private function feedTitle(DOMElement $feed): ?string
    {
        return Str::limit($this->text->title($this->html($this->child($feed, 'title'))), 250, '…') ?: null;
    }

    private function feedDescription(?DOMElement $element): ?string
    {
        return Str::limit($this->text->plain($this->html($element)), 1000, '…') ?: null;
    }

    /**
     * RSS authors are written as "email (Name)". The email address is left out.
     */
    private function rssAuthor(DOMElement $item): ?string
    {
        $author = $this->text->title(
            ($this->child($item, 'creator', self::DUBLIN_CORE) ?? $this->child($item, 'author'))?->textContent,
        );

        if (preg_match('/^\S+@\S+\s*\((.+)\)$/', $author, $matches)) {
            $author = $matches[1];
        }

        return $this->author([$author]);
    }

    private function atomAuthor(DOMElement $element): ?string
    {
        return $this->author(array_map(
            fn (DOMElement $author): string => $this->text->title($this->child($author, 'name')?->textContent),
            $this->children($element, 'author'),
        ));
    }

    /**
     * @param  list<string>  $names
     */
    private function author(array $names): ?string
    {
        $names = array_filter($names, fn (string $name): bool => $name !== '' && ! preg_match('/^\S+@\S+$/', $name));

        return Str::limit(implode(', ', array_unique($names)), 250, '…') ?: null;
    }

    /**
     * Get the web page that an Atom link points to. RSS items can contain these links too.
     */
    private function atomLink(DOMElement $element): ?string
    {
        $namespace = in_array($element->localName, ['feed', 'entry'], true) ? null : self::ATOM;

        foreach ($this->children($element, 'link', $namespace) as $link) {
            if (in_array($link->getAttribute('rel'), ['', 'alternate'], true)) {
                $url = $this->absoluteUrl($link->getAttribute('href'), $link);

                if ($url !== null) {
                    return $url;
                }
            }
        }

        return null;
    }

    private function url(?DOMElement $element): ?string
    {
        return $element === null ? null : $this->absoluteUrl($element->textContent, $element);
    }

    /**
     * Complete a relative link and reject anything that is not a web address, such as "javascript:".
     */
    private function absoluteUrl(string $url, DOMElement $element): ?string
    {
        $url = trim($url);

        if ($url === '') {
            return null;
        }

        try {
            $uri = UriResolver::resolve(new Uri((string) $element->baseURI), new Uri($url));
        } catch (MalformedUriException) {
            return null;
        }

        return in_array($uri->getScheme(), ['http', 'https'], true) && $uri->getHost() !== '' ? (string) $uri : null;
    }

    /**
     * @param  list<string>  $names
     */
    private function date(DOMElement $element, array $names): ?CarbonImmutable
    {
        foreach ($names as $name) {
            $date = $this->parseDate->handle($this->child($element, $name)?->textContent);

            if ($date !== null) {
                return $date;
            }
        }

        return null;
    }

    /**
     * Get the HTML of an element, whether it was escaped or written as child elements.
     */
    private function html(?DOMElement $element): string
    {
        if ($element === null || $element->childElementCount === 0) {
            return trim((string) $element?->textContent);
        }

        $html = '';

        foreach ($element->childNodes as $node) {
            $html .= $element->ownerDocument?->saveHTML($node);
        }

        return trim(str_replace(' xmlns="'.self::XHTML.'"', '', $html));
    }

    /**
     * Get the first matching child, preferring one that is not empty.
     */
    private function child(DOMElement $parent, string $name, ?string $namespace = null): ?DOMElement
    {
        $children = $this->children($parent, $name, $namespace);

        foreach ($children as $child) {
            if (trim($child->textContent) !== '' || $child->childElementCount > 0) {
                return $child;
            }
        }

        return $children[0] ?? null;
    }

    /**
     * Get the matching children. Without a namespace, they must share the namespace of a feed's own elements.
     * Feeds that forget to declare a common namespace are matched by its usual prefix.
     *
     * @return list<DOMElement>
     */
    private function children(DOMElement $parent, string $name, ?string $namespace = null): array
    {
        $namespaces = $namespace !== null ? [$namespace] : [$parent->namespaceURI, $this->coreNamespace($parent)];
        $undeclaredName = $namespace !== null ? self::PREFIXES[$namespace].':'.$name : null;
        $children = [];

        foreach ($parent->childNodes as $child) {
            if (! $child instanceof DOMElement) {
                continue;
            }

            if (($child->localName === $name && in_array($child->namespaceURI, $namespaces, true))
                || ($child->namespaceURI === null && $child->localName === $undeclaredName)) {
                $children[] = $child;
            }
        }

        return $children;
    }

    /**
     * RSS 1.0 wraps its elements in a root element that belongs to another namespace.
     */
    private function coreNamespace(DOMElement $element): ?string
    {
        return $element->localName === 'RDF' ? $element->lookupNamespaceURI(null) : $element->namespaceURI;
    }
}
