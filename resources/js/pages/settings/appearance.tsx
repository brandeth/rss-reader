import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import {
    ContrastControl,
    ReadingControls,
    SceneryControl,
} from '@/components/display-controls';
import Heading from '@/components/heading';
import TextLink from '@/components/text-link';
import { accessibility } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    return (
        <>
            <Head title="Appearance settings" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Appearance settings"
                    description="Choose the colors of the app. These settings are kept on this device."
                />
                <AppearanceTabs />
                <ContrastControl />
                <SceneryControl />
            </div>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Reading"
                    description="Choose how articles look. You can also change this while you read."
                />
                <ReadingControls />
                <div
                    role="group"
                    aria-label="Example"
                    className="max-h-72 overflow-hidden rounded-lg border p-4"
                >
                    <p className="article-content">
                        This is how the text of an article looks. The right size
                        and spacing let your eyes find the start of the next
                        line without searching for it.
                    </p>
                </div>
                <p className="text-sm">
                    <TextLink href={accessibility()}>
                        More about accessibility
                    </TextLink>
                </p>
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
