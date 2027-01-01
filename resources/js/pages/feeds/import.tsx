import { Form, Head, Link } from '@inertiajs/react';
import { useRef } from 'react';
import FeedImportController from '@/actions/App/Http/Controllers/FeedImportController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { index } from '@/routes/subscriptions';

export default function ImportFeeds() {
    const fileInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="Import feeds" />
            <div className="mx-auto w-full max-w-page p-4 md:p-6">
                <Form
                    {...FeedImportController.upload.form()}
                    onError={() => fileInput.current?.focus()}
                    className="w-full max-w-lg space-y-6"
                >
                    {({ processing, errors }) => (
                        <>
                            <p className="text-base text-muted-foreground">
                                Bring the feeds you follow in another reader.
                                Export them there as an OPML file, and choose
                                that file here.
                            </p>
                            <div className="grid gap-2">
                                <Label htmlFor="file">OPML file</Label>
                                <Input
                                    ref={fileInput}
                                    id="file"
                                    name="file"
                                    type="file"
                                    accept=".opml,.xml,text/x-opml,text/xml,application/xml"
                                    required
                                    aria-invalid={
                                        errors.file ? true : undefined
                                    }
                                    aria-describedby={
                                        errors.file
                                            ? 'file-error file-help'
                                            : 'file-help'
                                    }
                                />
                                <InputError
                                    id="file-error"
                                    message={errors.file}
                                />
                                <p
                                    id="file-help"
                                    className="text-sm text-muted-foreground"
                                >
                                    Up to 200 feeds and 1 MB. You’ll see what’s
                                    in the file before anything is added.
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <Button type="submit" disabled={processing}>
                                    {processing && <Spinner />}
                                    {processing ? 'Reading file…' : 'Continue'}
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

ImportFeeds.layout = { title: 'Import feeds' };
