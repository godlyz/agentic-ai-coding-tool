import LegalPage from "./LegalPage";
import type { NativeRouteProps } from "./registry";
export default function TermsPage(p: NativeRouteProps) { return <LegalPage {...p} backHref="/" backKey="filterAction" />; }
