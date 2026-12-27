<?php

namespace App\Http\Controllers;

use App\Actions\Feeds\ImportFeeds;
use App\Actions\Feeds\ReadOpml;
use App\Enums\FeedError;
use App\Exceptions\OpmlException;
use App\Http\Requests\UploadOpmlRequest;
use App\Http\Resources\SubscriptionResource;
use App\Models\Subscription;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Imports the feeds that someone followed in another reader.
 *
 * Only the list that was read from the file is kept, in the session, until it is imported.
 *
 * @phpstan-import-type ListedFeed from ReadOpml
 */
class FeedImportController extends Controller
{
    private const LISTED = 'feed_import.listed';

    private const RESULT = 'feed_import.result';

    /**
     * Show the form to choose a file.
     */
    public function create(): Response
    {
        return Inertia::render('feeds/import');
    }

    /**
     * Read a file and show what is in it, without adding anything yet.
     *
     * @throws ValidationException
     */
    public function upload(UploadOpmlRequest $request, ReadOpml $readOpml): RedirectResponse
    {
        try {
            $listed = $readOpml->handle((string) $request->file('file')?->getContent());
        } catch (OpmlException $exception) {
            throw ValidationException::withMessages(['file' => $exception->getMessage()]);
        }

        $request->session()->put(self::LISTED, $listed);

        return to_route('feed-import.preview');
    }

    /**
     * Show which feeds would be added.
     */
    public function preview(Request $request, ImportFeeds $importFeeds): Response|RedirectResponse
    {
        /** @var list<ListedFeed>|null $listed */
        $listed = $request->session()->get(self::LISTED);

        if ($listed === null) {
            return to_route('feed-import.create');
        }

        $followed = $importFeeds->followed($request->user(), $listed);

        return Inertia::render('feeds/import-preview', [
            'feeds' => array_map(fn (array $feed): array => [
                'url' => $feed['url'],
                'title' => $feed['title'],
                'category' => $feed['category'],
                'copies' => $feed['copies'],
                'isFollowed' => in_array($feed['url'], $followed, true),
                'problem' => $this->explain($feed['error']),
            ], $listed),
            'room' => Subscription::roomFor($request->user()),
            'maxFeeds' => Subscription::MAX_PER_USER,
        ]);
    }

    /**
     * Follow the feeds from the preview.
     *
     * @throws ValidationException
     */
    public function store(Request $request, ImportFeeds $importFeeds): RedirectResponse
    {
        /** @var list<ListedFeed>|null $listed */
        $listed = $request->session()->get(self::LISTED);

        if ($listed === null) {
            return to_route('feed-import.create');
        }

        try {
            $subscriptions = $importFeeds->handle($request->user(), $listed);
        } catch (OpmlException $exception) {
            throw ValidationException::withMessages(['import' => $exception->getMessage()]);
        }

        $invalid = array_values(array_filter($listed, fn (array $feed): bool => $feed['error'] !== null));

        $request->session()->forget(self::LISTED);
        $request->session()->put(self::RESULT, [
            'added' => $subscriptions->pluck('id')->all(),
            'skipped' => array_sum(array_column($listed, 'copies')) - $subscriptions->count() - array_sum(array_column($invalid, 'copies')),
            'invalid' => $invalid,
        ]);

        return to_route('feed-import.result');
    }

    /**
     * Show what was added, and which feeds turn out to work while they are checked in the background.
     */
    public function result(Request $request): Response|RedirectResponse
    {
        /** @var array{added: list<int>, skipped: int, invalid: list<ListedFeed>}|null $result */
        $result = $request->session()->get(self::RESULT);

        if ($result === null) {
            return to_route('feed-import.create');
        }

        return Inertia::render('feeds/import-result', [
            'feeds' => fn (): array => SubscriptionResource::collection(
                $request->user()->subscriptions()->with('feed')->whereKey($result['added'])->orderBy('id')->get(),
            )->resolve($request),
            'skipped' => $result['skipped'],
            'invalid' => array_map(fn (array $feed): array => [
                'url' => $feed['url'],
                'title' => $feed['title'],
                'problem' => $this->explain($feed['error']),
            ], $result['invalid']),
        ]);
    }

    private function explain(?string $error): ?string
    {
        return $error === null ? null : FeedError::from($error)->message();
    }
}
