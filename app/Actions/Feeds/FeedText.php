<?php

namespace App\Actions\Feeds;

use Illuminate\Support\Str;

class FeedText
{
    private const MAX_TEASER_LENGTH = 1000;

    private const INLINE_TAGS = 'a|abbr|b|cite|code|em|i|mark|q|small|span|strong|sub|sup|u';

    /**
     * Get the plain text of an HTML fragment.
     */
    public function plain(?string $html): string
    {
        $html = (string) preg_replace('/<!--.*?-->|<(script|style)\b[^>]*>.*?<\/\1>/is', ' ', (string) $html);
        $html = (string) preg_replace('/<\/?(?:'.self::INLINE_TAGS.')\b[^>]*>/i', '', $html);
        $html = (string) preg_replace('/<[a-z\/!?][^>]*>/i', ' ', $html);

        return $this->squish($this->decode($html));
    }

    /**
     * Get the plain text of a title.
     *
     * Titles such as "Using the <details> element" are common, so a tag is only
     * treated as markup when it is an inline tag that is also closed.
     */
    public function title(?string $html): string
    {
        $title = (string) preg_replace('/<br\s*\/?>/i', ' ', (string) $html);

        do {
            $title = (string) preg_replace('/<('.self::INLINE_TAGS.')(?:\s[^>]*)?>(.*?)<\/\1>/is', '$2', $title, count: $replaced);
        } while ($replaced > 0);

        return $this->squish($this->decode($title));
    }

    /**
     * Get a short plain text excerpt of an HTML fragment.
     */
    public function excerpt(string $plain, int $length): string
    {
        return Str::limit($this->withoutLinkText($plain), $length, '…', preserveWords: true);
    }

    /**
     * Leave out text that only points to the article or its comments, which the title already does.
     */
    public function withoutLinkText(string $plain): string
    {
        $plain = (string) preg_replace([
            '/\s*The post .{1,300}? (?:appeared first|first appeared) on .{1,100}$/su',
            '/(?:^|\s+)Continue reading on [^»]{1,100}»$/u',
            '/(?:^|\s+)(?:Article URL: \S+\s+)?Comments URL: https?:\/\/\S+(?:\s+(?:Points:|#).{0,40})?$/u',
        ], '', $plain);

        return preg_match('/^(?:https?:\/\/\S++\s*+)++$/u', $plain) === 1 ? '' : $plain;
    }

    /**
     * Tell whether a short text only invites people to read the rest on the website.
     */
    public function isTeaser(string $plain): bool
    {
        return mb_strlen($plain) < self::MAX_TEASER_LENGTH
            && preg_match('/(?:…|\.\.\.|\[…\]|(?:read more|keep reading|continue reading\b.{0,60}|read (?:the )?(?:full|rest)\b.{0,30})[\s.»→>]*)$/iu', $plain) === 1;
    }

    private function decode(string $text): string
    {
        return html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }

    private function squish(string $text): string
    {
        return Str::squish($text);
    }
}
