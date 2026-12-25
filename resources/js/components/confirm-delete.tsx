import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

type Props = {
    label: string;
    title: string;
    description: string;
    confirmLabel: string;
    url: string;
};

export function ConfirmDelete({
    label,
    title,
    description,
    confirmLabel,
    url,
}: Props) {
    const [isDeleting, setIsDeleting] = useState(false);

    const confirm = () =>
        router.delete(url, {
            preserveScroll: true,
            onStart: () => setIsDeleting(true),
            onFinish: () => setIsDeleting(false),
            // The button that opened the dialog is gone, so focus needs another place.
            onSuccess: () =>
                window.setTimeout(() =>
                    document
                        .getElementById('main-content')
                        ?.focus({ preventScroll: true }),
                ),
        });

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={label}>
                    <Trash2 aria-hidden="true" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={confirm}
                    >
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
