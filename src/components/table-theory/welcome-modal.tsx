import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Clock, MapPin, UtensilsCrossed } from "lucide-react";

export function WelcomeModal({
  open,
  onOpenChange,
  name,
  siteName = "Table Theory",
  onReserve,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name?: string;
  siteName?: string;
  onReserve?: () => void;
}) {
  const first = (name || "").trim().split(/\s+/)[0];
  const greeting = first ? `Welcome, ${first}.` : "Welcome aboard.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(100vw-1.5rem,28rem)] gap-0 overflow-hidden border-hairline bg-background p-0 sm:rounded-2xl">
        <div className="relative overflow-hidden border-b border-hairline bg-surface px-6 pb-7 pt-8 sm:px-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full bg-foreground/[0.04]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-8 size-40 rounded-full bg-foreground/[0.03]"
          />
          <p className="relative text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            {siteName}
          </p>
          <DialogHeader className="relative mt-3 space-y-2 text-left">
            <DialogTitle className="font-display text-3xl font-medium tracking-tight text-balance leading-tight">
              {greeting}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground text-pretty">
              Your account is ready. {siteName} is Kampala’s daily fixed-plate ritual — one
              thoughtfully cooked meal each day, delivered to your door.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 px-6 py-6 sm:px-8">
          <ul className="space-y-4">
            <WelcomePoint
              icon={<UtensilsCrossed className="size-3.5" />}
              title="One plate a day"
              body="No endless menus. Browse today’s plate and the week ahead, then reserve the day you want."
            />
            <WelcomePoint
              icon={<Clock className="size-3.5" />}
              title="Order before cut-off"
              body="Reserve by the morning cut-off for same-day delivery. Prepay when you need more than one plate."
            />
            <WelcomePoint
              icon={<MapPin className="size-3.5" />}
              title="Faster next time"
              body="We save your details so checkout is quicker — and you can track past plates from your account."
            />
          </ul>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onReserve?.();
              }}
              className="w-full rounded-full bg-primary px-6 py-3.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              See today’s plate
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full rounded-full px-6 py-3 text-sm font-medium text-muted-foreground ring-1 ring-hairline transition-colors hover:text-foreground hover:ring-foreground/20"
            >
              Explore the site
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WelcomePoint({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <li className="flex gap-3.5">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface ring-1 ring-hairline text-foreground/70">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </li>
  );
}
