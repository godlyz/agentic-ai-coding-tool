import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ComparePage from "./ComparePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PricesPage from "./PricesPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import PriceChangesPage from "./PriceChangesPage";
import AgenticCodingPage from "./AgenticCodingPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/compare/": ComparePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/prices/": PricesPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/price-changes/": PriceChangesPage,
  "/agentic-coding/": AgenticCodingPage,
};

