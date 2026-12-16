import { Outlet, useLoaderData, useLocation, useRouteError, data as json } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider as ShopifyAppProvider } from "@shopify/shopify-app-react-router/react";
import { AppProvider as PolarisAppProvider, Banner, Box } from "@shopify/polaris";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import polarisTranslations from "@shopify/polaris/locales/en.json";
import { i18n as i18nServer } from "../utils/i18n.server";

// i18nをimport
import { I18nextProvider } from "react-i18next";
import i18n from "../i18n";
import { useEffect, useState } from "react";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop") || "";
  const host = url.searchParams.get("host") || "";
  const locale = await i18nServer.getLocale(request);
  
  return json({ apiKey: process.env.SHOPIFY_API_KEY || "", host, locale }, {
    headers: {
      "X-Shop-Domain": shop
    }
  });
};

export default function App() {
  const { apiKey, locale } = useLoaderData();
  const location = useLocation();
  const [navReady, setNavReady] = useState(false);
  const search = location.search || "";
  const isLocalPreview =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");
  const navSearch = (() => {
    const params = new URLSearchParams(search);
    const preserved = new URLSearchParams();
    ["shop", "host"].forEach((key) => {
      const value = params.get(key);
      if (value) preserved.set(key, value);
    });
    const query = preserved.toString();
    return query ? `?${query}` : "";
  })();

  const linkWithContext = (path) => `${path}${navSearch}`;
  const scrollToTop = () => {
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    });
  };
  const navigation = isLocalPreview ? (
    <div
      style={{
        padding: "12px 16px",
        borderBottom: "1px solid #e1e3e5",
        background: "#f6f6f7",
        display: "flex",
        gap: "12px",
        alignItems: "center",
        flexWrap: "wrap",
      }}
    >
      <span style={{ fontSize: 13, fontWeight: 600, color: "#616161" }}>
        Preview navigation
      </span>
      <a href={linkWithContext("/app")} rel="home" onClick={scrollToTop}>
        Home
      </a>
      <a href={linkWithContext("/app/mokumoku")} onClick={scrollToTop}>
        Mokumoku
      </a>
      <a href={linkWithContext("/app/pricing")} onClick={scrollToTop}>
        Pricing
      </a>
      <a href={linkWithContext("/app/contact")} onClick={scrollToTop}>
        Contact
      </a>
    </div>
  ) : (
    <s-app-nav>
      <s-link href={linkWithContext("/app")} rel="home">
        Home
      </s-link>
      <s-link href={linkWithContext("/app/mokumoku")}>Mokumoku</s-link>
      <s-link href={linkWithContext("/app/pricing")}>Pricing</s-link>
      <s-link href={linkWithContext("/app/contact")}>Contact</s-link>
    </s-app-nav>
  );

  useEffect(() => {
    if (locale && i18n.language !== locale) {
      i18n.changeLanguage(locale);
    }
  }, [locale]);

  useEffect(() => {
    let cancelled = false;

    const waitForNavigationElements = async () => {
      if (typeof window === "undefined" || !window.customElements) {
        setNavReady(true);
        return;
      }

      const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
      const defined = Promise.all([
        window.customElements.whenDefined("s-app-nav"),
        window.customElements.whenDefined("s-link"),
      ]);

      await Promise.race([defined, timeout]);

      if (!cancelled) {
        setNavReady(true);
      }
    };

    waitForNavigationElements();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <I18nextProvider i18n={i18n}>
      <PolarisAppProvider i18n={polarisTranslations}>
        <ShopifyAppProvider embedded apiKey={apiKey}>
          {navReady ? navigation : null}
          <Box padding="400">
            <Banner tone="warning" title="Planned data platform renewal on December 31, 2026 / 2026年12月31日にデータ基盤を刷新します">
              <p>
                On December 31, 2026, we will renew this app's data platform, including its database.
                After the renewal, data will be held by each user through a Notion integration.
                Information currently stored in this app will be deleted on that date.
                If you would like to export your data, please contact us via the Contact page.
              </p>
              <p>
                2026年12月31日をもって、DB基盤を含め全体を改変する予定です。
                改変後はNotion連携により、データは各ユーザーが持つ形になります。
                現在このアプリに置いている情報は同日をもって消えますので、データの持ち出しなどお問い合わせはContactからご連絡ください。
              </p>
            </Banner>
          </Box>
          <Outlet />
        </ShopifyAppProvider>
      </PolarisAppProvider>
    </I18nextProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
