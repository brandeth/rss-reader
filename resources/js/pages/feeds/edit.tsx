import { Form, Head, Link } from '@inertiajs/react';
import SubscriptionController from '@/actions/App/Http/Controllers/SubscriptionController';
import { CategoryField } from '@/components/category-field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { index } from '@/routes/subscriptions';
import type { CategoryOption, FeedDetails } from '@/types';

export default function EditFeed({
    feed,
    categories,
}: {
    feed: FeedDetails;
    categories: CategoryOption[];
}) {
    return (
        <>
            <Head title={`Edit ${feed.title}`} />
            <div className="mx-auto w-full max-w-page p-4 md:p-6">
                <Form
                    {...SubscriptionController.update.form(feed.id)}
                    className="w-full max-w-lg space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="custom_title">Name</Label>
                                <Input
                                    id="custom_title"
                                    name="custom_title"
                                    defaultValue={feed.customTitle ?? ''}
                                    placeholder={
                                        feed.originalTitle ?? feed.title
                                    }
                                    maxLength={255}
                                    aria-invalid={
                                        errors.custom_title ? true : undefined
                                    }
                                    aria-describedby={
                                        errors.custom_title
                                            ? 'custom_title-error custom_title-help'
                                            : 'custom_title-help'
                                    }
                                />
                                <InputError
                                    id="custom_title-error"
                                    message={errors.custom_title}
                                />
                                <p
                                    id="custom_title-help"
                                    className="text-sm text-muted-foreground"
                                >
                                    Leave empty to use the feed’s own name
                                    {feed.originalTitle &&
                                        `, “${feed.originalTitle}”`}
                                    .
                                </p>
                            </div>
                            <CategoryField
                                categories={categories}
                                defaultValue={feed.categoryId}
                                error={errors.category_id}
                            />
                            <p className="text-sm break-all text-muted-foreground">
                                Feed address: {feed.feedUrl}
                            </p>
                            <div className="flex gap-2">
                                <Button type="submit" disabled={processing}>
                                    Save
                                </Button>
                                <Button variant="ghost" asChild>
                                    <Link href={index()}>Cancel</Link>
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

EditFeed.layout = { title: 'Edit feed' };
