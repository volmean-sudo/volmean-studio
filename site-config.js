/**
 * Volmean Studio Website Configuration
 * ---------------------------------------------------------------------------
 * Update this single file when your checkout page, installer URL, release
 * version, or showcase test images change.
 * Leave `buyUrl` or `downloadInstallerUrl` empty ("") before launch to show
 * visitors a clean "coming soon / contact support" modal.
 */
window.VOLMEAN_SITE_CONFIG = {
  version: "3.10.25",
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
    // Example: "https://cdn.volmeanstudio.com/releases/Volmean_Studio_v3.10.25_Setup.exe"
    downloadInstallerUrl: "",
    // Optional: Public URL of your latest_commercial.json manifest for live version/SHA-256 sync
    // Example: "./latest_commercial.json" or "https://cdn.volmeanstudio.com/latest_commercial.json"
    manifestUrl: "",
    supportEmail: "volmean@gmail.com"
  },

  installer: {
    filename: "Volmean_Studio_v3.10.25_Setup.exe",
    sha256: "Published on release",
    sizeLabel: "Windows 10 / 11 (64-bit) Installer",
    note: "Resumable setup with NVIDIA GPU & disk pre-check"
  },

  showcase: {
    // Set to true once real Volmean Studio test captures are placed in assets/
    isRealCapture: false,
    badge: "ILLUSTRATIVE PREVIEW · REAL APP CAPTURES PENDING",
    disclaimer: "Illustrative preview artwork — real unretouched Volmean Studio test renders will replace these frames before launch.",
    leftLabel: "3D Relit Beauty",
    baseImg: "./assets/hero-beauty.jpg",
    baseAlt: "Volmean Studio illustrative anime character 3D relit preview frame",
    passes: {
      normal: {
        img: "./assets/pass-normal.jpg",
        alt: "Illustrative OpenGL tangent-space surface normal pass preview",
        label: "OpenGL Normal",
        readout: "<strong>OpenGL Normal (+Y up)</strong> &mdash; AI-estimated MoGe-2 / Lotus-D surface normals for 3D relighting; fine folds and complex hair may still need comp cleanup."
      },
      depth: {
        img: "./assets/pass-depth.jpg",
        alt: "Illustrative linear Z-Depth pass preview",
        label: "Linear Z-Depth",
        readout: "<strong>Linear Z-Depth (16-bit / EXR)</strong> &mdash; Monocular AI depth map with edge refinement and temporal lock; thin overlapping strands can exhibit softness."
      },
      lineart: {
        img: "./assets/pass-lineart.jpg",
        alt: "Illustrative Anime2Sketch ink line art pass preview",
        label: "Anime2Sketch Line Art",
        readout: "<strong>Anime2Sketch Line Art (MIT)</strong> &mdash; Hybrid AI + classic edge ink extraction; fine textures or screen tones may require sensitivity tuning."
      }
    }
  }
};
