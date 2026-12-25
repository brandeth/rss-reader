<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;
use DOMDocument;

class LoadFeedXml
{
    /**
     * Load a feed as an XML document, repairing common mistakes when it is not well-formed.
     *
     * @param  string|null  $contentType  The Content-Type header, used as a hint for the encoding.
     *
     * @throws FeedException
     */
    public function handle(string $body, ?string $contentType, string $url): DOMDocument
    {
        $xml = $this->withoutProlog($this->toUtf8($body, $contentType));

        $document = $this->load($xml) ?? $this->load($this->repair($xml), LIBXML_RECOVER);

        if ($document === null || $document->documentElement === null) {
            throw new FeedException(
                preg_match('/<(rss|feed|rdf:RDF)[\s>]/', $xml) ? FeedError::Malformed : FeedError::NotAFeed,
            );
        }

        $document->documentURI = $url;

        return $document;
    }

    /**
     * Load the document without network access or entity support.
     *
     * Refusing every document type rules out XML entity attacks.
     */
    private function load(string $xml, int $options = 0): ?DOMDocument
    {
        if ($xml === '') {
            return null;
        }

        $previous = libxml_use_internal_errors(true);

        try {
            $document = new DOMDocument;
            $loaded = $document->loadXML('<?xml version="1.0" encoding="UTF-8"?>'.$xml, LIBXML_NONET | $options);

            return $loaded && $document->doctype === null ? $document : null;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }
    }

    /**
     * Convert the feed to UTF-8.
     *
     * Feeds often declare the wrong encoding, so valid UTF-8 always wins and Windows-1252 is the fallback.
     */
    private function toUtf8(string $body, ?string $contentType): string
    {
        foreach (["\xEF\xBB\xBF" => 'UTF-8', "\xFE\xFF" => 'UTF-16BE', "\xFF\xFE" => 'UTF-16LE'] as $mark => $encoding) {
            if (str_starts_with($body, $mark)) {
                return mb_scrub(mb_convert_encoding(substr($body, strlen($mark)), 'UTF-8', $encoding), 'UTF-8');
            }
        }

        $encoding = $this->declaredEncoding($body, $contentType);
        $isMultibyteAscii = preg_match('/^(iso-2022|utf-7|utf-16|utf-32|hz)/', $encoding) === 1;

        if (! $isMultibyteAscii && mb_check_encoding($body, 'UTF-8')) {
            return $body;
        }

        if (in_array($encoding, ['', 'utf-8', 'utf8', 'us-ascii', 'iso-8859-1', 'latin1'], true)) {
            $encoding = 'windows-1252';
        }

        $converted = @iconv($encoding, 'UTF-8//IGNORE', $body);

        return mb_scrub($converted !== false && $converted !== '' ? $converted : mb_convert_encoding($body, 'UTF-8', 'Windows-1252'), 'UTF-8');
    }

    private function declaredEncoding(string $body, ?string $contentType): string
    {
        if (preg_match('/<\?xml[^>]*encoding\s*=\s*["\']([\w.:-]+)["\']/i', substr($body, 0, 500), $matches)) {
            return strtolower($matches[1]);
        }

        return preg_match('/charset\s*=\s*["\']?([\w.:-]+)/i', (string) $contentType, $matches) ? strtolower($matches[1]) : '';
    }

    /**
     * Remove everything before the root element, along with characters that XML does not allow.
     */
    private function withoutProlog(string $xml): string
    {
        $xml = $this->withoutDeclarations((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $xml));

        return preg_match('/<[a-z]/i', $xml, $matches, PREG_OFFSET_CAPTURE) ? substr($xml, $matches[0][1]) : '';
    }

    /**
     * Remove comments, processing instructions and the document type that come before the root element.
     */
    private function withoutDeclarations(string $xml): string
    {
        $offset = 0;

        while (($start = strpos($xml, '<', $offset)) !== false) {
            $end = match (true) {
                substr_compare($xml, '<!--', $start, 4) === 0 => $this->after($xml, '-->', $start),
                substr_compare($xml, '<?', $start, 2) === 0 => $this->after($xml, '?>', $start),
                substr_compare($xml, '<!DOCTYPE', $start, 9, true) === 0 => $this->afterDoctype($xml, $start),
                default => null,
            };

            if ($end === null) {
                break;
            }

            $offset = $end;
        }

        return substr($xml, $offset);
    }

    private function after(string $xml, string $needle, int $offset): ?int
    {
        $position = strpos($xml, $needle, $offset);

        return $position === false ? null : $position + strlen($needle);
    }

    private function afterDoctype(string $xml, int $offset): ?int
    {
        $close = strpos($xml, '>', $offset);
        $subset = strpos($xml, '[', $offset);

        if ($close !== false && $subset !== false && $subset < $close) {
            return preg_match('/\]\s*>/', $xml, $matches, PREG_OFFSET_CAPTURE, $subset)
                ? $matches[0][1] + strlen($matches[0][0])
                : null;
        }

        return $close === false ? null : $close + 1;
    }

    /**
     * Fix HTML entities and bare ampersands outside CDATA sections, which would otherwise lose text.
     */
    private function repair(string $xml): string
    {
        $repaired = '';
        $offset = 0;

        while (($start = strpos($xml, '<![CDATA[', $offset)) !== false) {
            $end = $this->after($xml, ']]>', $start) ?? strlen($xml);
            $repaired .= $this->repairEntities(substr($xml, $offset, $start - $offset)).substr($xml, $start, $end - $start);
            $offset = $end;
        }

        return $repaired.$this->repairEntities(substr($xml, $offset));
    }

    private function repairEntities(string $xml): string
    {
        $xml = (string) preg_replace_callback('/&([a-z][a-z0-9]*);/i', function (array $matches): string {
            if (in_array($matches[1], ['amp', 'lt', 'gt', 'quot', 'apos'], true)) {
                return $matches[0];
            }

            return htmlspecialchars(html_entity_decode($matches[0], ENT_QUOTES | ENT_HTML5, 'UTF-8'), ENT_QUOTES | ENT_XML1, 'UTF-8');
        }, $xml);

        return (string) preg_replace('/&(?!(?:[a-z][a-z0-9]*|#\d+|#x[0-9a-f]+);)/i', '&amp;', $xml);
    }
}
