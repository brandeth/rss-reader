import { Form, Head, Link } from '@inertiajs/react';
import { useRef } from 'react';
import SubscriptionController from '@/actions/App/Http/Controllers/SubscriptionController';
import { CategoryField } from '@/components/category-field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { index } from '@/routes/subscriptions';
import type { CategoryOption } from '@/types';

export default function CreateFeed({
    categories,
}: {
    categories: CategoryOption[];
}) {
    const urlInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="Add feed" />
            <div className="mx-auto w-full max-w-page p-4 md:p-6">
                <Form
                    {...SubscriptionController.store.form()}
                    onError={() => urlInput.current?.focus()}
                    className="w-full max-w-lg space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="url">
                                    Website or feed address
                                </Label>
                                <Input
                                    ref={urlInput}
                                    id="url"
                                    name="url"
                                    type="text"
                                    inputMode="url"
                                    autoCapitalize="none"
                                    autoComplete="off"
                                    spellCheck={false}
                                    required
                                    aria-invalid={errors.url ? true : undefined}
                                    aria-describedby={
                                        errors.url
                                            ? 'url-error url-help'
                                            : 'url-help'
                                    }
                                />
                                <InputError
                                    id="url-error"
                                    message={errors.url}
                                />
                                <p
                                    id="url-help"
                                    className="text-sm text-muted-foreground"
                                >
                                    For example css-tricks.com. We’ll look for
                                    the feed if you enter a website.
                                </p>
                            </div>
                            <CategoryField
                                categories={categories}
                                error={errors.category_id}
                            />
                            <div className="flex gap-2">
                                <Button type="submit" disabled={processing}>
                                    {processing && <Spinner />}
                                    {processing ? 'Checking feed…' : 'Add feed'}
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

CreateFeed.layout = { title: 'Add feed' };
