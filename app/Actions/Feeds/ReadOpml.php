<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;
use App\Exceptions\OpmlException;
use DOMElement;
use DOMXPath;
use Illuminate\Support\Str;

/**
 * Reads the list of feeds that other feed readers export.
 *
 * @phpstan-type ListedFeed array{url: string, title: string|null, category: string|null, copies: int, error: string|null}
 */
class ReadOpml
{
    public const MAX_FEEDS = 200;

    private const MAX_CATEGORY_LENGTH = 50;

    private const MAX_TITLE_LENGTH = 255;

    public function __construct(
        private LoadFeedXml $loadXml,
        private NormalizeFeedUrl $normalizeUrl,
        private CheckPublicUrl $checkUrl,
        private FeedText $text,
    ) {}

    /**
     * Get the feeds in an OPML file, each of them once. Nothing is requested from their websites.
     *
     * A feed that cannot be used is included with the reason.
     *
     * @return non-empty-list<ListedFeed>
     *
     * @throws OpmlException
     */
    public function handle(string $contents): array
    {
        $feeds = [];

        foreach ($this->outlines($contents) as $outline) {
            $attributes = $this->attributes($outline);
            $address = $this->address($attributes);

            if ($address === null) {
                continue;
            }

            [$url, $error] = $this->check($address);

            if (isset($feeds[$url])) {
                $feeds[$url]['copies']++;

                continue;
            }

            if (count($feeds) === self::MAX_FEEDS) {
                throw new OpmlException(__('This file has more than :count feeds. Split it into smaller files and import them one by one.', ['count' => self::MAX_FEEDS]));
            }

            $feeds[$url] = [
                'url' => $url,
                'title' => $this->name($attributes, self::MAX_TITLE_LENGTH),
                'category' => $this->category($outline),
                'copies' => 1,
                'error' => $error?->value,
            ];
        }

        return $feeds === [] ? throw new OpmlException(__('There are no feeds in this file.')) : array_values($feeds);
    }

    /**
     * @return list<DOMElement>
     *
     * @throws OpmlException
     */
    private function outlines(string $contents): array
    {
        try {
            $document = $this->loadXml->handle($contents, null, '');
        } catch (FeedException) {
            $document = null;
        }

        if ($document === null || strtolower((string) $document->documentElement?->localName) !== 'opml') {
            throw new OpmlException(__('This is not an OPML file. Export your feeds from your other reader and choose the file it gives you.'));
        }

        $outlines = [];

        foreach ((new DOMXPath($document))->query('//*') ?: [] as $element) {
            if ($element instanceof DOMElement && $this->isOutline($element)) {
                $outlines[] = $element;
            }
        }

        return $outlines;
    }

    private function isOutline(DOMElement $element): bool
    {
        return strtolower((string) $element->localName) === 'outline';
    }

    /**
     * Get the attributes by their name in lower case, because readers write "xmlUrl" in different ways.
     *
     * @return array<string, string>
     */
    private function attributes(DOMElement $outline): array
    {
        $attributes = [];

        foreach ($outline->attributes as $attribute) {
            $attributes[strtolower($attribute->name)] = trim($attribute->value);
        }

        return $attributes;
    }

    /**
     * Get the address of the feed, or null when the outline is a category or something else.
     *
     * @param  array<string, string>  $attributes
     */
    private function address(array $attributes): ?string
    {
        if (isset($attributes['xmlurl'])) {
            return $attributes['xmlurl'];
        }

        return in_array(strtolower($attributes['type'] ?? ''), ['rss', 'atom'], true) ? $attributes['url'] ?? '' : null;
    }

    /**
     * @return array{string, FeedError|null}
     */
    private function check(string $address): array
    {
        try {
            $url = $this->normalizeUrl->handle($address);
            $this->checkUrl->withoutLookup($url);

            return [$url, null];
        } catch (FeedException $exception) {
            return [Str::limit($address, self::MAX_TITLE_LENGTH), $exception->error];
        }
    }

    /**
     * Get the name of the closest category around a feed. Categories cannot contain each other here.
     */
    private function category(DOMElement $outline): ?string
    {
        for ($parent = $outline->parentNode; $parent instanceof DOMElement && $this->isOutline($parent); $parent = $parent->parentNode) {
            $attributes = $this->attributes($parent);
            $name = $this->address($attributes) === null ? $this->name($attributes, self::MAX_CATEGORY_LENGTH) : null;

            if ($name !== null) {
                return $name;
            }
        }

        return null;
    }

    /**
     * @param  array<string, string>  $attributes
     */
    private function name(array $attributes, int $length): ?string
    {
        $name = $this->text->title(($attributes['title'] ?? '') ?: ($attributes['text'] ?? ''));

        return $name === '' ? null : trim(mb_substr($name, 0, $length));
    }
}
