"use client";

import type { ComponentProps, ReactNode } from "react";
import { CONTROL_FILL } from "@/components/ui/Button";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import { MultiChoiceFooter, MultiChoiceList, type MultiChoiceAction } from "@/components/ui/MultiChoiceList";
import { cn } from "@/lib/cn";

type MenuProps = Partial<ComponentProps<typeof ChoiceMenu>> & {
  name: string;
  label: string;
  /** Read before the current choice. */
  prefix: string;
  current: string;
  /** Whether the choice differs from the default. */
  on: boolean;
  children: ReactNode;
  wrapper?: string;
  /** A list to tick several choices in, in place of `options`. */
  multi?: Multi;
};

type Multi = Omit<ComponentProps<typeof MultiChoiceList>, "roomy"> & { actions?: readonly MultiChoiceAction[] };

const NONE = () => {};

const multiSlots = ({ actions, ...list }: Multi) => ({
  body: (roomy: boolean) => <MultiChoiceList {...list} roomy={roomy} />,
  footer: (roomy: boolean, close: () => void) => <MultiChoiceFooter actions={actions} onDone={close} roomy={roomy} />,
});

/** One filter of the board's bar. */
export function BoardMenu({ name, prefix, current, on, children, wrapper, multi, className, ...menu }: MenuProps) {
  return (
    <div data-board-menu={name} className={cn("flex min-w-0", wrapper)}>
      <ChoiceMenu
        options={[]}
        value={null}
        onSelect={NONE}
        triggerLabel={`${prefix}: ${current}`}
        {...menu}
        {...(multi && multiSlots(multi))}
        className={cn("min-h-9 w-full min-w-0 justify-between text-label font-semibold text-fg! max-sm:min-h-11", CONTROL_FILL, on && "bg-selected! text-selected-fg! [&_svg]:text-selected-fg!", className)}
      >
        {children}
      </ChoiceMenu>
    </div>
  );
}
