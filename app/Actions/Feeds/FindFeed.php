<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;

class FindFeed
{
    public function __construct(
        private DownloadFeed $download,
        private ParseFeed $parse,
        private FindFeedUrl $findFeedUrl,
        private NormalizeFeedUrl $normalizeUrl,
    ) {}

    /**
     * Read the feed at a URL, or the feed that the web page at that URL links to. Nothing is saved.
     *
     * @throws FeedException
     */
    public function handle(string $url): FoundFeed
    {
        $url = $this->normalizeUrl->handle($url);
        $download = $this->download->handle($url);

        try {
            $parsed = $this->parse->handle((string) $download->body, $download->contentType, $download->url);
        } catch (FeedException $exception) {
            $feedUrl = $this->findFeedUrl->handle((string) $download->body, $download->url);

            if ($exception->error !== FeedError::NotAFeed || $feedUrl === null) {
                throw $exception;
            }

            $url = $this->normalizeUrl->handle($feedUrl);
            $download = $this->download->handle($url);
            $parsed = $this->parse->handle((string) $download->body, $download->contentType, $download->url);
        }

        return new FoundFeed($download->movedTo ?? $url, $download, $parsed);
    }
}
