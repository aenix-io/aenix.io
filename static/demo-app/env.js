// Demo runtime configuration (static). In a real deploy the dashboard chart
// mounts this file from a ConfigMap; the demo ships it as-is so the portal
// boots with the neutral Ænix Platform identity, the managed-services
// catalogue enabled and no external URLs (docs/Keycloak/admin cross-links
// resolve to nothing instead of leaking a real host).
// The deploy base ("/" locally, "/demo-app/" inside the aenix.io embed) is
// wherever this file was served from: the vendored docs live next to it.
var DEMO_BASE = (function () {
  var src = document.currentScript && document.currentScript.src
  return src ? new URL(".", src).pathname : "/"
})()
// One origin serves the tenant portal and the back-office (one bundle).
// Giving both cross-portal URLs this same base tells the shared helpers
// (packages/ui cross-portal-url.ts) that the back-office is reachable and
// same-origin: the top bar shows the Admin entry, admin links are absolute
// under the deploy base, tenant links stay relative.
var DEMO_ORIGIN_BASE = window.location.origin + DEMO_BASE.replace(/\/$/, "")

window.__ENV__ = {
  // No documentation site in the demo: the Docs nav entry is removed at
  // the demo layer (packages/ui/src/lib/portal-nav.ts), so these are unused.
  DOCS_URL: "",
  ADMIN_DOCS_URL: "",
  USER_SETTINGS_URL: "",
  USER_PROFILE_URL: "",
  KEYCLOAK_URL: "",
  BASE_DOMAIN: "demo.aenix.example",
  PORTAL_URL: DEMO_ORIGIN_BASE,
  ADMIN_URL: DEMO_ORIGIN_BASE,
  EXPERIMENTAL_MANAGED_SERVICES_ENABLED: "true",
  NOTIFICATION_RULES_MANAGEMENT: "true",
  // AI Gateway section (lexfrei's feat/ai-gateway-section): the broker at
  // /ai-api/v1 and the gateway at this same-origin path are both answered
  // by the in-browser mock, so nothing leaves the page.
  FEATURE_AI_GATEWAY: "true",
  LITELLM_GATEWAY_URL: "/ai-gateway",
  BRAND_NAME: "Ænix Platform",
  BRAND_TITLE: "Ænix Platform",
  BRAND_LOGO: "",
  BRAND_FAVICON: "",
  // No BRAND_LOGO_SVG: the header shows the neutral brand's logo, the
  // Ænix Platform wordmark per colour scheme, built into the app.
};
