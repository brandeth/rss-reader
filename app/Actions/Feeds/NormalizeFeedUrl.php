<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;
use App\Models\Feed;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;

class NormalizeFeedUrl
{
    /**
     * Complete an address such as "example.com" and write it the same way every time.
     *
     * @throws FeedException
     */
    public function handle(string $url): string
    {
        $url = trim($url);

        if (! preg_match('#^[a-z][a-z0-9+.-]*:#i', $url)) {
            $url = 'https://'.ltrim($url, '/');
        }

        try {
            $url = (string) (new Uri($url))->withFragment('');
        } catch (MalformedUriException $exception) {
            throw new FeedException(FeedError::InvalidUrl, previous: $exception);
        }

        return strlen($url) <= Feed::MAX_URL_LENGTH ? $url : throw new FeedException(FeedError::InvalidUrl);
    }
}
