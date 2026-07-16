# Bolly — Clarify Shampoo Landing Page

A fully responsive landing page for **Bolly Clarify Shampoo** featuring an **interactive 3D product bottle** that users can rotate with mouse (desktop) or touch gestures (mobile).

---


## ✨ Key Features

### Interactive 3D Shampoo Bottle
- **Built procedurally** with Three.js — no external 3D model files needed
- **Rotate** the bottle by click-dragging on desktop or swiping on mobile
- Auto-spins gently until the user interacts with it
- The product label ("Bolly / Clarify Shampoo") is rendered on an in-memory canvas and wrapped as a texture
- Beveled, rounded edges on all cylindrical parts for a realistic molded-plastic look
- Pump dispenser with a dome-profile head

### Fully Responsive Design
- **Desktop (≥ 1025px):** Three-column hero layout (headline · 3D bottle · copy text)
- **Tablet (≤ 1024px):** Headline + copy on top, bottle spanning below
- **Mobile (≤ 720px):** Single column, centered content; navigation collapses to hamburger menu
- **320px minimum width:** Fully tested, no horizontal scrolling or broken layouts

### Performance Optimized
- Device pixel ratio capped at 2× to save GPU
- Rendering automatically **pauses when scrolled off-screen** (IntersectionObserver)
- Canvas resizes with its container (ResizeObserver)
- WebGL fallback: if unsupported, a CSS-styled static bottle is shown instead

---

## 📂 Project Structure

```
bolly-landing-page/
├── static/                         ← Self-contained static site
│   ├── index.html                  ← Main HTML page
│   ├── css/styles.css              ← All styles (responsive, animations, layout)
│   └── js/
│       ├── bottle-3d.js            ← Three.js 3D bottle (procedural geometry + controls)
│       └── main.js                 ← Mobile nav toggle
│
├── wordpress/                      ← WordPress + Elementor integration files
│   ├── plugins/bolly-3d/           ← WordPress plugin (copy to wp-content/plugins/)
│   │   ├── bolly-3d.php            ← [bolly_bottle] shortcode + asset loading
│   │   └── assets/                 ← Bottle JS + CSS (same code as /static)
│   ├── hero.html                   ← Paste into an Elementor HTML widget
│   └── elementor/bolly-home.json   ← Importable Elementor page template
│
├── .gitignore
└── README.md
```

---

## 🚀 How to Run Locally

The page uses JavaScript modules, so it needs to be served over HTTP (not opened as a file).

**Option 1 — Node.js:**
```bash
npx serve static
# Open http://localhost:3000
```

**Option 2 — Python:**
```bash
cd static
python -m http.server 8000
# Open http://localhost:8000
```

**Option 3 — PHP:**
```bash
php -S localhost:8000 -t static
```

### What to test:
- **Desktop:** Click-drag on the bottle to rotate it
- **Mobile:** Open DevTools → device toolbar (or use a real phone) and swipe/touch to rotate
- **Responsiveness:** Resize the window from wide down to 320px — no horizontal scroll, nav collapses to hamburger

---

## 🔧 WordPress + Elementor Integration

### Step 1 — Install the Plugin
Copy `wordpress/plugins/bolly-3d` into your site's `wp-content/plugins/`, then activate **"Bolly 3D Bottle"** from Plugins.

### Step 2 — Create the Page

**Method A — Import the template (fastest):**
1. **Templates → Saved Templates → Import Templates**
2. Upload `wordpress/elementor/bolly-home.json`
3. Create a new page → Edit with Elementor → insert the **"Bolly Home"** template
4. Publish

**Method B — Manual HTML:**
1. Create a new page → Edit with Elementor → Page Layout = **Elementor Canvas**
2. Drag an **HTML widget** → paste the contents of `wordpress/hero.html`
3. Publish

**Shortcode (anywhere):** `[bolly_bottle]` or `[bolly_bottle height="600" max="520"]`

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| **HTML5 + CSS3** | Semantic structure + responsive styling |
| **Vanilla JavaScript** | No framework dependencies |
| **Three.js v0.160.0** (CDN) | 3D rendering engine |
| **Google Fonts** (CDN) | Anton, Baloo 2, Poppins, Playfair Display |
| **WordPress + Elementor** | CMS integration via custom plugin + shortcode |

> **No build step required.** No npm install, no bundler, no server-side code beyond the small WordPress plugin. Everything runs directly in the browser.

---

## 🎨 Customization

| Want to change… | Where |
|---|---|
| Brand colors (purple, lime, background) | `:root` CSS variables in `css/styles.css` |
| Bottle body color / gloss | `capMat` + `labelMat` in `bottle-3d.js` |
| Label text ("bolly", "Clarify Shampoo") | `makeLabelTexture()` in `bottle-3d.js` |
| Fonts | Google Fonts `<link>` in `index.html` + `--font-*` variables |
| Three.js version | Import map in `index.html` |
| Bottle size in WordPress | Shortcode attrs: `[bolly_bottle max="560"]` |

---

## 📱 Responsive Breakpoints

| Breakpoint | Layout |
|---|---|
| ≥ 1025px | Three-column hero (heading · bottle · copy) |
| ≤ 1024px | Two-row (heading + copy on top, bottle below) |
| ≤ 720px | Single column, centered; hamburger nav |
| ≤ 380px / 320px | Scaled-down type + bottle; `overflow-x: hidden` |

