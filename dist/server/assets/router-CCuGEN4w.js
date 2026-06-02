import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, useRouter, Link, Outlet, HeadContent, Scripts, createFileRoute, lazyRouteComponent, redirect, notFound, createRouter } from "@tanstack/react-router";
import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect } from "react";
const appCss = "/assets/styles-KWbbJ3vM.css";
function reportLovableError(error, context = {}) {
  if (typeof window === "undefined") return;
  window.__lovableEvents?.captureException?.(
    error,
    {
      source: "react_error_boundary",
      route: window.location.pathname,
      ...context
    },
    {
      mechanism: "react_error_boundary",
      handled: false,
      severity: "error"
    }
  );
}
function NotFoundComponent() {
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-screen items-center justify-center bg-background px-4", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md text-center", children: [
    /* @__PURE__ */ jsx("h1", { className: "text-7xl font-bold text-foreground", children: "404" }),
    /* @__PURE__ */ jsx("h2", { className: "mt-4 text-xl font-semibold text-foreground", children: "Page not found" }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "The page you're looking for doesn't exist or has been moved." }),
    /* @__PURE__ */ jsx("div", { className: "mt-6", children: /* @__PURE__ */ jsx(
      Link,
      {
        to: "/",
        className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
        children: "Go home"
      }
    ) })
  ] }) });
}
function ErrorComponent({ error, reset }) {
  console.error(error);
  const router2 = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-screen items-center justify-center bg-background px-4", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md text-center", children: [
    /* @__PURE__ */ jsx("h1", { className: "text-xl font-semibold tracking-tight text-foreground", children: "This page didn't load" }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "Something went wrong on our end. You can try refreshing or head back home." }),
    /* @__PURE__ */ jsxs("div", { className: "mt-6 flex flex-wrap justify-center gap-2", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => {
            router2.invalidate();
            reset();
          },
          className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
          children: "Try again"
        }
      ),
      /* @__PURE__ */ jsx(
        "a",
        {
          href: "/",
          className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
          children: "Go home"
        }
      )
    ] })
  ] }) });
}
const Route$h = createRootRouteWithContext()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Table Theory — One Plate, Served Daily" },
      { name: "description", content: "A fixed-meal delivery experience. One dish, prepared with intention, delivered to your door." },
      { property: "og:title", content: "Table Theory — One Plate, Served Daily" },
      { property: "og:description", content: "A fixed-meal delivery experience. One dish, prepared with intention, delivered to your door." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wght@0,400..600;1,400..600&family=Inter:wght@400;500;600&display=swap"
      }
    ]
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent
});
function RootShell({ children }) {
  return /* @__PURE__ */ jsxs("html", { lang: "en", children: [
    /* @__PURE__ */ jsx("head", { children: /* @__PURE__ */ jsx(HeadContent, {}) }),
    /* @__PURE__ */ jsxs("body", { children: [
      children,
      /* @__PURE__ */ jsx(Scripts, {})
    ] })
  ] });
}
function RootComponent() {
  const { queryClient } = Route$h.useRouteContext();
  return /* @__PURE__ */ jsx(QueryClientProvider, { client: queryClient, children: /* @__PURE__ */ jsx(Outlet, {}) });
}
const STORAGE_KEY = "tt_portal_role";
function getPortalRole() {
  if (typeof window === "undefined") return null;
  const v = sessionStorage.getItem(STORAGE_KEY);
  return v === "admin" || v === "staff" ? v : null;
}
function setPortalRole(role) {
  sessionStorage.setItem(STORAGE_KEY, role);
}
function clearPortalRole() {
  sessionStorage.removeItem(STORAGE_KEY);
}
const DEMO_ACCOUNTS = {
  admin: { email: "admin@tabletheory.com", password: "admin123" },
  staff: { email: "care@tabletheory.com", password: "staff123" }
};
function verifyPortalLogin(role, email, password) {
  const account = DEMO_ACCOUNTS[role];
  return email.trim().toLowerCase() === account.email && password === account.password;
}
const $$splitComponentImporter$g = () => import("./staff-BFsOu0JM.js");
const Route$g = createFileRoute("/staff")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const role = getPortalRole();
    if (role !== "staff" && role !== "admin") {
      throw redirect({
        to: "/portal"
      });
    }
  },
  component: lazyRouteComponent($$splitComponentImporter$g, "component")
});
const $$splitComponentImporter$f = () => import("./portal-DY81dUIc.js");
const Route$f = createFileRoute("/portal")({
  head: () => ({
    meta: [{
      title: "Team Portal — Table Theory"
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$f, "component")
});
const $$splitComponentImporter$e = () => import("./catering-DlzWYZkY.js");
const Route$e = createFileRoute("/catering")({
  head: () => ({
    meta: [{
      title: "Outside Catering — Table Theory"
    }, {
      name: "description",
      content: "Considered outside catering for offices, launches and private gatherings in Kampala. Tight menus, finished on-site, delivered with care."
    }, {
      property: "og:title",
      content: "Outside Catering — Table Theory"
    }, {
      property: "og:description",
      content: "Considered outside catering for offices, launches and private gatherings in Kampala."
    }, {
      property: "og:type",
      content: "website"
    }, {
      property: "og:url",
      content: "/catering"
    }],
    links: [{
      rel: "canonical",
      href: "/catering"
    }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Service",
        serviceType: "Outside Catering",
        provider: {
          "@type": "Organization",
          name: "Table Theory"
        },
        areaServed: "Kampala, Uganda",
        description: "Tailored outside catering for offices, launches and private events. Tight, considered menus finished on-site."
      })
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$e, "component")
});
const $$splitComponentImporter$d = () => import("./admin-BFsOu0JM.js");
const Route$d = createFileRoute("/admin")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (getPortalRole() !== "admin") {
      throw redirect({
        to: "/portal"
      });
    }
  },
  component: lazyRouteComponent($$splitComponentImporter$d, "component")
});
const $$splitComponentImporter$c = () => import("./index-B_D18AGP.js");
const Route$c = createFileRoute("/")({
  head: () => ({
    meta: [{
      title: "Table Theory — One Plate, Served Daily"
    }, {
      name: "description",
      content: "A daily fixed-meal delivery experience. One dish, prepared with intention, delivered to your door."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$c, "component")
});
const $$splitComponentImporter$b = () => import("./index-CnpsryYo.js");
const Route$b = createFileRoute("/staff/")({
  component: lazyRouteComponent($$splitComponentImporter$b, "component")
});
const $$splitComponentImporter$a = () => import("./blog.index-DqP6QH9D.js");
const Route$a = createFileRoute("/blog/")({
  head: () => ({
    meta: [{
      title: "Journal — Table Theory"
    }, {
      name: "description",
      content: "Notes from the kitchen on outside catering, office meal delivery, and the case for a simpler daily plate."
    }, {
      property: "og:title",
      content: "Journal — Table Theory"
    }, {
      property: "og:description",
      content: "Notes from the kitchen on outside catering, office meal delivery, and the simpler daily plate."
    }, {
      property: "og:url",
      content: "/blog"
    }],
    links: [{
      rel: "canonical",
      href: "/blog"
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$a, "component")
});
const $$splitComponentImporter$9 = () => import("./index-BgXfCp-0.js");
const Route$9 = createFileRoute("/admin/")({
  component: lazyRouteComponent($$splitComponentImporter$9, "component")
});
const $$splitComponentImporter$8 = () => import("./customers-DI2dhraR.js");
const Route$8 = createFileRoute("/staff/customers")({
  component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
const posts = [
  {
    slug: "outside-catering-done-properly",
    title: "Outside Catering, Done Properly",
    excerpt: "How we plan, plate, and deliver catering that tastes like it was made in the room — not reheated in it.",
    date: "May 28, 2026",
    readMinutes: 4,
    topic: "Catering",
    body: [
      "Most catering fails for the same quiet reason: the food is cooked too early, held too long, and arrives a shadow of itself. We built Table Theory's outside catering service around a different premise — the dish should taste, look, and feel as though the kitchen moved into your space for the day.",
      "Every catering order begins with a short conversation. We ask what the gathering is, who is in the room, and what we'd like guests to remember about the food. From there we propose a tight menu — never a sprawling buffet — built around one or two anchor dishes and considered sides that travel well.",
      "On the day, our team finishes hot elements on-site whenever possible: searing, glazing, and plating in the final minutes before service. Cold elements arrive pre-portioned in linen-lined trays. The result is catering that doesn't taste like catering — it tastes like dinner.",
      "Whether you're feeding twelve at a launch, fifty at an office lunch, or two hundred at a private celebration, the principle holds: fewer dishes, made properly, delivered with care."
    ]
  },
  {
    slug: "lunch-for-the-office-that-actually-works",
    title: "Lunch for the Office That Actually Works",
    excerpt: "Affordable, dependable, healthy meals delivered to your team — without the spreadsheet headache.",
    date: "May 20, 2026",
    readMinutes: 3,
    topic: "Workplace",
    body: [
      "Office lunch is a logistics problem disguised as a food problem. Orders get lost, dietary notes go missing, the rider arrives during a meeting, and someone's salad ends up on the wrong floor. We've spent the last year quietly fixing that.",
      "Our workplace plan delivers one carefully composed meal to your team each day at a fixed window. The menu is set the evening before, so there is nothing to choose, no Slack thread, no spreadsheet. You eat what the kitchen is excited about — and the kitchen is excited about something different every day.",
      "Pricing is honest. Per-plate rates drop as the team size grows, and there are no service fees, no tips, no surcharges hidden in the fine print. Invoicing is monthly, in one line.",
      "The result is a quieter lunch hour. Better food, fewer decisions, and a team that comes back from lunch ready to think again."
    ]
  },
  {
    slug: "convenience-without-the-compromise",
    title: "Convenience Without the Compromise",
    excerpt: "Why fast food made us slower — and how a single daily plate brings the ritual back without the friction.",
    date: "May 12, 2026",
    readMinutes: 5,
    topic: "Philosophy",
    body: [
      "Convenience used to mean fast food. It meant trading the dignity of the meal for the speed of the transaction. We don't think it should. Convenience, done well, is the absence of friction — not the absence of care.",
      "Table Theory exists because most of us are tired of choosing. We open a delivery app, scroll a hundred restaurants, and end up with something we don't quite want. The plate arrives lukewarm, the portion is wrong, the calories are a mystery.",
      "By cooking one dish a day — a single, considered plate — we remove the decision entirely. Our chefs design each menu around seasonality, nutritional balance, and the ingredients we trust most. You see today's plate, you see tomorrow's, and you choose your day.",
      "It's faster than ordering from a long menu. It's healthier than reheating leftovers. And it's quietly cheaper, because we buy in volume and waste nothing. Convenience, brought back to its original meaning: the easiest possible path to a meal worth sitting down for."
    ]
  }
];
const getPost = (slug) => posts.find((p) => p.slug === slug);
const $$splitNotFoundComponentImporter = () => import("./blog._slug-DFWvxwxM.js");
const $$splitComponentImporter$7 = () => import("./blog._slug-CGefKDt6.js");
const Route$7 = createFileRoute("/blog/$slug")({
  loader: ({
    params
  }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({
    loaderData,
    params
  }) => {
    const post = loaderData;
    if (!post) return {
      meta: [{
        title: "Journal — Table Theory"
      }]
    };
    return {
      meta: [{
        title: `${post.title} — Table Theory`
      }, {
        name: "description",
        content: post.excerpt
      }, {
        property: "og:title",
        content: post.title
      }, {
        property: "og:description",
        content: post.excerpt
      }, {
        property: "og:type",
        content: "article"
      }, {
        property: "og:url",
        content: `/blog/${params.slug}`
      }],
      links: [{
        rel: "canonical",
        href: `/blog/${params.slug}`
      }],
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.date,
          author: {
            "@type": "Organization",
            name: "Table Theory"
          }
        })
      }]
    };
  },
  component: lazyRouteComponent($$splitComponentImporter$7, "component"),
  notFoundComponent: lazyRouteComponent($$splitNotFoundComponentImporter, "notFoundComponent")
});
const $$splitComponentImporter$6 = () => import("./staff-BGG8UZzJ.js");
const Route$6 = createFileRoute("/admin/staff")({
  component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
const $$splitComponentImporter$5 = () => import("./promos-DYt6jhmB.js");
const Route$5 = createFileRoute("/admin/promos")({
  component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
const $$splitComponentImporter$4 = () => import("./orders-CIAQwBwU.js");
const Route$4 = createFileRoute("/admin/orders")({
  component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
const $$splitComponentImporter$3 = () => import("./meals-Chdnhbhh.js");
const Route$3 = createFileRoute("/admin/meals")({
  component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
const $$splitComponentImporter$2 = () => import("./feedback-fEpmgwPw.js");
const Route$2 = createFileRoute("/admin/feedback")({
  component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
const $$splitComponentImporter$1 = () => import("./customers-ByczQuZA.js");
const Route$1 = createFileRoute("/admin/customers")({
  component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
const $$splitComponentImporter = () => import("./analytics-CepIO83A.js");
const Route = createFileRoute("/admin/analytics")({
  component: lazyRouteComponent($$splitComponentImporter, "component")
});
const StaffRoute = Route$g.update({
  id: "/staff",
  path: "/staff",
  getParentRoute: () => Route$h
});
const PortalRoute = Route$f.update({
  id: "/portal",
  path: "/portal",
  getParentRoute: () => Route$h
});
const CateringRoute = Route$e.update({
  id: "/catering",
  path: "/catering",
  getParentRoute: () => Route$h
});
const AdminRoute = Route$d.update({
  id: "/admin",
  path: "/admin",
  getParentRoute: () => Route$h
});
const IndexRoute = Route$c.update({
  id: "/",
  path: "/",
  getParentRoute: () => Route$h
});
const StaffIndexRoute = Route$b.update({
  id: "/",
  path: "/",
  getParentRoute: () => StaffRoute
});
const BlogIndexRoute = Route$a.update({
  id: "/blog/",
  path: "/blog/",
  getParentRoute: () => Route$h
});
const AdminIndexRoute = Route$9.update({
  id: "/",
  path: "/",
  getParentRoute: () => AdminRoute
});
const StaffCustomersRoute = Route$8.update({
  id: "/customers",
  path: "/customers",
  getParentRoute: () => StaffRoute
});
const BlogSlugRoute = Route$7.update({
  id: "/blog/$slug",
  path: "/blog/$slug",
  getParentRoute: () => Route$h
});
const AdminStaffRoute = Route$6.update({
  id: "/staff",
  path: "/staff",
  getParentRoute: () => AdminRoute
});
const AdminPromosRoute = Route$5.update({
  id: "/promos",
  path: "/promos",
  getParentRoute: () => AdminRoute
});
const AdminOrdersRoute = Route$4.update({
  id: "/orders",
  path: "/orders",
  getParentRoute: () => AdminRoute
});
const AdminMealsRoute = Route$3.update({
  id: "/meals",
  path: "/meals",
  getParentRoute: () => AdminRoute
});
const AdminFeedbackRoute = Route$2.update({
  id: "/feedback",
  path: "/feedback",
  getParentRoute: () => AdminRoute
});
const AdminCustomersRoute = Route$1.update({
  id: "/customers",
  path: "/customers",
  getParentRoute: () => AdminRoute
});
const AdminAnalyticsRoute = Route.update({
  id: "/analytics",
  path: "/analytics",
  getParentRoute: () => AdminRoute
});
const AdminRouteChildren = {
  AdminAnalyticsRoute,
  AdminCustomersRoute,
  AdminFeedbackRoute,
  AdminMealsRoute,
  AdminOrdersRoute,
  AdminPromosRoute,
  AdminStaffRoute,
  AdminIndexRoute
};
const AdminRouteWithChildren = AdminRoute._addFileChildren(AdminRouteChildren);
const StaffRouteChildren = {
  StaffCustomersRoute,
  StaffIndexRoute
};
const StaffRouteWithChildren = StaffRoute._addFileChildren(StaffRouteChildren);
const rootRouteChildren = {
  IndexRoute,
  AdminRoute: AdminRouteWithChildren,
  CateringRoute,
  PortalRoute,
  StaffRoute: StaffRouteWithChildren,
  BlogSlugRoute,
  BlogIndexRoute
};
const routeTree = Route$h._addFileChildren(rootRouteChildren)._addFileTypes();
const getRouter = () => {
  const queryClient = new QueryClient();
  const router2 = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0
  });
  return router2;
};
const router = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  getRouter
}, Symbol.toStringTag, { value: "Module" }));
export {
  DEMO_ACCOUNTS as D,
  Route$7 as R,
  clearPortalRole as c,
  getPortalRole as g,
  posts as p,
  router as r,
  setPortalRole as s,
  verifyPortalLogin as v
};
