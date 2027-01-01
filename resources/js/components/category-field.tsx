import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import type { CategoryOption } from '@/types';

export function CategoryField({
    categories,
    defaultValue,
    error,
}: {
    categories: CategoryOption[];
    defaultValue?: number | null;
    error?: string;
}) {
    return (
        <div className="grid gap-2">
            <Label htmlFor="category_id">Category</Label>
            <NativeSelect
                id="category_id"
                name="category_id"
                defaultValue={defaultValue ?? ''}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'category_id-error' : undefined}
            >
                <option value="">Uncategorized</option>
                {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                        {category.name}
                    </option>
                ))}
            </NativeSelect>
            <InputError id="category_id-error" message={error} />
        </div>
    );
}
