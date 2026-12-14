import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  MealImageCropDialog,
  MEAL_IMAGE_GUIDE,
} from "@/components/admin/meal-image-crop";
import {
  deleteMeal,
  fetchAdminMeals,
  fetchSettings,
  saveMeal,
  uploadMealImage,
} from "@/lib/api/backend.functions";
import { DEFAULT_TIMEZONE, todayInTimezone } from "@/lib/datetime";
import type { AppSettings, MealRecord } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { toast } from "sonner";
import { Plus, Trash2, Upload } from "lucide-react";

export const Route = createFileRoute("/admin/meals")({
  component: AdminMeals,
});

function slugify(title: string, date: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "meal"}-${date}`;
}

function AdminMeals() {
  const fileInputRef = useRef<HTMLInputElement>(null);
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
  const [serviceDate, setServiceDate] = useState(() => todayInTimezone(DEFAULT_TIMEZONE));
  const [slug, setSlug] = useState("");
  const [imageUrl, setImageUrl] = useState("/assets/plate-today.jpg");
  const [isPopular, setIsPopular] = useState(false);
  const [available, setAvailable] = useState(true);
  const [maxPlates, setMaxPlates] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);

  const selected = !creating ? meals.find((m) => m.id === selectedId) ?? null : null;
  const businessToday = todayInTimezone(settings?.timezone ?? DEFAULT_TIMEZONE);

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
    setMaxPlates(m.maxPlates != null ? String(m.maxPlates) : "");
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
    setServiceDate(todayInTimezone(settings?.timezone ?? DEFAULT_TIMEZONE));
    setSlug("");
    setImageUrl("/assets/plate-today.jpg");
    setIsPopular(false);
    setAvailable(true);
    setMaxPlates("");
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

  useEffect(() => {
    return () => {
      if (cropSrc?.startsWith("blob:")) URL.revokeObjectURL(cropSrc);
    };
  }, [cropSrc]);

  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error("Image is too large (max 12 MB before crop).");
      return;
    }
    if (cropSrc?.startsWith("blob:")) URL.revokeObjectURL(cropSrc);
    const url = URL.createObjectURL(file);
    setCropSrc(url);
    setCropOpen(true);
  };

  const onCropComplete = async (dataUrl: string) => {
    setUploading(true);
    try {
      const { imageUrl: next } = await uploadMealImage({ data: { dataUrl } });
      setImageUrl(next);
      toast.success("Photo uploaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const onSoftDelete = async () => {
    if (!selected || creating) return;
    if (
      !window.confirm(
        `Soft-delete “${selected.title}”? It will leave the menu but stay in the database for order history.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await deleteMeal({ data: { id: selected.id } });
      toast.success("Meal deleted.");
      setSelectedId(null);
      setCreating(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creating && !selected) return;
    if (title.trim().length > 28) {
      toast.error("Title must be 28 characters or fewer.");
      return;
    }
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
          maxPlates: maxPlates.trim() ? Math.max(0, Math.floor(Number(maxPlates))) || null : null,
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
          Today is <span className="text-foreground">{businessToday}</span>
          {settings?.timezone ? ` (${settings.timezone})` : ""}.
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
            <p className="text-xs text-muted-foreground px-2">No meals yet. Add one.</p>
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
              <div className="flex-1 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    onPickFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-input px-6 py-8 hover:bg-accent/40 transition-colors disabled:opacity-60"
                >
                  <Upload className="size-6 text-muted-foreground mb-2" />
                  <span className="text-sm font-medium">
                    {uploading ? "Uploading…" : "Upload photo"}
                  </span>
                  <span className="mt-2 text-xs text-muted-foreground text-center max-w-[36ch]">
                    {MEAL_IMAGE_GUIDE}
                  </span>
                </button>
                <details className="text-xs">
                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                    Or paste an image URL
                  </summary>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs"
                    placeholder="/uploads/meals/… or /assets/plate-today.jpg"
                  />
                </details>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label="Title"
                value={title}
                onChange={setTitle}
                required
                maxLength={28}
              />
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
            <div>
              <Field
                label="Plate limit (blank = unlimited)"
                value={maxPlates}
                onChange={setMaxPlates}
                type="number"
              />
              {selected && !creating && selected.maxPlates != null && (
                <p className="text-xs text-muted-foreground mt-1">
                  {selected.platesLeft ?? 0} of {selected.maxPlates} plates left
                  (cancelled orders free their plates).
                </p>
              )}
            </div>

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
                disabled={busy || uploading}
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
              {!creating && selected && (
                <button
                  type="button"
                  disabled={busy || uploading}
                  onClick={onSoftDelete}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-destructive ring-1 ring-destructive/30 text-sm font-medium hover:bg-destructive/5 disabled:opacity-60"
                >
                  <Trash2 className="size-4" />
                  Delete meal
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

      <MealImageCropDialog
        open={cropOpen}
        imageSrc={cropSrc}
        onOpenChange={(open) => {
          setCropOpen(open);
          if (!open && cropSrc?.startsWith("blob:")) {
            URL.revokeObjectURL(cropSrc);
            setCropSrc(null);
          }
        }}
        onComplete={onCropComplete}
      />
    </PortalShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {label}
        </label>
        {maxLength != null ? (
          <span
            className={`text-[10px] tabular-nums ${
              value.length >= maxLength ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"
            }`}
          >
            {value.length}/{maxLength}
          </span>
        ) : null}
      </div>
      <input
        type={type}
        value={value}
        onChange={(e) =>
          onChange(maxLength != null ? e.target.value.slice(0, maxLength) : e.target.value)
        }
        required={required}
        maxLength={maxLength}
        className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
      />
    </div>
  );
}
