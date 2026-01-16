# CyberBid - Professional Design System & Layout Guide

## Overview
**CyberBid** is a modern, real-time auction platform designed with professional startup-grade aesthetics. The design system emphasizes clean layouts, proper alignment, and trustworthy visual hierarchy.

---

## 🎨 DESIGN SYSTEM

### Color Palette
```
Primary: #00ff99 (Neon Green) - CTAs, highlights, trust indicators
Secondary: #6b21ff (Purple) - Accents, secondary elements
Dark: #0a0e1a (Main background)
Darker: #050810 (Deeper backgrounds)
Panel: #141b28 (Cards, panels)
Text Primary: #ffffff (Main text)
Text Secondary: #b0b8c5 (Body text)
Text Muted: #7a8393 (Meta text, labels)
Success: #10b981 (Green)
Warning: #f59e0b (Amber)
Error: #ef4444 (Red)
```

### Typography
- **Font Stack**: System fonts (Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto)
- **H1**: 2.5rem, Weight 600
- **H2**: 2rem, Weight 600
- **H3**: 1.5rem, Weight 600
- **Body**: 1rem, Weight 400, Line-height 1.6
- **Meta**: 0.85rem-0.9rem, Color: Text Muted

### Spacing System (8px base)
- XS: 0.5rem (8px)
- SM: 1rem (16px) - Default gap, button padding
- MD: 1.5rem (24px) - Card padding, section margins
- LG: 2rem (32px) - Section padding, navbar height
- XL: 3rem (48px) - Large gaps
- 2XL: 4rem (64px) - Hero padding

### Border Radius
- SM: 6px (Buttons, inputs)
- MD: 8px (Cards, small components)
- LG: 12px (Large cards, hero sections)
- XL: 16px (Oversized elements)

### Shadows
- SM: `0 2px 8px rgba(0, 0, 0, 0.3)`
- MD: `0 8px 24px rgba(0, 0, 0, 0.4)`
- LG: `0 12px 40px rgba(0, 0, 0, 0.5)`

---

## 📐 LAYOUT SYSTEM

### Grid Structure
- **Desktop**: 12-column grid (1400px max-width)
- **Tablet**: 8-column (768px-1199px)
- **Mobile**: 4-column stack (< 768px)

### Container Padding
- Desktop: 2rem (32px)
- Tablet: 1.5rem (24px)
- Mobile: 1rem (16px)

### Standard Column Widths
```
.col-12: Full width (100%)
.col-8: 2/3 width (66%)
.col-6: 1/2 width (50%)
.col-4: 1/3 width (33%)
.col-3: 1/4 width (25%)
```

---

## 🧩 KEY COMPONENTS

### Navbar
- **Height**: 70px (3rem + 2rem padding)
- **Content**: Logo (left) | Menu (center) | Actions (right)
- **Background**: Sticky, semi-transparent with backdrop blur
- **Border**: 1px light border bottom

**Layout**:
```
Logo (120px) | Spacer | Menu Items (4×) | Gap (2rem) | Actions (2×)
```

### Cards
- **Padding**: 1.5rem (default)
- **Border**: 1px solid rgba(255,255,255,0.08)
- **Radius**: 12px
- **Hover Effect**: 
  - Border color → Primary
  - Glow shadow: 0 0 30px rgba(0,255,153,0.3)
  - Transform: translateY(-4px)

### Buttons
- **Height**: 48px (0.75rem padding × 2 + font-size)
- **Padding**: 0.75rem 1.5rem (default)
- **Radius**: 8px
- **States**:
  - **Primary**: Neon green background, glow shadow, black text
  - **Secondary**: Transparent, 1.5px border, primary text on hover
  - **Ghost**: Transparent, subtle hover effect

**Variants**:
- Small: 0.5rem × 1rem, font-size 0.85rem
- Large: 1rem × 2.5rem, font-size 1rem
- Full width: 100% width on mobile

### Forms
- **Input Height**: 44px (0.75rem padding × 2 + font-size)
- **Input Radius**: 8px
- **Label**: 0.9rem, uppercase, muted color, 0.5px letter-spacing
- **Focus State**: Border primary color, glow shadow
- **Label Gap**: 0.5rem below label

### Tables
- **Header**: Dark background, primary text, uppercase labels
- **Row Padding**: 1rem (cells)
- **Borders**: 1px solid, light color
- **Hover**: Subtle glow, +2% opacity

### Badges
- **Padding**: 0.35rem 0.75rem
- **Radius**: 20px (pill-shaped)
- **Font Size**: 0.75rem, uppercase
- **Variants**: Success (green), Warning (amber), Error (red), Info (blue)

---

## 📄 PAGE STRUCTURES

### HOME PAGE
**Section Order**:
1. **Navbar** - Sticky, 70px height
2. **Hero Section** - 480px height
   - Large H1 (3rem)
   - Subheading (1.25rem)
   - 2-button CTA group
3. **Stats Strip** - 4 columns, centered text
   - Layout: `[Stat] [Stat] [Stat] [Stat]`
4. **Featured Auctions** - 3 cards in grid
   - Image area (200px)
   - Title, specs, pricing, timer, button
5. **Categories** - 4 cards in grid
   - Icon (2.5rem)
   - Title, description, link
6. **Trust Section** - 3 feature cards
   - Icon (2.5rem), Title, Description
7. **CTA Section** - Centered, gradient background
8. **Footer** - 4 columns
   - Company info, Quick links, Support, Legal

**Key Dimensions**:
- Hero: 100% width, 480px height
- Auction Cards: 1/3 width, equal height
- Section Padding: 3rem vertical, 2rem horizontal

---

### ADMIN DASHBOARD
**Layout**: Fixed sidebar + scrollable content

**Sidebar** (280px fixed):
- Header: Logo + title (2rem padding)
- Nav Items: Flex, 1rem padding, hover/active states
- Width: 280px, fixed position
- Scrollable when content exceeds viewport

**Main Content** (margin-left: 280px):
- Page Header: H1 + description
- Stats Grid: 4 columns (auto-fit, min 200px)
- Tables: Full width, scrollable on mobile
- Padding: 3rem all sides

**Statistics Grid**:
```
4 columns on desktop
- Label (0.85rem, uppercase)
- Value (2rem, primary color)
- Meta (0.85rem, muted)
```

**Table Layout**:
- Fixed header (sticky on scroll)
- Cell padding: 1rem
- Hover: +5% opacity, glow
- Action buttons: Inline, small variant

---

### PRODUCT/AUCTION PAGE
**Layout**: 2-column (6/6 split desktop, 1 column mobile)

**Left Column (6/12)**:
- Product gallery (400px height main image)
- 4-column thumbnail grid below
- Responsive: 1 column on mobile

**Right Column (6/12)**:
- Title + rating
- Current bid + timer (2 columns)
- Total bids + increment (2 columns)
- Bid input + button (flex)
- Shipping info card
- Seller info card (flex layout)

**Bid History Table**:
- Full width below product section
- Columns: Bid #, Bidder, Amount, Time, Status
- Winning bid highlighted

---

### CHECKOUT PAGE
**Layout**: 2-column (8/4 split desktop, 1 column mobile)

**Left Column (8/12)**:
1. **Step Indicator** (3 steps)
   - Connected line between steps
   - Active: Primary color circle
   - Inactive: Muted circle

2. **Shipping Address Form**
   - 2 columns: First Name | Last Name
   - Full width: Street Address
   - 2 columns: City | State/ZIP
   - Full width: Phone

3. **Shipping Method**
   - Radio options as cards
   - Flex layout with icon/details

4. **Action Buttons**
   - Flex, full width on mobile
   - Back | Proceed to Payment

**Right Column (4/12)**:
- **Sticky Card** (position: sticky; top: 100px)
- Product preview (80px thumbnail)
- Price breakdown:
  - Subtotal
  - Shipping
  - Platform fee
  - Tax
  - **Total** (highlighted)
- Promo code input
- Trust badges (3 columns flex)

---

## 🎯 ALIGNMENT & CONSISTENCY RULES

### Text Alignment
- ✅ Left-aligned (default for body content)
- ✅ Center-aligned (hero section, section headings, stats)
- ❌ Never justify text (hard to read)

### Vertical Centering
- Icons + Text: Use flexbox, gap 0.5rem
- Icons in circles: 100% size, flex center

### Spacing Consistency
- Between sections: 3rem (--spacing-xl)
- Within sections: 1.5rem (--spacing-md)
- Label to input: 0.5rem (--spacing-xs)
- Between cards in grid: 1.5rem gap

### Card Consistency
- All cards: Same border, radius, shadow
- Card content: 1.5rem padding minimum
- Card header: Flex between, padding-bottom 1.5rem + border
- Card body: Flex col, gap 1rem

### Button Consistency
- All buttons: 48px height, uppercase text, 600 weight
- Icon + text: 0.5rem gap
- All variants: Same states (hover, active, disabled)

### Table Consistency
- Header: Dark background, uppercase, 600 weight
- Cell content: 1rem padding all sides
- Row height: 48px minimum
- Borders: Light, 1px solid

---

## 📱 RESPONSIVE DESIGN

### Breakpoints
- **Desktop**: ≥ 1200px (12 columns)
- **Tablet**: 768px - 1199px (6 columns)
- **Mobile**: < 768px (1 column, stacked)

### Key Changes

**Navbar**:
- Desktop: Full menu visible
- Tablet: Menu hidden, hamburger (when added)
- Mobile: Menu hidden, hamburger

**Grid**:
- Desktop: col-8 + col-4 (side-by-side)
- Tablet: col-6 + col-6 (stacked)
- Mobile: col-12 (full width stacked)

**Tables**:
- Desktop: Full table visible
- Mobile: Horizontal scroll or card layout

**Forms**:
- Desktop: Multi-column layout
- Mobile: Single column, full width

**Buttons**:
- Desktop: Inline (gap-md between)
- Mobile: Stacked, full width

---

## 🔧 IMPLEMENTATION CHECKLIST

### Global CSS
- [x] CSS variables for colors, spacing, shadows
- [x] Reset and base styles
- [x] Typography scale (h1-h6)
- [x] Utility classes (flex, gap, spacing)
- [x] Component styles (btn, card, badge, form)
- [x] Layout system (grid, container, flexbox)
- [x] Responsive breakpoints
- [x] Scrollbar styling
- [x] Focus states for accessibility
- [x] Transition/animation definitions

### Home Page
- [x] Navbar with logo and navigation
- [x] Hero section with CTA
- [x] Stats strip (4 columns)
- [x] Featured auctions grid (3 cards)
- [x] Categories section (4 cards)
- [x] Trust & features section
- [x] CTA section with buttons
- [x] Footer (4 columns, links, copyright)
- [x] Mobile responsive layout
- [x] All links functional

### Admin Dashboard
- [x] Fixed sidebar navigation (280px)
- [x] Main content area
- [x] Statistics grid (4 columns)
- [x] Recent users table
- [x] Recent auctions table
- [x] Tab switching functionality
- [x] Active states for nav items
- [x] Responsive tablet/mobile layout
- [x] Proper spacing and alignment
- [x] Card hover effects

### Product Page
- [x] Product gallery (main + thumbnails)
- [x] Auction information panel
- [x] Bid section with input
- [x] Shipping and protection info
- [x] Seller profile card
- [x] Bid history table
- [x] Product description section
- [x] Proper 6/6 column layout
- [x] Mobile responsive
- [x] All CTAs functional

### Checkout Page
- [x] Step indicator (3 steps)
- [x] Shipping address form
- [x] Shipping method selection
- [x] Sticky order summary (right)
- [x] Price breakdown with total
- [x] Promo code input
- [x] Trust badges
- [x] Action buttons
- [x] Proper 8/4 column layout
- [x] Mobile responsive

---

## ✨ PRO DESIGN TIPS

1. **Never Break Grid**: All elements snap to 8px grid
2. **Consistent Spacing**: Use spacing variables, never hardcode
3. **Visual Hierarchy**: Use size, weight, and color (not all three)
4. **Whitespace**: More whitespace = more premium
5. **Alignment**: Use flex/grid utilities, never position absolute
6. **Colors**: Use 3 max (primary, secondary, accent)
7. **Shadows**: Subtle is better (use --shadow variables)
8. **Borders**: 1px light, never thick borders
9. **Icons**: Consistent style, vertically centered
10. **Responsive**: Test at 320px, 768px, 1200px, 1920px

---

## 🚀 Pages Available
- **Home**: `/home` or `/`
- **Admin Dashboard**: `/admin-dashboard`
- **Product/Auction**: `/product`
- **Checkout**: `/checkout`
- **Login**: `/login`
- **Register**: `/register`

---

## 📊 File Structure
```
frontend/
├── assets/
│   ├── professional.css (Main design system)
│   ├── style.css (Legacy - can be deprecated)
│   └── images/
└── pages/
    ├── home-new.html (Professional design)
    ├── admin-dashboard-new.html (Professional design)
    ├── product-new.html (Professional design)
    ├── checkout-new.html (Professional design)
    └── [other pages]
```

---

**Design Version**: 1.0 - Professional Startup Grade
**Last Updated**: January 16, 2026
**Status**: Production Ready ✅
