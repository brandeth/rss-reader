<?php

namespace App\Actions\Feeds;

use App\Enums\FeedError;
use App\Exceptions\FeedException;
use GuzzleHttp\Psr7\Exception\MalformedUriException;
use GuzzleHttp\Psr7\Uri;
use Symfony\Component\HttpFoundation\IpUtils;

class CheckPublicUrl
{
    private const PORTS = ['http' => 80, 'https' => 443];

    /**
     * Ranges that PHP considers public but that are not ordinary websites.
     */
    private const BLOCKED_IPV4 = ['192.88.99.0/24', '224.0.0.0/4'];

    private const PUBLIC_IPV6 = '2000::/3';

    private const BLOCKED_IPV6 = ['3fff::/20'];

    public function __construct(private HostResolver $resolver) {}

    /**
     * Make sure a URL is on the public internet, so that a feed cannot be used to reach private servers.
     *
     * The request must then connect to one of the returned addresses. Looking the host up
     * again would let its owner switch to a private address after this check.
     *
     * @throws FeedException
     */
    public function handle(string $url): PublicUrl
    {
        $uri = $this->withoutLookup($url);
        $host = $uri->getHost();
        $port = self::PORTS[$uri->getScheme()];
        $addresses = $this->literalAddress($host) ?? $this->resolver->resolve($host);

        if ($addresses === []) {
            throw new FeedException(FeedError::Unreachable);
        }

        foreach ($addresses as $address) {
            if (! $this->isPublic($address)) {
                throw new FeedException(FeedError::BlockedAddress);
            }
        }

        return new PublicUrl((string) $uri, $host, $port, $addresses);
    }

    /**
     * Check everything about a URL that does not depend on where its host is now.
     *
     * This is not enough to make a request, but it finds most addresses that can never be used.
     *
     * @throws FeedException
     */
    public function withoutLookup(string $url): Uri
    {
        $uri = $this->parse($url);
        $host = $uri->getHost();

        if ($uri->getPort() !== null || $uri->getUserInfo() !== '') {
            throw new FeedException(FeedError::BlockedAddress);
        }

        $literal = $this->literalAddress($host);

        if ($literal === null && preg_match('/(^|\.)(\d+|0x[0-9a-f]*)$/i', $host)) {
            throw new FeedException(FeedError::BlockedAddress);
        }

        if ($literal !== null && ! $this->isPublic($literal[0])) {
            throw new FeedException(FeedError::BlockedAddress);
        }

        return $uri;
    }

    /**
     * Get the IP address that is written instead of a host name, if any.
     *
     * @return array{string}|null
     */
    private function literalAddress(string $host): ?array
    {
        $literal = trim($host, '[]');

        return filter_var($literal, FILTER_VALIDATE_IP) !== false ? [$literal] : null;
    }

    /**
     * @throws FeedException
     */
    private function parse(string $url): Uri
    {
        $url = trim($url);

        if (preg_match('/[\s\\\\\x00-\x1F\x7F]/', $url)) {
            throw new FeedException(FeedError::InvalidUrl);
        }

        try {
            $uri = new Uri($url);
            $host = rtrim($uri->getHost(), '.');

            if (preg_match('/[^\x00-\x7F]/', rawurldecode($host))) {
                $host = (string) idn_to_ascii(rawurldecode($host), IDNA_DEFAULT, INTL_IDNA_VARIANT_UTS46);
            }

            $uri = $uri->withHost($host)->withFragment('');
        } catch (MalformedUriException $exception) {
            throw new FeedException(FeedError::InvalidUrl, previous: $exception);
        }

        $isValidHost = preg_match('/^(\[[0-9a-f:.]+\]|[a-z0-9_]([a-z0-9._-]*[a-z0-9])?)$/i', $uri->getHost()) === 1;

        if (! array_key_exists($uri->getScheme(), self::PORTS) || ! $isValidHost) {
            throw new FeedException(FeedError::InvalidUrl);
        }

        return $uri;
    }

    private function isPublic(string $address): bool
    {
        if (filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_GLOBAL_RANGE) === false) {
            return false;
        }

        return str_contains($address, ':')
            ? IpUtils::checkIp($address, self::PUBLIC_IPV6) && ! IpUtils::checkIp($address, self::BLOCKED_IPV6)
            : ! IpUtils::checkIp($address, self::BLOCKED_IPV4);
    }
}
