import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { meals } from "@/lib/meals";
import { toast } from "sonner";
import { Upload } from "lucide-react";

export const Route = createFileRoute("/admin/meals")({
  component: AdminMeals,
});

function AdminMeals() {
  const [selectedId, setSelectedId] = useState(meals[0].id);
  const meal = meals.find((m) => m.id === selectedId) ?? meals[0];
  const [title, setTitle] = useState(meal.title);
  const [price, setPrice] = useState(String(meal.price));
  const [description, setDescription] = useState(meal.longDescription);
  const [ingredients, setIngredients] = useState(meal.ingredients.join(", "));

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Meal saved locally (connect MySQL to persist).");
  };

  return (
    <PortalShell role="admin" title="Daily meals">
      <p className="text-sm text-muted-foreground mb-8 max-w-[52ch]">
        Upload the plate image and set details for each service day. Changes are preview-only until
        the database is wired up.
      </p>

      <div className="grid lg:grid-cols-[220px_1fr] gap-8">
        <div className="space-y-1">
          {meals.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedId(m.id);
                setTitle(m.title);
                setPrice(String(m.price));
                setDescription(m.longDescription);
                setIngredients(m.ingredients.join(", "));
              }}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm transition-colors ${
                selectedId === m.id
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent text-muted-foreground hover:text-foreground"
              }`}
            >
              {m.dayLabel}
            </button>
          ))}
        </div>

        <form onSubmit={onSave} className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="size-40 rounded-full overflow-hidden ring-1 ring-hairline shrink-0 mx-auto sm:mx-0">
              <img src={meal.image} alt="" className="w-full h-full object-cover" />
            </div>
            <label className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-input px-6 py-8 cursor-pointer hover:bg-accent/50 transition-colors">
              <Upload className="size-6 text-muted-foreground mb-2" />
              <span className="text-sm font-medium">Replace plate image</span>
              <span className="text-xs text-muted-foreground mt-1">JPG or PNG, square recommended</span>
              <input type="file" accept="image/*" className="sr-only" onChange={() => toast.message("Image upload will connect to storage later.")} />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Title" value={title} onChange={setTitle} />
            <Field label="Price (USD)" value={price} onChange={setPrice} type="number" />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
            />
          </div>
          <Field label="Ingredients (comma-separated)" value={ingredients} onChange={setIngredients} />

          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
          >
            Save meal
          </button>
        </form>
      </div>
    </PortalShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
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
        className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
      />
    </div>
  );
}
