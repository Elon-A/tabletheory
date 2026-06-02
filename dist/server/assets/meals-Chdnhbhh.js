import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { m as meals } from "./meals-CXwz3GYz.js";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import "@tanstack/react-router";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "clsx";
import "tailwind-merge";
function AdminMeals() {
  const [selectedId, setSelectedId] = useState(meals[0].id);
  const meal = meals.find((m) => m.id === selectedId) ?? meals[0];
  const [title, setTitle] = useState(meal.title);
  const [price, setPrice] = useState(String(meal.price));
  const [description, setDescription] = useState(meal.longDescription);
  const [ingredients, setIngredients] = useState(meal.ingredients.join(", "));
  const onSave = (e) => {
    e.preventDefault();
    toast.success("Meal saved locally (connect MySQL to persist).");
  };
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Daily meals", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mb-8 max-w-[52ch]", children: "Upload the plate image and set details for each service day. Changes are preview-only until the database is wired up." }),
    /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-[220px_1fr] gap-8", children: [
      /* @__PURE__ */ jsx("div", { className: "space-y-1", children: meals.map((m) => /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
        setSelectedId(m.id);
        setTitle(m.title);
        setPrice(String(m.price));
        setDescription(m.longDescription);
        setIngredients(m.ingredients.join(", "));
      }, className: `w-full text-left rounded-lg px-3 py-2.5 text-sm transition-colors ${selectedId === m.id ? "bg-primary text-primary-foreground" : "hover:bg-accent text-muted-foreground hover:text-foreground"}`, children: m.dayLabel }, m.id)) }),
      /* @__PURE__ */ jsxs("form", { onSubmit: onSave, className: "rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-6", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row gap-6", children: [
          /* @__PURE__ */ jsx("div", { className: "size-40 rounded-full overflow-hidden ring-1 ring-hairline shrink-0 mx-auto sm:mx-0", children: /* @__PURE__ */ jsx("img", { src: meal.image, alt: "", className: "w-full h-full object-cover" }) }),
          /* @__PURE__ */ jsxs("label", { className: "flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-input px-6 py-8 cursor-pointer hover:bg-accent/50 transition-colors", children: [
            /* @__PURE__ */ jsx(Upload, { className: "size-6 text-muted-foreground mb-2" }),
            /* @__PURE__ */ jsx("span", { className: "text-sm font-medium", children: "Replace plate image" }),
            /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground mt-1", children: "JPG or PNG, square recommended" }),
            /* @__PURE__ */ jsx("input", { type: "file", accept: "image/*", className: "sr-only", onChange: () => toast.message("Image upload will connect to storage later.") })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [
          /* @__PURE__ */ jsx(Field, { label: "Title", value: title, onChange: setTitle }),
          /* @__PURE__ */ jsx(Field, { label: "Price (USD)", value: price, onChange: setPrice, type: "number" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "text-xs font-medium uppercase tracking-widest text-muted-foreground", children: "Description" }),
          /* @__PURE__ */ jsx("textarea", { value: description, onChange: (e) => setDescription(e.target.value), rows: 4, className: "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm" })
        ] }),
        /* @__PURE__ */ jsx(Field, { label: "Ingredients (comma-separated)", value: ingredients, onChange: setIngredients }),
        /* @__PURE__ */ jsx("button", { type: "submit", className: "px-6 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90", children: "Save meal" })
      ] })
    ] })
  ] });
}
function Field({
  label,
  value,
  onChange,
  type = "text"
}) {
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsx("label", { className: "text-xs font-medium uppercase tracking-widest text-muted-foreground", children: label }),
    /* @__PURE__ */ jsx("input", { type, value, onChange: (e) => onChange(e.target.value), className: "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm" })
  ] });
}
export {
  AdminMeals as component
};
