<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;
use GuzzleHttp\Exception\GuzzleException;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;
use Illuminate\Http\Client\HttpClientException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Throwable;

class DownloadFeed
{
    public const MAX_BYTES = 8 * 1024 * 1024;

    private const FEED_TYPES = 'application/atom+xml, application/rss+xml, application/rdf+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5';

    private const MAX_REDIRECTS = 5;

    private const TIMEOUT_SECONDS = 10;

    private const CONNECT_TIMEOUT_SECONDS = 5;

    public function __construct(private CheckPublicUrl $checkUrl) {}

    /**
     * Download a feed, or learn that it has not changed since the given validators were issued.
     *
     * Redirects are followed by hand so that every address is checked before it is requested.
     *
     * @throws FeedException
     */
    public function handle(
        string $url,
        ?string $etag = null,
        ?string $lastModified = null,
        string $accept = self::FEED_TYPES,
        int $maxBytes = self::MAX_BYTES,
    ): DownloadedFeed {
        $deadline = microtime(true) + self::TIMEOUT_SECONDS;
        $movedTo = null;
        $hasOnlyMoved = true;

        for ($redirects = 0; $redirects <= self::MAX_REDIRECTS; $redirects++) {
            $target = $this->checkUrl->handle($url);
            $response = $this->send($target, $etag, $lastModified, $accept, $maxBytes, $deadline);

            if (! in_array($response->status(), [301, 302, 303, 307, 308], true)) {
                $this->ensureSuccessful($response);

                return new DownloadedFeed(
                    body: $response->status() === 304 ? null : $this->body($response, $maxBytes),
                    contentType: $response->header('Content-Type') ?: null,
                    url: $target->url,
                    movedTo: $movedTo,
                    etag: $response->header('ETag') ?: null,
                    lastModified: $response->header('Last-Modified') ?: null,
                    maxAge: $this->maxAge($response),
                );
            }

            $url = $this->redirectTarget($response, $target->url);
            $hasOnlyMoved = $hasOnlyMoved && in_array($response->status(), [301, 308], true);
            $movedTo = $hasOnlyMoved ? $url : $movedTo;
        }

        throw new FeedException(FeedError::TooManyRedirects);
    }

    /**
     * @throws FeedException
     */
    private function send(PublicUrl $target, ?string $etag, ?string $lastModified, string $accept, int $maxBytes, float $deadline): Response
    {
        $remaining = $deadline - microtime(true);

        if ($remaining <= 0) {
            throw new FeedException(FeedError::Timeout);
        }

        try {
            return Http::withUserAgent(config()->string('feeds.user_agent'))
                ->withHeaders(array_filter([
                    'Accept' => $accept,
                    'Accept-Encoding' => 'gzip',
                    'If-None-Match' => $etag,
                    'If-Modified-Since' => $lastModified,
                ]))
                ->connectTimeout(min($remaining, self::CONNECT_TIMEOUT_SECONDS))
                ->timeout($remaining)
                ->withoutRedirecting()
                ->withOptions([
                    'curl' => [CURLOPT_RESOLVE => [$target->host.':'.$target->port.':'.implode(',', $target->addresses)]],
                    'decode_content' => false,
                    'progress' => function (int $total, int $downloaded) use ($maxBytes): void {
                        if (max($total, $downloaded) > $maxBytes) {
                            throw new FeedException(FeedError::TooLarge);
                        }
                    },
                    'proxy' => '',
                ])
                ->get($target->url);
        } catch (HttpClientException|GuzzleException $exception) {
            throw new FeedException($this->connectionError($exception), previous: $exception);
        }
    }

    /**
     * @throws FeedException
     */
    private function ensureSuccessful(Response $response): void
    {
        $error = match (true) {
            $response->successful(), $response->status() === 304 => null,
            in_array($response->status(), [401, 402, 403, 451], true) => FeedError::AccessDenied,
            $response->status() === 404 => FeedError::NotFound,
            $response->status() === 410 => FeedError::Gone,
            $response->status() === 429 => FeedError::RateLimited,
            $response->serverError() => FeedError::ServerError,
            default => FeedError::UnexpectedResponse,
        };

        if ($error !== null) {
            throw new FeedException($error, $this->retryAfter($response));
        }
    }

    /**
     * Get the decompressed body, refusing files that grow past the limit.
     *
     * @throws FeedException
     */
    private function body(Response $response, int $maxBytes): string
    {
        $body = $response->body();

        if (str_starts_with($body, "\x1F\x8B")) {
            $body = @gzdecode($body, $maxBytes) ?: throw new FeedException(FeedError::TooLarge);
        }

        if (strlen($body) > $maxBytes) {
            throw new FeedException(FeedError::TooLarge);
        }

        return $body;
    }

    /**
     * @throws FeedException
     */
    private function redirectTarget(Response $response, string $url): string
    {
        $location = $response->header('Location');

        if ($location === '') {
            throw new FeedException(FeedError::UnexpectedResponse);
        }

        try {
            return (string) UriResolver::resolve(new Uri($url), new Uri($location));
        } catch (MalformedUriException $exception) {
            throw new FeedException(FeedError::InvalidUrl, previous: $exception);
        }
    }

    private function maxAge(Response $response): ?int
    {
        return preg_match('/\bmax-age=(\d{1,9})/i', $response->header('Cache-Control'), $matches) ? (int) $matches[1] : null;
    }

    private function retryAfter(Response $response): ?int
    {
        $value = $response->header('Retry-After');

        if ($value === '') {
            return null;
        }

        if (ctype_digit($value)) {
            return (int) substr($value, 0, 9);
        }

        try {
            return max(0, (int) now()->diffInSeconds(Carbon::parse($value)));
        } catch (Throwable) {
            return null;
        }
    }

    private function connectionError(Throwable $exception): FeedError
    {
        for ($cause = $exception; $cause !== null; $cause = $cause->getPrevious()) {
            if ($cause instanceof FeedException) {
                return $cause->error;
            }
        }

        preg_match('/cURL error (\d+)/', $exception->getMessage(), $matches);

        return match ((int) ($matches[1] ?? 0)) {
            CURLE_OPERATION_TIMEDOUT => FeedError::Timeout,
            CURLE_SSL_PEER_CERTIFICATE => FeedError::UntrustedCertificate,
            default => FeedError::Unreachable,
        };
    }
}
