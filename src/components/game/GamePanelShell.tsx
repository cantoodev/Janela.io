// src/components/game/GamePanelShell.tsx

import type {
  ReactNode,
} from "react";

type GamePanelShellProps = {
  children: ReactNode;
};

export function GamePanelShell({
  children,
}: GamePanelShellProps) {
  return (
    <section className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[46dvh] min-h-[38dvh] w-full flex-col overflow-hidden rounded-t-[28px] border-x border-t bg-background shadow-[0_-12px_40px_rgba(0,0,0,0.12)] md:static md:z-auto md:max-h-[calc(100dvh-7rem)] md:min-h-0 md:max-w-[440px] md:rounded-2xl md:border md:bg-background/97 md:shadow-2xl md:backdrop-blur-xl">
      <div
        aria-hidden="true"
        className="flex shrink-0 justify-center pb-1 pt-2.5 md:hidden"
      >
        <div className="h-1 w-10 rounded-full bg-muted-foreground/25" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background pb-[max(0.75rem,env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:bg-transparent md:pb-0">
        {children}
      </div>
    </section>
  );
}