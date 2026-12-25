import { Form, router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import CategoryController from '@/actions/App/Http/Controllers/CategoryController';
import { ConfirmDelete } from '@/components/confirm-delete';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { update as updateOrder } from '@/routes/category-order';
import type { CategoryOption } from '@/types';

function RenameCategory({
    category,
    onClose,
}: {
    category: CategoryOption;
    onClose: () => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const id = `category-${category.id}`;

    useEffect(() => input.current?.select(), []);

    return (
        <Form
            {...CategoryController.update.form(category.id)}
            options={{ preserveScroll: true }}
            onSuccess={onClose}
            onError={() => input.current?.focus()}
            onKeyDown={(event) => event.key === 'Escape' && onClose()}
            className="flex-1 space-y-2 py-2"
        >
            {({ processing, errors }) => (
                <>
                    <Label htmlFor={id} className="sr-only">
                        New name for {category.name}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                        <Input
                            ref={input}
                            id={id}
                            name="name"
                            defaultValue={category.name}
                            required
                            maxLength={50}
                            aria-invalid={errors.name ? true : undefined}
                            aria-describedby={
                                errors.name ? `${id}-error` : undefined
                            }
                            className="max-w-xs flex-1"
                        />
                        <Button type="submit" disabled={processing}>
                            Save
                        </Button>
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                    </div>
                    <InputError id={`${id}-error`} message={errors.name} />
                </>
            )}
        </Form>
    );
}

export function ManageCategories({
    categories,
}: {
    categories: CategoryOption[];
}) {
    const [renamingId, setRenamingId] = useState<number | null>(null);
    const [announcement, setAnnouncement] = useState('');
    const list = useRef<HTMLUListElement>(null);

    const move = (index: number, offset: number) => {
        const target = index + offset;

        if (target < 0 || target >= categories.length) {
            return;
        }

        const ids = categories.map((category) => category.id);
        [ids[index], ids[target]] = [ids[target], ids[index]];

        router.put(
            updateOrder.url(),
            { categories: ids },
            {
                preserveScroll: true,
                onSuccess: () =>
                    setAnnouncement(
                        `${categories[index].name} moved to position ${target + 1} of ${categories.length}.`,
                    ),
            },
        );
    };

    const closeRename = () => {
        const id = renamingId;
        setRenamingId(null);
        window.setTimeout(() =>
            list.current
                ?.querySelector<HTMLElement>(`[data-rename="${id}"]`)
                ?.focus(),
        );
    };

    return (
        <section aria-labelledby="categories-heading" className="space-y-4">
            <h2 id="categories-heading" className="text-lg font-semibold">
                Categories
            </h2>
            <p role="status" className="sr-only">
                {announcement}
            </p>
            {categories.length > 0 && (
                <ul
                    ref={list}
                    role="list"
                    className="divide-y rounded-lg border"
                >
                    {categories.map((category, index) => (
                        <li
                            key={category.id}
                            className="flex min-h-12 items-center gap-1 pr-1 pl-4"
                        >
                            {renamingId === category.id ? (
                                <RenameCategory
                                    category={category}
                                    onClose={closeRename}
                                />
                            ) : (
                                <>
                                    <span className="min-w-0 flex-1 truncate text-base">
                                        {category.name}
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Move ${category.name} up`}
                                        aria-disabled={index === 0}
                                        onClick={() => move(index, -1)}
                                        className="aria-disabled:opacity-40"
                                    >
                                        <ArrowUp aria-hidden="true" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Move ${category.name} down`}
                                        aria-disabled={
                                            index === categories.length - 1
                                        }
                                        onClick={() => move(index, 1)}
                                        className="aria-disabled:opacity-40"
                                    >
                                        <ArrowDown aria-hidden="true" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Rename ${category.name}`}
                                        data-rename={category.id}
                                        onClick={() =>
                                            setRenamingId(category.id)
                                        }
                                    >
                                        <Pencil aria-hidden="true" />
                                    </Button>
                                    <ConfirmDelete
                                        label={`Delete ${category.name}`}
                                        title={`Delete “${category.name}”?`}
                                        description="Its feeds are kept and become uncategorized."
                                        confirmLabel="Delete category"
                                        url={CategoryController.destroy.url(
                                            category.id,
                                        )}
                                    />
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <Form
                {...CategoryController.store.form()}
                options={{ preserveScroll: true }}
                resetOnSuccess
                className="space-y-2"
            >
                {({ processing, errors }) => (
                    <>
                        <Label htmlFor="new-category">New category</Label>
                        <div className="flex gap-2">
                            <Input
                                id="new-category"
                                name="name"
                                required
                                maxLength={50}
                                autoComplete="off"
                                aria-invalid={errors.name ? true : undefined}
                                aria-describedby={
                                    errors.name
                                        ? 'new-category-error'
                                        : undefined
                                }
                                className="max-w-xs"
                            />
                            <Button
                                type="submit"
                                variant="outline"
                                disabled={processing}
                            >
                                Add category
                            </Button>
                        </div>
                        <InputError
                            id="new-category-error"
                            message={errors.name}
                        />
                    </>
                )}
            </Form>
        </section>
    );
}
