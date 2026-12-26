<?php

namespace App\Actions\Feeds;

use DOMElement;
use DOMXPath;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;

/**
 * Finds the picture that represents an item in a feed.
 */
class FindItemImage
{
    /** Smaller pictures are icons, badges or avatars. */
    private const MIN_WIDTH = 100;

    private const MAX_URL_LENGTH = 2048;

    private const EMOJI = '#^(?:https?:)?//s\.w\.org/#i';

    /**
     * Get the picture that the feed names for the item, or the first one in its text.
     *
     * @param  string  $html  The text of the item.
     * @param  string  $base  The address that relative links start from.
     */
    public function handle(DOMElement $item, string $html, string $base): ?string
    {
        foreach ([...$this->namedImages($item), ...$this->inlineImages($html)] as $source) {
            $url = $this->absoluteUrl($source, $base);

            if ($url !== null) {
                return $url;
            }
        }

        return null;
    }

    /**
     * Get the pictures from the Media RSS and enclosure elements, best first.
     *
     * @return list<string>
     */
    private function namedImages(DOMElement $item): array
    {
        $media = [];
        $others = [];

        foreach ($this->find($item, './/*[name()="media:content"]') as $element) {
            if ($this->isImage($element) && ! $this->isSmall($element)) {
                $media[] = ['url' => $element->getAttribute('url'), 'width' => (int) $element->getAttribute('width')];
            }
        }

        foreach ($this->find($item, './/*[name()="media:thumbnail"]') as $element) {
            if (! $this->isSmall($element)) {
                $others[] = $element->getAttribute('url');
            }
        }

        foreach ($this->find($item, './*[local-name()="enclosure"] | ./*[local-name()="link" and @rel="enclosure"]') as $element) {
            if (str_starts_with($element->getAttribute('type'), 'image/')) {
                $others[] = $element->getAttribute('url') ?: $element->getAttribute('href');
            }
        }

        usort($media, fn (array $a, array $b): int => $b['width'] <=> $a['width']);

        return [...array_column($media, 'url'), ...$others];
    }

    /**
     * @return list<string>
     */
    private function inlineImages(string $html): array
    {
        preg_match_all('/<img\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>/i', $html, $matches);
        $sources = [];

        foreach ($matches[0] as $tag) {
            $width = $this->attribute($tag, 'width');
            $height = $this->attribute($tag, 'height');
            $source = $this->attribute($tag, 'src');

            // Images that load while scrolling only have a placeholder as their source.
            if ($source === '' || str_starts_with($source, 'data:')) {
                $source = $this->attribute($tag, 'data-src') ?: $this->attribute($tag, 'data-lazy-src');
            }

            $isSmall = (is_numeric($width) && $width < self::MIN_WIDTH) || (is_numeric($height) && $height <= 2);

            if (! $isSmall && preg_match(PrepareArticle::TRACKERS, $source) !== 1 && preg_match(self::EMOJI, $source) !== 1) {
                $sources[] = $source;
            }
        }

        return $sources;
    }

    private function isImage(DOMElement $element): bool
    {
        $medium = $element->getAttribute('medium');
        $type = $element->getAttribute('type');

        if ($medium !== '' || $type !== '') {
            return $medium === 'image' || str_starts_with($type, 'image/');
        }

        return preg_match('/\.(?:avif|gif|jpe?g|png|webp)(?:\?|$)/i', $element->getAttribute('url')) === 1;
    }

    private function isSmall(DOMElement $element): bool
    {
        $width = $element->getAttribute('width');

        return is_numeric($width) && $width < self::MIN_WIDTH;
    }

    private function attribute(string $tag, string $name): string
    {
        $isFound = preg_match('/\s'.$name.'\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))/i', $tag, $matches) === 1;

        return $isFound ? trim(html_entity_decode(implode('', array_slice($matches, 1)), ENT_QUOTES | ENT_HTML5, 'UTF-8')) : '';
    }

    private function absoluteUrl(string $source, string $base): ?string
    {
        if (trim($source) === '') {
            return null;
        }

        try {
            $url = UriResolver::resolve(new Uri($base), new Uri(trim($source)));
        } catch (MalformedUriException) {
            return null;
        }

        $isUsable = in_array($url->getScheme(), ['http', 'https'], true)
            && $url->getHost() !== ''
            && strlen((string) $url) <= self::MAX_URL_LENGTH;

        return $isUsable ? (string) $url : null;
    }

    /**
     * @return list<DOMElement>
     */
    private function find(DOMElement $item, string $query): array
    {
        if ($item->ownerDocument === null) {
            return [];
        }

        $elements = [];

        foreach ((new DOMXPath($item->ownerDocument))->query($query, $item) ?: [] as $node) {
            if ($node instanceof DOMElement) {
                $elements[] = $node;
            }
        }

        return $elements;
    }
}
