/**
 * Volmean Studio Website Configuration
 * ---------------------------------------------------------------------------
 * Update this single file when your checkout page, installer URL, or release
 * version changes. Leave `buyUrl` or `downloadInstallerUrl` empty ("") before
 * launch to show visitors a clean "coming soon / contact support" modal.
 */
window.VOLMEAN_SITE_CONFIG = {
  version: "3.10.24",
  released: "2026-12-07",
  edition: "Commercial Edition",

  pricing: {
    showPrice: true,
    amount: "$49",
    currency: "USD",
    label: "One-time commercial license",
    seats: "Up to 2 Windows PCs (non-concurrent)",
    offlineGrace: "14-day offline grace period",
    updates: "Free 3.x updates included"
  },

  links: {
    // Example: "https://volmean.gumroad.com/l/volmean-studio"
    buyUrl: "",
    // Example: "https://cdn.volmeanstudio.com/releases/Volmean_Studio_v3.10.24_Setup.exe"
    downloadInstallerUrl: "",
    // Optional: Public URL of your latest_commercial.json manifest for live version/SHA-256 sync
    // Example: "./latest_commercial.json" or "https://cdn.volmeanstudio.com/latest_commercial.json"
    manifestUrl: "",
    supportEmail: "volmean@gmail.com"
  },

  installer: {
    filename: "Volmean_Studio_v3.10.24_Setup.exe",
    sha256: "Published on release",
    sizeLabel: "Windows 10 / 11 (64-bit) Installer",
    note: "Resumable setup with NVIDIA GPU & disk pre-check"
  }
};
