/**
 * Volmean Studio Website Configuration
 * ---------------------------------------------------------------------------
 * Update this single file when your checkout links, pricing, installer URL,
 * or release version change.
 * Leave `buyUrl` or `downloadInstallerUrl` empty ("") before launch to show
 * visitors a clean early-access / launch notification modal.
 */
window.VOLMEAN_SITE_CONFIG = {
  version: "3.10.34",
  released: "2026-12-08",
  edition: "Commercial Edition",

  pricing: {
    showPrice: true,
    defaultBilling: "annual", // "annual" | "monthly"
    currency: "USD",
    monthly: {
      amount: "$7",
      period: "/ month",
      badge: "",
      note: "Billed monthly \u00b7 cancel anytime via Gumroad / Merchant of Record",
      buyUrl: ""
    },
    annual: {
      amount: "$59",
      period: "/ year",
      badge: "Save 30%",
      note: "Billed annually (~$4.92/mo) \u00b7 cancel anytime via Gumroad / Merchant of Record",
      buyUrl: ""
    },
    seats: "Up to 2 Windows PCs (non-concurrent)",
    offlineGrace: "14-day offline grace within your active subscription",
    updates: "All updates (3.x, 4.x+) included while subscribed"
  },

  links: {
    // Fallback checkout URL if plan-specific pricing.monthly/annual.buyUrl is blank
    buyUrl: "",
    // Example: "https://updates.volmeanstudio.com/Volmean_Studio_v3.10.33_Setup.exe"
    downloadInstallerUrl: "https://github.com/volmean-sudo/volmean-studio/releases/download/v3.10.34/Volmean_Studio_v3.10.34_Setup.exe",
    // Optional: Public Cloudflare R2 / CDN URL of latest_commercial.json for live version/SHA-256 sync
    // Example: "https://updates.volmeanstudio.com/latest_commercial.json"
    manifestUrl: "",
    blenderPluginUrl: "./downloads/volmean_studio_addon.py",
    afterEffectsPluginUrl: "./downloads/Volmean_Studio_AE_Panel.jsx",
    supportEmail: "volmean@gmail.com"
  },

  installer: {
    filename: "Volmean_Studio_v3.10.34_Setup.exe",
    sha256: "8085f1f2fc24cd15b32142041e3127f7519047995f719776ee7ee866f3fbff0c",
    sizeLabel: "Windows 10 / 11 (64-bit) Installer",
    note: "Resumable setup with NVIDIA GPU & disk pre-check"
  }
};
