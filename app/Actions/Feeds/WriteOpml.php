<?php

namespace App\Actions\Feeds;

use App\Models\Subscription;
use App\Models\User;
use DOMDocument;
use DOMElement;
use Illuminate\Support\Collection;

class WriteOpml
{
    /**
     * Write the user's feeds and categories as an OPML file, which other feed readers can import.
     */
    public function handle(User $user): string
    {
        $subscriptions = $user->subscriptions()->with('feed')->get()
            ->sortBy(fn (Subscription $subscription): string => $subscription->title(), SORT_NATURAL | SORT_FLAG_CASE)
            ->groupBy(fn (Subscription $subscription): int => $subscription->category_id ?? 0);

        $document = new DOMDocument('1.0', 'UTF-8');
        $document->formatOutput = true;

        $opml = $this->append($document, $document, 'opml', ['version' => '2.0']);
        $head = $this->append($document, $opml, 'head');
        $this->append($document, $head, 'title')->textContent = __('Feeds from :app', ['app' => config()->string('app.name')]);
        $this->append($document, $head, 'dateCreated')->textContent = now()->toRfc2822String();
        $body = $this->append($document, $opml, 'body');

        foreach ($user->categories()->orderBy('position')->orderBy('id')->get() as $category) {
            $outline = $this->append($document, $body, 'outline', ['text' => $category->name, 'title' => $category->name]);
            $this->appendFeeds($document, $outline, $subscriptions->get($category->id));
        }

        $this->appendFeeds($document, $body, $subscriptions->get(0));

        return (string) $document->saveXML();
    }

    /**
     * @param  Collection<int, Subscription>|null  $subscriptions
     */
    private function appendFeeds(DOMDocument $document, DOMElement $parent, ?Collection $subscriptions): void
    {
        foreach ($subscriptions ?? [] as $subscription) {
            $this->append($document, $parent, 'outline', array_filter([
                'type' => 'rss',
                'text' => $subscription->title(),
                'title' => $subscription->title(),
                'xmlUrl' => $subscription->feed->url,
                'htmlUrl' => $subscription->feed->site_url,
            ]));
        }
    }

    /**
     * @param  array<string, string>  $attributes
     */
    private function append(DOMDocument $document, DOMDocument|DOMElement $parent, string $name, array $attributes = []): DOMElement
    {
        $element = $document->createElement($name);

        foreach ($attributes as $attribute => $value) {
            // XML has no way to write control characters, so they would make the file unreadable.
            $element->setAttribute($attribute, (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $value));
        }

        $parent->appendChild($element);

        return $element;
    }
}
