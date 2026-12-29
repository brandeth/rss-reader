import * as React from "react"

import { cn } from "@/lib/utils"

/** A labelled switch. The label is part of the button, so clicking it works too. */
function Switch({
  className,
  checked,
  onCheckedChange,
  children,
  ...props
}: Omit<React.ComponentProps<"button">, "onChange"> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-slot="switch"
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "group/switch inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-md text-sm font-medium whitespace-nowrap pointer-coarse:h-11",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="flex h-6 w-10 shrink-0 items-center rounded-full border border-input bg-transparent p-0.75 transition-colors group-aria-checked/switch:border-primary group-aria-checked/switch:bg-primary forced-colors:group-aria-checked/switch:bg-[Highlight]"
      >
        <span className="size-4 rounded-full bg-input transition-transform group-aria-checked/switch:translate-x-4 group-aria-checked/switch:bg-primary-foreground forced-colors:bg-[ButtonText]" />
      </span>
      {children}
    </button>
  )
}

export { Switch }
