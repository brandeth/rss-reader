<?php

namespace App\Enums;

enum FeedError: string
{
    case InvalidUrl = 'invalid_url';
    case BlockedAddress = 'blocked_address';
    case Unreachable = 'unreachable';
    case Timeout = 'timeout';
    case UntrustedCertificate = 'untrusted_certificate';
    case AccessDenied = 'access_denied';
    case NotFound = 'not_found';
    case Gone = 'gone';
    case RateLimited = 'rate_limited';
    case ServerError = 'server_error';
    case UnexpectedResponse = 'unexpected_response';
    case TooManyRedirects = 'too_many_redirects';
    case TooLarge = 'too_large';
    case NotAFeed = 'not_a_feed';
    case Malformed = 'malformed';

    /**
     * Get an explanation that can be shown to the reader.
     */
    public function message(): string
    {
        return match ($this) {
            self::InvalidUrl => 'This is not a valid web address. It should start with http:// or https://.',
            self::BlockedAddress => 'This address cannot be used. Feeds must be on a public website.',
            self::Unreachable => 'The website could not be reached.',
            self::Timeout => 'The website took too long to respond.',
            self::UntrustedCertificate => 'A secure connection failed because the website\'s certificate could not be verified.',
            self::AccessDenied => 'The website does not allow access to this feed.',
            self::NotFound => 'There is no feed at this address.',
            self::Gone => 'The website has permanently removed this feed.',
            self::RateLimited => 'The website is limiting how often this feed can be checked.',
            self::ServerError => 'The website had a problem sending this feed.',
            self::UnexpectedResponse => 'The website sent an unexpected response.',
            self::TooManyRedirects => 'This address redirects too many times.',
            self::TooLarge => 'This feed is too large to read.',
            self::NotAFeed => 'This address does not contain an RSS or Atom feed.',
            self::Malformed => 'This feed is damaged and could not be read.',
        };
    }
}
