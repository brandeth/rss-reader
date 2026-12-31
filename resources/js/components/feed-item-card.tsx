import {
    ItemImage,
    ItemMeta,
    ItemSummary,
    ItemTime,
    ItemTitle,
    ReadHere,
    ReadToggle,
    SaveToggle,
    UnreadDot,
} from '@/components/feed-item-parts';
import { FeedIcon } from '@/components/feed-icon';
import { cn } from '@/lib/utils';
import type { FeedItem, ItemLayout, ListQuery } from '@/types';

type LayoutProps = {
    item: FeedItem;
    query: ListQuery;
    /** Lists of one feed do not repeat its name and category. */
    showSource: boolean;
};

const layouts = {
    list: ListItem,
    cards: CardItem,
    compact: CompactItem,
};

export function FeedItemCard({
    item,
    layout,
    query,
    isLead = false,
}: {
    item: FeedItem;
    layout: ItemLayout;
    query: ListQuery;
    /** Show the article as the main one of its day. */
    isLead?: boolean;
}) {
    const Layout = isLead ? LeadItem : layouts[layout];

    return (
        <Layout item={item} query={query} showSource={query.list !== 'feed'} />
    );
}

function ListItem({ item, query, showSource }: LayoutProps) {
    return (
        <ArticleRow
            item={item}
            query={query}
            showSource={showSource}
            category={showSource ? item.category : null}
        />
    );
}

/**
 * The actions are next to the article. On small screens they are below each other, and "Read here" is below the summary.
 */
export function ArticleRow({
    item,
    query,
    showSource = true,
    category,
    note,
}: {
    item: FeedItem;
    query: ListQuery;
    showSource?: boolean;
    category?: string | null;
    note?: string;
}) {
    return (
        <article className="group relative grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 py-3 pr-2 pl-4 hover:bg-accent/50 md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:pl-6">
            <UnreadDot item={item} className="mt-1.5" />
            <div className="min-w-0 space-y-0.5">
                <ItemMeta
                    item={item}
                    showSource={showSource}
                    category={category}
                    note={note}
                />
                <ItemTitle item={item} search={query.search} />
                {item.summary && (
                    <ItemSummary
                        text={item.summary}
                        search={query.search}
                        className={cn(
                            'line-clamp-2',
                            !query.search && 'md:line-clamp-1',
                        )}
                    />
                )}
            </div>
            {item.hasContent && (
                <div className="col-start-2 row-start-2 pt-1 md:col-start-3 md:row-start-1 md:self-center md:pt-0">
                    <ReadHere item={item} query={query} />
                </div>
            )}
            <div className="col-start-3 row-span-2 row-start-1 flex flex-col md:col-start-4 md:row-span-1 md:flex-row md:self-center">
                <SaveToggle item={item} />
                <ReadToggle item={item} />
            </div>
        </article>
    );
}

/**
 * Most feeds do not include pictures, so one is small and next to the text. This keeps the cards in a row about as high.
 */
function CardItem({ item, query, showSource }: LayoutProps) {
    return (
        <article className="group relative flex h-full flex-col gap-2 rounded-lg border bg-card p-4 pb-2 hover:border-input">
            <CardMeta item={item} showSource={showSource} />
            <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                    <ItemTitle item={item} search={query.search} />
                    {item.summary && (
                        <ItemSummary
                            text={item.summary}
                            search={query.search}
                            className="line-clamp-3"
                        />
                    )}
                </div>
                {item.imageUrl && (
                    <ItemImage
                        key={item.imageUrl}
                        url={item.imageUrl}
                        className="mt-1 size-18 shrink-0 rounded-md border"
                    />
                )}
            </div>
            <CardActions item={item} query={query} />
        </article>
    );
}

/**
 * The newest article of a day, over the full width of the cards. A picture is next to the text when there is room.
 */
function LeadItem({ item, query, showSource }: LayoutProps) {
    return (
        <article className="group @container relative overflow-hidden rounded-lg border bg-card hover:border-input">
            <div className="flex flex-col @2xl:flex-row-reverse">
                {item.imageUrl && (
                    <ItemImage
                        key={item.imageUrl}
                        url={item.imageUrl}
                        className="aspect-video w-full border-b @2xl:w-2/5 @2xl:border-b-0 @2xl:border-l"
                    />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-2 p-4 pb-2 @2xl:gap-3 @2xl:p-6 @2xl:pb-4">
                    <CardMeta item={item} showSource={showSource} />
                    <ItemTitle
                        item={item}
                        search={query.search}
                        className="max-w-content font-editorial text-xl text-balance @2xl:text-2xl"
                    />
                    {item.summary && (
                        <ItemSummary
                            text={item.summary}
                            search={query.search}
                            className="line-clamp-4 max-w-content @2xl:text-base"
                        />
                    )}
                    <CardActions item={item} query={query} />
                </div>
            </div>
        </article>
    );
}

function CardMeta({ item, showSource }: Omit<LayoutProps, 'query'>) {
    return (
        <div className="flex items-center gap-2">
            <ItemMeta item={item} showSource={showSource} className="flex-1" />
            <UnreadDot item={item} />
        </div>
    );
}

function CardActions({ item, query }: Omit<LayoutProps, 'showSource'>) {
    return (
        <div className="mt-auto -mr-2 flex items-center gap-3">
            <ReadHere item={item} query={query} />
            <div className="ml-auto flex">
                <SaveToggle item={item} />
                <ReadToggle item={item} />
            </div>
        </div>
    );
}

/**
 * One line per article. On small screens the source moves below the title, which can take two lines.
 */
function CompactItem({ item, query, showSource }: LayoutProps) {
    return (
        <article className="group relative flex min-h-11 items-center gap-3 py-1 pr-2 pl-4 -outline-offset-2 outline-ring hover:bg-accent/50 has-[[data-item-link]:focus-visible]:outline-2 md:pl-6">
            <UnreadDot item={item} />
            {showSource && (
                <p className="hidden w-40 shrink-0 items-center gap-2 text-sm text-muted-foreground md:flex">
                    <FeedIcon url={item.source.iconUrl} />
                    <span className="truncate">{item.source.title}</span>
                </p>
            )}
            <div className="min-w-0 flex-1">
                <ItemTitle
                    item={item}
                    search={query.search}
                    className="line-clamp-2 text-sm md:block md:truncate"
                />
                <ItemMeta
                    item={item}
                    showSource={showSource}
                    className="text-xs md:hidden"
                />
            </div>
            <p className="hidden shrink-0 text-sm text-muted-foreground md:block">
                <ItemTime item={item} />
            </p>
            <div className="flex w-27 shrink-0 justify-end pointer-coarse:w-auto">
                <ReadHere item={item} query={query} isIcon />
                <SaveToggle item={item} />
                <ReadToggle item={item} />
            </div>
        </article>
    );
}
