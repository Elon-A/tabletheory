import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportClientError } from "../lib/client-error-reporting";
import { BrandFonts } from "@/components/table-theory/brand-fonts";
import { BrandTheme } from "@/components/table-theory/brand-theme";
import { googleFontsStylesheetUrl, DEFAULT_BODY_FONT, DEFAULT_DISPLAY_FONT } from "@/lib/fonts";
import { DEFAULT_LAYOUT, DEFAULT_PALETTE } from "@/lib/theme";
import { fetchSettings } from "@/lib/api/backend.functions";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportClientError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async () => {
    try {
      const settings = await fetchSettings();
      return {
        displayFont: settings.displayFont || DEFAULT_DISPLAY_FONT,
        bodyFont: settings.bodyFont || DEFAULT_BODY_FONT,
        faviconUrl: settings.faviconUrl || "",
        storefrontLayout: settings.storefrontLayout || DEFAULT_LAYOUT,
        themeBackground: settings.themeBackground || DEFAULT_PALETTE.background,
        themeForeground: settings.themeForeground || DEFAULT_PALETTE.foreground,
        themePrimary: settings.themePrimary || DEFAULT_PALETTE.primary,
        themeSurface: settings.themeSurface || DEFAULT_PALETTE.surface,
        themeAccent: settings.themeAccent || DEFAULT_PALETTE.accent,
      };
    } catch {
      return {
        displayFont: DEFAULT_DISPLAY_FONT,
        bodyFont: DEFAULT_BODY_FONT,
        faviconUrl: "",
        storefrontLayout: DEFAULT_LAYOUT,
        themeBackground: DEFAULT_PALETTE.background,
        themeForeground: DEFAULT_PALETTE.foreground,
        themePrimary: DEFAULT_PALETTE.primary,
        themeSurface: DEFAULT_PALETTE.surface,
        themeAccent: DEFAULT_PALETTE.accent,
      };
    }
  },
  head: ({ loaderData }) => {
    const favicon = loaderData?.faviconUrl?.trim();
    const links: Array<Record<string, string>> = [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: googleFontsStylesheetUrl(loaderData?.displayFont, loaderData?.bodyFont),
      },
    ];
    const iconHref = favicon || "/favicon.png";
    links.push(
      { rel: "icon", href: iconHref, type: "image/png" },
      { rel: "apple-touch-icon", href: iconHref },
    );
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: "Table Theory — The science of taste, the art of service." },
        {
          name: "description",
          content:
            "The science of taste, the art of service. A daily fixed-meal delivery — one dish, prepared with intention, delivered to your door.",
        },
        {
          property: "og:title",
          content: "Table Theory — The science of taste, the art of service.",
        },
        {
          property: "og:description",
          content:
            "The science of taste, the art of service. A daily fixed-meal delivery — one dish, prepared with intention, delivered to your door.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links,
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

/** Runs before first paint so dark mode doesn't flash light on remount (/#contact, refresh). */
const COLOR_MODE_BOOT =
  "(function(){try{var t=localStorage.getItem('tt-theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();";

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const brand = Route.useLoaderData();

  return (
    <QueryClientProvider client={queryClient}>
      <BrandFonts displayFont={brand.displayFont} bodyFont={brand.bodyFont} />
      <BrandTheme
        storefrontLayout={brand.storefrontLayout}
        themeBackground={brand.themeBackground}
        themeForeground={brand.themeForeground}
        themePrimary={brand.themePrimary}
        themeSurface={brand.themeSurface}
        themeAccent={brand.themeAccent}
      />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
