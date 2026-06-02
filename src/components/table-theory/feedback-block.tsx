import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const feedbackSchema = z.object({
  rating: z.number().min(1, "Tap a star to rate your meal.").max(5),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number.")
    .max(20, "Phone number is too long.")
    .regex(/^[+0-9 ()-]+$/, "Phone number contains invalid characters."),
  note: z.string().trim().max(500, "Please keep notes under 500 characters.").optional(),
});

type FeedbackRecord = z.infer<typeof feedbackSchema> & { submittedAt: string };

const STORAGE_KEY = "tt.feedback.records";

function storeFeedback(record: FeedbackRecord) {
  if (typeof window === "undefined") return;
  try {
    const prev = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    const next = Array.isArray(prev) ? [...prev, record] : [record];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function FeedbackBlock() {
  const [rating, setRating] = useState(0);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = feedbackSchema.safeParse({ rating, phone, note });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your feedback.");
      return;
    }
    storeFeedback({ ...parsed.data, submittedAt: new Date().toISOString() });
    setSent(true);
  };

  return (
    <section id="feedback" className="px-6 py-24 border-t border-hairline">
      <div className="max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16 items-start">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Refine Tomorrow
          </p>
          <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance">
            How was today's plate?
          </h2>
          <p className="text-muted-foreground mt-4 leading-relaxed max-w-[42ch]">
            Each rating shapes the next day's service. Leave a phone number so the chef can follow
            up if anything wasn't perfect.
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl border border-hairline bg-surface p-8">
            <p className="font-display text-xl">Thank you.</p>
            <p className="text-sm text-muted-foreground mt-2">
              Your taste is on the record. We may reach out on the number you shared.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-2 -m-2 transition-transform hover:scale-110"
                  aria-label={`Rate ${n} stars`}
                >
                  <Star
                    className={`size-7 transition-colors ${
                      n <= rating ? "fill-foreground stroke-foreground" : "stroke-foreground/30"
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <label className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                Phone (WhatsApp)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+256 ..."
                inputMode="tel"
                maxLength={20}
                className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
              />
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="A note for the kitchen (optional)"
              rows={4}
              maxLength={500}
              className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow resize-none"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Send feedback
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
