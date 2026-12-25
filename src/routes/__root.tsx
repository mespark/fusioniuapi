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
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportAppError } from "../lib/error-reporting";
import { Logo } from "../components/Logo";

const SITE = "https://fusioniuapi.mespark.in";
const TITLE = "fusioniuApi — UPI Payments That Verify Themselves";
const DESCRIPTION =
  "Accept UPI payments without a payment gateway. Create an auto-verify order, show a unique-amount QR, and the payment is confirmed automatically from your Gmail. No UTR, no screenshot. Free API key, open source.";

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 overflow-hidden">
      <div className="aurora" aria-hidden="true" />
      <div className="relative max-w-md w-full text-center card-3d spotlight p-10 rounded-3xl">
        <Logo size={56} className="mx-auto mb-6" />
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-3 text-3xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-3d inline-flex items-center justify-center rounded-full px-6 text-sm font-semibold">
            Go home
          </Link>
          <Link to="/docs" className="btn-ghost inline-flex items-center justify-center rounded-full px-6 text-sm font-medium">
            Read the docs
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
    reportAppError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 overflow-hidden">
      <div className="aurora" aria-hidden="true" />
      <div className="relative max-w-md w-full text-center card-3d p-10 rounded-3xl">
        <Logo size={56} className="mx-auto mb-6" />
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Try again, or head back home. If it keeps happening, message{" "}
          <a href="https://t.me/btwspark" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            @btwspark
          </a>
          .
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-3d rounded-full px-6 text-sm font-semibold"
          >
            Try again
          </button>
          <a href="/" className="btn-ghost inline-flex items-center justify-center rounded-full px-6 text-sm font-medium">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "author", content: "Spark" },
      {
        name: "keywords",
        content:
          "UPI payment verification API, FamPay API, auto verify UPI payment, UPI QR code API, payment verification without gateway, Telegram bot payments, fusioniuApi",
      },
      { name: "robots", content: "index, follow" },
      { name: "theme-color", content: "#0a100f" },
      { property: "og:site_name", content: "fusioniuApi" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE },
      { property: "og:image", content: `${SITE}/og.svg` },
      { property: "og:image:alt", content: "fusioniuApi — UPI payments that verify themselves" },
      { property: "og:locale", content: "en_IN" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: `${SITE}/og.svg` },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "shortcut icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", href: "/favicon.svg" },
      { rel: "canonical", href: SITE },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "fusioniuApi",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Web",
          url: SITE,
          description: DESCRIPTION,
          offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          author: { "@type": "Person", name: "Spark", url: "https://mespark.in" },
          sameAs: ["https://github.com/mespark/fusioniuapi"],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "What is fusioniuApi?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "fusioniuApi is a free, open-source API that lets small sellers, websites and Telegram bots accept UPI payments and verify them automatically, without a payment gateway and without asking the buyer for a UTR or screenshot.",
              },
            },
            {
              "@type": "Question",
              name: "How does auto-verification work?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Your server creates an order and the API returns a QR for a unique amount such as Rs 100.01. The extra paise identify that exact order. When the buyer pays, the FamPay confirmation email in the seller's Gmail is matched to the order and it is marked paid. You can poll the status or receive a signed webhook.",
              },
            },
            {
              "@type": "Question",
              name: "Is fusioniuApi a payment gateway?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "No. It is a verification API. Money goes directly to the seller's UPI ID, and confirmation is based on the payment email in the seller's Gmail inbox, which can take seconds to 1-2 minutes.",
              },
            },
            {
              "@type": "Question",
              name: "What does the buyer have to do?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "The buyer only scans the QR and pays the exact amount shown, including the paise. They do not send a UTR, transaction ID or screenshot back.",
              },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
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
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster theme="dark" position="top-right" richColors />
    </QueryClientProvider>
  );
}
