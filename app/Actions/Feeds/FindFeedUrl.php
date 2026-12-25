<?php

namespace App\Actions\Feeds;

use DOMDocument;
use DOMElement;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;

class FindFeedUrl
{
    private const TYPES = ['application/rss+xml', 'application/atom+xml', 'application/rdf+xml'];

    /**
     * Find the feed that a web page links to, so that people can paste the address of a website.
     */
    public function handle(string $html, string $url): ?string
    {
        if (trim($html) === '') {
            return null;
        }

        $previous = libxml_use_internal_errors(true);
        $document = new DOMDocument;
        $document->loadHTML($html, LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        foreach ($document->getElementsByTagName('link') as $link) {
            if ($this->isFeedLink($link)) {
                try {
                    return (string) UriResolver::resolve(new Uri($url), new Uri(trim($link->getAttribute('href'))));
                } catch (MalformedUriException) {
                    continue;
                }
            }
        }

        return null;
    }

    private function isFeedLink(DOMElement $link): bool
    {
        $relations = preg_split('/\s+/', strtolower($link->getAttribute('rel'))) ?: [];

        return in_array('alternate', $relations, true)
            && in_array(strtolower(trim($link->getAttribute('type'))), self::TYPES, true)
            && trim($link->getAttribute('href')) !== '';
    }
}
