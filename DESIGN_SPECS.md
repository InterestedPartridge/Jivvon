# JIVVON Welcome Page - Design Specifications

## Design Analysis from Provided Images

### Color Palette

#### Light Mode
- **Background**: `#f8fafc` - Very light gray/white
- **Card Background**: `#ffffff` - Pure white
- **Primary Button**: `#4285f4` - Google Blue
- **Text Primary**: `#202124` - Near black
- **Text Secondary**: `#5f6368` - Medium gray
- **Border/Divider**: `#dadce0` - Light gray
- **Link Color**: `#1a73e8` - Darker blue for links
- **Input Background**: `#ffffff` - White

#### Dark Mode
- **Background**: `#0f172a` - Very dark blue/black
- **Card Background**: `#1e293b` - Dark slate
- **Primary Button**: `#4285f4` - Google Blue (same)
- **Text Primary**: `#ffffff` - White
- **Text Secondary**: `#9aa0a6` - Light gray
- **Border/Divider**: `#3c4043` - Dark gray
- **Link Color**: `#8ab4f8` - Light blue
- **Input Background**: `#2a3441` - Slightly lighter dark
- **Google Button Background**: `#2a3441` - Slightly lighter dark

### Typography

- **App Title (JIVVON)**: 28px, font-weight: 400 (normal)
- **Subtitle**: 14px, font-weight: 400
- **Tab Text**: 14px, font-weight: 500 (medium)
- **Button Text**: 14px, font-weight: 500
- **Input Text**: 14px
- **Footer Text**: 12px
- **Divider "OR"**: 12px, uppercase

### Spacing & Layout

- **Card Max Width**: 400px
- **Card Padding**: 48px (3rem) on all sides
- **Input Padding**: 12px vertical, 16px horizontal (py-3 px-4)
- **Button Padding**: 12px vertical (py-3)
- **Gap between major sections**: 24px (mb-6)
- **Gap between header and tabs**: 32px (mb-8)
- **Tab bottom padding**: 16px (pb-4)
- **Footer top margin**: 32px (mt-8)

### Border Radius

- **Card**: 16px (rounded-2xl)
- **Buttons**: 8px (rounded-lg)
- **Inputs**: 8px (rounded-lg)

### Borders & Effects

- **Card Shadow (Light)**: `0 1px 3px 0 rgba(60, 64, 67, 0.15)`
- **Card Shadow (Dark)**: `0 1px 3px 0 rgba(0, 0, 0, 0.3)`
- **Tab Active Indicator**: 2px height, positioned at bottom
- **Input Focus Ring**: 2px, color matches primary blue
- **Border Width**: 1px

### Icons

- **Shield Icon**: 24px (w-6 h-6), strokeWidth: 2
- **Google Icon**: 18px (w-[18px] h-[18px])

### Component Behavior

#### Tab System
- Two tabs: "Log in" and "Sign up"
- Active tab has blue text and bottom border
- Inactive tab has gray text
- Smooth color transitions

#### Email Form Flow
1. **Initial View**: 
   - Google button (full width)
   - Divider with "OR"
   - Email input field
   - "Continue with Email" button

2. **After Continue**:
   - Shows full form with password
   - Sign up adds "Full name" field
   - "Back" and submit button side by side

#### Interactive States
- **Hover on buttons**: opacity: 0.9
- **Focus on inputs**: Blue border color change
- **Links**: Underline on hover

### Key Design Changes Made

1. ✅ **Removed "Passwordless" option** - Now only Google and Email options
2. ✅ **Updated color scheme** - Changed from teal (#22b8cf) to Google Blue (#4285f4)
3. ✅ **Simplified layout** - Clean, minimal design matching Google's design language
4. ✅ **Two-step email flow** - Email first, then password (matching design)
5. ✅ **Proper tab styling** - Bottom border indicator instead of pill-style tabs
6. ✅ **Correct spacing** - Larger padding, proper gaps between elements
7. ✅ **Typography adjustments** - Exact font sizes and weights from design
8. ✅ **Shadow refinement** - Subtle shadows matching the reference images

### Responsive Behavior

- Container uses `max-w-[400px]` for consistent sizing
- Padding reduces on mobile with `p-4` on outer container
- All elements scale proportionally
- Works well in both light and dark themes

### Accessibility Features

- Proper focus states on all interactive elements
- Color contrast meets WCAG standards
- Semantic HTML structure
- Clear visual hierarchy
- Touch-friendly button sizes (44px minimum height)
