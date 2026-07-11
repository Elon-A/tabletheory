import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { fetchAdminMeals, fetchSettings, saveMeal } from "@/lib/api/backend.functions";
import type { AppSettings, MealRecord } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { toast } from "sonner";
import { Plus, Upload } from "lucide-react";

export const Route = createFileRoute("/admin/meals")({
  component: AdminMeals,
});

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function slugify(title: string, date: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "meal"}-${date}`;
}

function AdminMeals() {
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [allergens, setAllergens] = useState("");
  const [serviceDate, setServiceDate] = useState(todayISO());
  const [slug, setSlug] = useState("");
  const [imageUrl, setImageUrl] = useState("/assets/plate-today.jpg");
  const [isPopular, setIsPopular] = useState(false);
  const [available, setAvailable] = useState(true);
  const [busy, setBusy] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const selected = !creating ? meals.find((m) => m.id === selectedId) ?? null : null;

  const load = async (preferId?: number) => {
    const [list, s] = await Promise.all([fetchAdminMeals(), fetchSettings()]);
    setMeals(list);
    setSettings(s);
    const pick = preferId ? list.find((m) => m.id === preferId) : list[0];
    if (pick && !creating) selectMeal(pick);
  };

  const selectMeal = (m: MealRecord) => {
    setCreating(false);
    setSelectedId(m.id);
    setTitle(m.title);
    setPrice(String(m.price));
    setDescription(m.longDescription);
    setShortDescription(m.shortDescription);
    setIngredients(m.ingredients.join(", "));
    setAllergens(m.allergens.join(", "));
    setServiceDate(m.serviceDate);
    setSlug(m.slug);
    setImageUrl(m.imageUrl);
    setIsPopular(m.isPopular);
    setAvailable(m.available);
    setSlugTouched(true);
  };

  const startCreate = () => {
    setCreating(true);
    setSelectedId(null);
    setTitle("");
    setPrice(settings?.currencyDecimals === 0 ? "40000" : "24");
    setDescription("");
    setShortDescription("");
    setIngredients("");
    setAllergens("");
    setServiceDate(todayISO());
    setSlug("");
    setImageUrl("/assets/plate-today.jpg");
    setIsPopular(false);
    setAvailable(true);
    setSlugTouched(false);
  };

  useEffect(() => {
    load().catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load meals"));
  }, []);

  useEffect(() => {
    if (creating && !slugTouched && title) {
      setSlug(slugify(title, serviceDate));
    }
  }, [title, serviceDate, creating, slugTouched]);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creating && !selected) return;
    setBusy(true);
    try {
      const saved = await saveMeal({
        data: {
          id: creating ? undefined : selected!.id,
          slug: slug || slugify(title, serviceDate),
          serviceDate,
          title,
          shortDescription,
          longDescription: description,
          price: Number(price),
          imageUrl,
          ingredients: ingredients
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          allergens: allergens
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          isPopular,
          available,
        },
      });
      toast.success(creating ? "Meal created." : "Meal updated.");
      setCreating(false);
      await load(saved?.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  const showForm = creating || selected;

  return (
    <PortalShell role="admin" title="Daily meals">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <p className="text-sm text-muted-foreground max-w-[52ch]">
          Create and edit fixed daily plates. Prices use{" "}
          {settings ? `${settings.currencyCode} (${settings.currencySymbol})` : "store currency"}.
        </p>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium"
        >
          <Plus className="size-4" />
          Add meal
        </button>
      </div>

      <div className="grid lg:grid-cols-[240px_1fr] gap-8">
        <div className="space-y-1">
          {creating && (
            <div className="rounded-lg px-3 py-2.5 text-sm bg-primary text-primary-foreground mb-2">
              New meal
              <span className="block text-[10px] opacity-70 mt-0.5">Unsaved draft</span>
            </div>
          )}
          {meals.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => selectMeal(m)}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm transition-colors ${
                !creating && selectedId === m.id
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent text-muted-foreground hover:text-foreground"
              }`}
            >
              {m.dayLabel}
              <span className="block text-[10px] opacity-70 mt-0.5">{m.serviceDate}</span>
            </button>
          ))}
          {meals.length === 0 && !creating && (
            <p className="text-xs text-muted-foreground px-2">No meals yet — add one.</p>
          )}
        </div>

        {showForm ? (
          <form onSubmit={onSave} className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-6">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="size-40 rounded-full overflow-hidden ring-1 ring-hairline shrink-0 mx-auto sm:mx-0 bg-surface">
                {imageUrl ? (
                  <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                ) : null}
              </div>
              <label className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-input px-6 py-8">
                <Upload className="size-6 text-muted-foreground mb-2" />
                <span className="text-sm font-medium">Image URL</span>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="mt-3 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs"
                  placeholder="/assets/plate-today.jpg"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Title" value={title} onChange={setTitle} required />
              <Field
                label={`Price (${settings?.currencyCode ?? "—"})`}
                value={price}
                onChange={setPrice}
                type="number"
                required
              />
              <Field label="Service date" value={serviceDate} onChange={setServiceDate} type="date" required />
              <Field
                label="Slug"
                value={slug}
                onChange={(v) => {
                  setSlugTouched(true);
                  setSlug(v);
                }}
                required
              />
            </div>
            <Field label="Short description" value={shortDescription} onChange={setShortDescription} />
            <div>
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
              />
            </div>
            <Field label="Ingredients (comma-separated)" value={ingredients} onChange={setIngredients} />
            <Field label="Allergens (comma-separated)" value={allergens} onChange={setAllergens} />

            <div className="flex flex-wrap gap-6 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                />
                Mark as popular
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                />
                Available to order
              </label>
            </div>

            {settings && (
              <p className="text-xs text-muted-foreground">
                Preview: {formatMoney(Number(price) || 0, settings)}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
              >
                {busy ? "Saving…" : creating ? "Create meal" : "Save changes"}
              </button>
              {creating && (
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    if (meals[0]) selectMeal(meals[0]);
                  }}
                  className="px-6 py-3 rounded-full ring-1 ring-hairline text-sm font-medium"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="rounded-2xl ring-1 ring-hairline p-10 text-center text-sm text-muted-foreground">
            Select a meal or click <strong>Add meal</strong>.
          </div>
        )}
      </div>
    </PortalShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
      />
    </div>
  );
}
