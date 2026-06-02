import { jsx, jsxs } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
const SplitNotFoundComponent = () => /* @__PURE__ */ jsx("div", { className: "min-h-screen flex items-center justify-center px-6 text-center", children: /* @__PURE__ */ jsxs("div", { children: [
  /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl", children: "Post not found" }),
  /* @__PURE__ */ jsx(Link, { to: "/blog", className: "text-sm text-muted-foreground underline mt-4 inline-block", children: "Back to journal" })
] }) });
export {
  SplitNotFoundComponent as notFoundComponent
};
