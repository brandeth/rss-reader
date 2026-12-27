/**
 * Connect a field to its error, so that screen readers read them together. The InputError needs the id `{id}-error`.
 */
export function describeError(id: string, message?: string) {
    return message
        ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` }
        : {};
}

/**
 * Move focus to the first field with an error, once the errors are on the page.
 */
export function focusFirstError(): void {
    window.setTimeout(() =>
        document
            .querySelector<HTMLElement>('main [aria-invalid="true"]')
            ?.focus(),
    );
}
