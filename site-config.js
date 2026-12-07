/**
 * Volmean Studio Website Configuration
 * ---------------------------------------------------------------------------
 * Update this single file when your checkout links, pricing, installer URL,
 * release version, or showcase test images change.
 * Leave `buyUrl` or `downloadInstallerUrl` empty ("") before launch to show
 * visitors a clean "coming soon / contact support" modal.
 */
window.VOLMEAN_SITE_CONFIG = {
  version: "3.10.26",
  released: "2026-12-07",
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
    // Example: "https://updates.volmeanstudio.com/Volmean_Studio_v3.10.26_Setup.exe"
    downloadInstallerUrl: "",
    // Optional: Public Cloudflare R2 / CDN URL of latest_commercial.json for live version/SHA-256 sync
    // Example: "https://updates.volmeanstudio.com/latest_commercial.json"
    manifestUrl: "",
    blenderPluginUrl: "./downloads/volmean_studio_addon.py",
    afterEffectsPluginUrl: "./downloads/Volmean_Studio_AE_Panel.jsx",
    supportEmail: "volmean@gmail.com"
  },

  installer: {
    filename: "Volmean_Studio_v3.10.26_Setup.exe",
    sha256: "",
    sizeLabel: "Windows 10 / 11 (64-bit) Installer",
    note: "Resumable setup with NVIDIA GPU & disk pre-check"
  },

  showcase: {
    // Set to true once real Volmean Studio test captures are placed in assets/
    isRealCapture: false,
    badge: "ILLUSTRATIVE PREVIEW \u00b7 REAL APP CAPTURES PENDING",
    disclaimer: "Illustrative preview artwork \u2014 real unretouched Volmean Studio test renders will replace these frames before launch.",
    leftLabel: "3D Relit Beauty",
    baseImg: "./assets/hero-beauty.jpg",
    baseAlt: "Volmean Studio illustrative anime character 3D relit preview frame",
    passes: {
      normal: {
        img: "./assets/pass-normal.jpg",
        alt: "Illustrative OpenGL tangent-space surface normal pass preview",
        label: "OpenGL Normal",
        readout: "<strong>OpenGL Normal (+Y up)</strong> &mdash; AI-estimated surface normals for 3D relighting; fine folds and complex hair may still need comp cleanup."
      },
      depth: {
        img: "./assets/pass-depth.jpg",
        alt: "Illustrative linear Z-Depth pass preview",
        label: "Linear Z-Depth",
        readout: "<strong>Linear Z-Depth (16-bit / EXR)</strong> &mdash; Monocular AI depth map with edge refinement and temporal lock; thin overlapping strands can exhibit softness."
      },
      lineart: {
        img: "./assets/pass-lineart.jpg",
        alt: "Illustrative ink line art pass preview",
        label: "Ink Line Art",
        readout: "<strong>Ink Line Art</strong> &mdash; Hybrid AI and classic edge ink extraction; fine textures or screen tones may require sensitivity tuning."
      }
    }
  }
};
