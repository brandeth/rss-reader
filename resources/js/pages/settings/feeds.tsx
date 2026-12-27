import { Form, Head, usePage } from '@inertiajs/react';
import FeedSettingsController from '@/actions/App/Http/Controllers/Settings/FeedSettingsController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { edit } from '@/routes/feed-settings';
import type { RefreshInterval } from '@/types';

const intervals: { value: RefreshInterval; label: string }[] = [
    { value: 15, label: 'Every 15 minutes' },
    { value: 30, label: 'Every 30 minutes' },
    { value: 60, label: 'Every hour' },
    { value: 0, label: 'Only when I refresh' },
];

export default function FeedSettings() {
    const { refresh_interval } = usePage().props.auth.user;

    return (
        <>
            <Head title="Feed settings" />

            <h1 className="sr-only">Feed settings</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Feed settings"
                    description="Choose how your feeds are kept up to date"
                />

                <Form
                    {...FeedSettingsController.update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <fieldset
                                aria-describedby={
                                    errors.refresh_interval
                                        ? 'refresh_interval-error refresh_interval-help'
                                        : 'refresh_interval-help'
                                }
                                className="space-y-2"
                            >
                                <legend className="text-sm font-medium">
                                    Check for new articles
                                </legend>
                                {intervals.map(({ value, label }) => (
                                    <label
                                        key={value}
                                        className="flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-base has-checked:border-primary has-checked:bg-selected md:text-sm pointer-coarse:min-h-11"
                                    >
                                        <input
                                            type="radio"
                                            name="refresh_interval"
                                            value={value}
                                            defaultChecked={
                                                value === refresh_interval
                                            }
                                            className="size-4 accent-primary"
                                        />
                                        {label}
                                    </label>
                                ))}
                                <InputError
                                    id="refresh_interval-error"
                                    message={errors.refresh_interval}
                                />
                                <p
                                    id="refresh_interval-help"
                                    className="pt-1 text-sm text-muted-foreground"
                                >
                                    A feed can be checked more often when other
                                    readers follow it too, or less often when
                                    its website asks for that.
                                </p>
                            </fieldset>

                            <Button disabled={processing}>Save</Button>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

FeedSettings.layout = {
    breadcrumbs: [
        {
            title: 'Feed settings',
            href: edit(),
        },
    ],
};
