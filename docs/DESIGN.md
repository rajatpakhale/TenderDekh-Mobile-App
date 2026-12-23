# TenderDekho --- Design System Foundation

**Status:** Initial design baseline\
**Platforms:** Web and React Native (Expo)\
**Icon library:** Lucide

> This document consolidates the initial visual direction and UI
> component requirements. Values not specified in the brainstorming
> reference are marked TBD rather than invented.

## 1. Design system goals

-   Make tender information easy to scan and compare.
-   Support data-heavy workflows without unnecessary visual complexity.
-   Keep interaction patterns consistent across web and mobile.
-   Use reusable components with clearly defined variants and states.
-   Prioritise accessibility, legibility and touch usability.
-   Provide AI-assisted implementation tools with an explicit reference.

## 2. Product context

TenderDekho helps contractors and suppliers discover relevant government
tenders in Maharashtra, review tender information, track opportunities,
and manage a personal bid pipeline. It supports discovery and workflow
management; it does not submit bids on government portals.

Primary areas: 1. Welcome and authentication 2. Onboarding and
preferences 3. Discover and search 4. Tender details 5. Tracked tenders
6. Bid pipeline 7. Alerts 8. Profile and preferences

## 3. Colour system

Values below are transcribed from the initial Brainstorming.pdf.

### Primary --- Blue

  Token               Hex         RGB
  ------------------- ----------- ---------------
  Primary Dark        `#0B41A8`   11, 65, 168
  Primary Default     `#1B60E0`   27, 96, 224
  Primary Highlight   `#4685FB`   70, 133, 251
  Primary Light       `#C6D9FA`   198, 217, 250
  Primary Lighter     `#E3ECFD`   227, 236, 253
  Primary Lightest    `#F1F6FE`   241, 246, 254

### Secondary --- Green

  Token                 Hex         RGB
  --------------------- ----------- ---------------
  Secondary Dark        `#335F1B`   51, 95, 27
  Secondary Default     `#66BF36`   102, 191, 54
  Secondary Highlight   `#7CCC50`   124, 204, 80
  Secondary Light       `#DBF1CF`   219, 241, 207
  Secondary Lighter     `#EDF8E7`   237, 248, 231
  Secondary Lightest    `#F6FDF3`   246, 253, 243

### Tertiary --- Orange

  Token                Hex         RGB
  -------------------- ----------- ---------------
  Tertiary Dark        `#963216`   150, 50, 22
  Tertiary Default     `#E45412`   228, 84, 18
  Tertiary Highlight   `#F68D41`   246, 141, 65
  Tertiary Light       `#F9B678`   249, 182, 120
  Tertiary Lighter     `#FCD5AC`   252, 213, 172
  Tertiary Lightest    `#FFF6ED`   255, 246, 237

### Error --- Red

  Token             Hex         RGB
  ----------------- ----------- ---------------
  Error Dark        `#991B1B`   153, 27, 27
  Error Default     `#B91C1C`   185, 28, 28
  Error Highlight   `#EF4444`   239, 68, 68
  Error Light       `#F87171`   248, 113, 113
  Error Lighter     `#FECACA`   254, 202, 202
  Error Lightest    `#FEF2F2`   254, 242, 242

### Neutral

  Token                 Hex         Role in source
  --------------------- ----------- -----------------------------
  Title Active          `#0B1528`   Active title text
  Body                  `#2B3E64`   Body text
  Label & Placeholder   `#8A9ABF`   Labels and placeholder text
  Disabled              `#D4DCED`   Disabled UI

The brainstorming reference also shows swatches named **Border & Line**,
**Background**, and **White-Off**. Their exact hex values are not
reliably available in the extracted source. Sample or confirm them from
the original reference; do not guess.

### Suggested semantic roles (proposal)

  Role                                    Suggested token
  --------------------------------------- ----------------------------
  Primary actions and active navigation   Primary Default
  Selected primary surfaces               Primary Lightest / Lighter
  Positive status and success             Secondary family
  Attention and closing-soon states       Tertiary family
  Errors and destructive states           Error family
  Main text                               Title Active
  Body copy                               Body
  Placeholder / secondary labels          Label & Placeholder
  Disabled content                        Disabled

**Product semantics:** Green must not imply official tender eligibility.
Preference match is not an eligibility guarantee. Define distinct
meanings for closing-soon, overdue, closed and corrigendum states. Pair
status colours with text or icons; never rely on colour alone.

## 4. Spacing and touch guidelines

The brainstorming reference specifies:

  Guideline                              Initial value
  ------------------------------------ ---------------
  Minimum touch target                            40px
  Visual balance spacing on devices               20px
  Spacing between grouped components              10px
  Spacing between component groups                40px

The reference also includes an outer-to-inner padding illustration
labelled 24px, 8px and 16px. Treat those as measurements for that
example, not universal padding rules.

Validate spacing at desktop and mobile breakpoints. Exact page margins,
grid columns, card padding and breakpoints remain TBD.

## 5. Typography

The source does not specify a font family, full type scale, weights,
line heights or tracking. Define these before final UI implementation:

-   Font family and fallback stack
-   Display / page heading
-   Section heading
-   Card title
-   Body and supporting text
-   Labels and metadata
-   Button text
-   Weights, line heights and responsive behaviour

Do not invent final typography measurements from the colour reference.

## 6. Icon system --- Lucide

**Selected icon family: Lucide.**

-   Web package: `lucide-react`
-   React Native / Expo package: `lucide-react-native`
-   Suggested icon sizes: 16px, 20px and 24px.
-   Use 20px for most navigation and common actions.
-   Use 16px for compact metadata and dense table contexts.
-   Use 24px for prominent mobile actions where appropriate.
-   Keep icon meanings and names consistent across platforms.
-   Avoid mixing icon libraries.
-   Provide accessible labels for icon-only controls.
-   Ensure the interactive hit area meets the touch-target guideline.
-   Use text labels when an icon's meaning may be ambiguous.

### Initial icon mapping

  Purpose              Lucide icon name
  -------------------- ----------------------
  Search               `search`
  Dashboard            `layout-dashboard`
  Tracked / bookmark   `bookmark`
  Alerts               `bell`
  Documents            `file-text`
  Filters              `filter`
  Dates / calendar     `calendar-days`
  Location             `map-pin`
  Bid pipeline         `briefcase-business`
  Profile              `user-round`
  Preferences          `sliders-horizontal`
  Open source portal   `external-link`
  Back                 `arrow-left`
  More actions         `ellipsis`
  Close                `x`
  Sort                 `arrow-up-down`
  Download             `download`
  Upload               `upload`
  Information          `info`
  Warning              `alert-triangle`
  Success              `check-circle`
  Error                `circle-alert`

Check availability against the installed Lucide package version before
implementation. If an icon is unavailable, use the closest semantically
accurate Lucide equivalent and document the substitution.

## 7. Component inventory

Build reusable components with variants, states and responsive
behaviour. Avoid one-off components when a pattern can be shared.

### Foundations

-   Colour, typography and spacing tokens
-   Radius, border and elevation tokens
-   Breakpoints and layout grid
-   Icon sizing and usage
-   Motion principles
-   Accessibility rules

### Navigation

-   Web sidebar
-   Mobile bottom navigation
-   Top bar / page header
-   Breadcrumbs (where needed)
-   Tabs
-   Back navigation
-   Account / profile menu

### Actions

-   Primary, secondary, tertiary/text and destructive buttons
-   Icon button
-   Button with leading / trailing icon
-   Loading button

States: default, hover (web), pressed, focused, disabled and loading.

### Form controls

-   Text input and search input
-   Text area
-   Single-select dropdown
-   Searchable select
-   Multi-select
-   Checkbox and radio button
-   Switch
-   Date picker
-   Filter chip
-   Form field with label, hint and error

States: default, focused, filled, selected, error, disabled and
read-only where applicable.

### Tender discovery

-   Search and search suggestions
-   Quick filter
-   Filter panel / drawer
-   Sort control
-   Selected filter chips
-   Tender card
-   Tender list / result count
-   Pagination or incremental loading
-   Empty search results
-   Loading skeleton
-   Error / retry state

### Tender information

-   Tender title and metadata header
-   Tender status badge
-   Deadline banner
-   Tender metadata grid
-   Preference-match summary
-   Eligibility information section
-   Milestone / dates list
-   BOQ table
-   Mandatory document list
-   Document row and download action
-   Source portal link
-   Corrigendum / notice history

### Tracking and pipeline

-   Track / untrack action
-   Tracked tender list item
-   Pipeline stage selector
-   Pipeline board / stage columns (only if supported by final layout)
-   Pipeline tender card
-   Empty pipeline state
-   Confirmation dialog for destructive actions

The current product baseline defines a `shortlisted` pipeline stage. Do
not add more stages without a product decision.

### Alerts

-   Alert list item
-   Unread / read state
-   Closing-soon alert
-   Corrigendum alert
-   Alert timestamp
-   Empty alerts state

### Feedback and system states

-   Toast / snackbar
-   Confirmation and information dialogs
-   Tooltip and popover
-   Inline validation message
-   Loading skeleton
-   Empty state
-   Error state
-   Offline / connection state where needed

## 8. Component variants and states

Document relevant states per component:

-   Default
-   Hover (web)
-   Focus-visible
-   Pressed
-   Selected
-   Disabled
-   Loading
-   Success
-   Warning
-   Error
-   Empty
-   Read-only

Do not force every state onto every component; specify states that make
sense for its behaviour.

## 9. Screen-to-component mapping

  -----------------------------------------------------------------------
  Screen                              Primary components
  ----------------------------------- -----------------------------------
  Welcome / authentication            Brand mark, Google sign-in button,
                                      guest explore action

  Onboarding                          Stepper, profile form, district
                                      select, category multi-select

  Discover                            Search, quick filters, filter
                                      panel, sort, tender cards, result
                                      count

  Tender details                      Deadline banner, metadata, tabs,
                                      BOQ table, document list, track and
                                      pipeline actions

  Tracked tenders                     Tender list, status badge, untrack
                                      action, empty state

  Bid pipeline                        Pipeline stage, tender cards, stage
                                      selector, empty state

  Alerts                              Alert list, alert type, unread
                                      state, timestamp

  Profile                             Profile form, preferences, tracked
                                      and pipeline counts
  -----------------------------------------------------------------------

## 10. Accessibility and usability

-   Maintain readable text contrast and validate actual
    foreground/background combinations.
-   Never rely on colour alone to communicate status.
-   Provide visible keyboard focus states on web.
-   Give icon-only controls accessible names.
-   Use persistent form labels, not placeholder-only labels.
-   Place validation messages close to the relevant field and explain
    how to fix errors.
-   Use at least 40px touch targets as the initial project guideline.
-   Support text scaling and avoid clipping important labels.
-   Make date formats and deadlines unambiguous.
-   Use semantic headings and table structures on web.
-   Design loading, empty and error states explicitly.

## 11. Cross-platform implementation

Target platforms: - Web application - React Native mobile application
using Expo

Share where practical: - Design token values - TypeScript types -
Validation schemas - API contracts and API client logic - Business
rules - Icon naming conventions

Do not force identical UI components across web and mobile when platform
interaction patterns differ. Keep the visual language consistent while
allowing platform-appropriate layouts and controls.

## 12. X-Ray workflow for AI-assisted UI building

Use the X-Ray method when building a screen from a visual reference or a
clearly described visual direction.

### Step 1 --- Content block

List every visible screen element in order, with exact text and
placement. Specify important icon and image sizes, selected states, and
what fills the rest of the screen.

### Step 2 --- Five-line visual recipe

1.  **Type:** family, weight, scale, tracking and leading.
2.  **Colour:** exact hex values and semantic roles.
3.  **Surface:** material, edges, corners, depth and shadows.
4.  **Spacing:** base unit, margins, padding, grid and layout positions.
5.  **Motion:** trigger, element, duration, easing and purpose.

Mark anything inferred from a static image as **assumed**.

### Step 3 --- Prompt blocks

Convert the content block and five visual lines into a build prompt.
Give exact values wherever the tool is likely to guess incorrectly. Keep
the content block unchanged when testing visual variations.

### Step 4 --- Line-by-line validation

Compare the generated screen with the reference at the same width. Mark
each line: - Match - Off - Can't tell

Reword only lines that are off. Re-check after each run. Test the prompt
in fresh runs and stop when the design matches or after four versions,
following the X-Ray guide.

### X-Ray rules

-   Measure the reference rather than relying on memory.
-   State the screen width associated with each measurement.
-   Specify headline line breaks where they matter.
-   Name ambiguous icon shapes explicitly.
-   Give exact colours for fills and text.
-   Pin bottom-positioned elements relative to the screen edge.
-   Avoid vague descriptors such as "clean", "modern", "premium", "airy"
    or "tight".
-   Compare the generated output independently; do not ask the tool to
    validate its own first output.

## 13. Initial implementation priority

1.  Colour, typography, spacing and icon foundations
2.  Buttons and form controls
3.  Navigation
4.  Search and filter components
5.  Tender card and status system
6.  Tender detail components
7.  Tracking and pipeline components
8.  Alerts
9.  Empty, loading, error and confirmation states

Start with Discover because it exercises many of the core reusable
patterns. Validate components using realistic tender records before
expanding the library.

## 13a. Visual layout language (approved 16 Dec 2026)

Approved by the user from a reference screen. It sets layout and shape only;
the colour tokens above are unchanged.

-   **Canvas:** soft gradient background (Primary Lightest with faint blue
    and green radial tints). Content sits on white cards.
-   **Cards:** white, 24 px radius, no border, soft shadow (`card`
    utility). The sidebar uses a translucent card (`card-soft`).
-   **Shape:** buttons, chips, inputs-as-search and badges are fully
    rounded pills; form controls use a 16 px radius; minimum height 44 px.
-   **Headlines:** large two-tone page titles. The first words are Title
    colour; the rest are Body at 45% opacity (e.g. "Discover *tenders*").
-   **Icon tiles:** round tinted icon circles (Primary, Secondary or
    Tertiary Lightest with the Dark shade icon) lead list rows, stat
    tiles and quick filters.
-   **Selected state:** a dark pill (Title colour background, white text)
    for the active nav item, selected chips and pill radios.
-   **Highlight card:** a green-gradient card with a full-width white pill
    button, used only for the profile-completion prompt. It is never used
    for an upsell or to imply eligibility.
-   **Navigation:** a greeting pill in the top bar ("Hello, {name}!" with
    an avatar and a menu) and round white icon buttons for Tour and
    Alerts. On mobile, a floating white pill bottom nav: the active item
    is a dark pill with icon and label; other items are outlined circles
    with accessible names.
-   **List rows:** a tinted icon circle, title and meta, and a round
    outlined arrow button that fills dark on hover.

## 14. Open decisions

The following are not fully specified by the brainstorming reference and
need confirmation:

-   Exact font family and type scale
-   Exact Border & Line, Background and White-Off hex values
-   Complete spacing scale and responsive breakpoints
-   Border radius and elevation values
-   Final web layout and navigation behaviour
-   Final mobile navigation behaviour
-   Dark mode requirement
-   Motion and animation rules
-   Final component dimensions and variants
-   Whether the pipeline is a list or a board on each platform

Do not silently invent these values. Propose options, test them in
representative screens, and record approved decisions here.

------------------------------------------------------------------------

## Instructions for AI implementation tools

Before implementing UI:

1.  Read this document and the product requirements (`PRODUCT.md` and
    [`Tender.md`](Tender.md)).
2.  Inspect the existing repository and identify the actual framework,
    packages and conventions.
3.  Reuse existing components and tokens where appropriate; do not
    replace working architecture without a reason.
4.  Use Lucide as the icon family.
5.  Do not invent product requirements, tender data, eligibility rules
    or workflow stages.
6.  Treat values marked TBD as unresolved.
7.  Build components with appropriate variants, states and accessibility
    support.
8.  Validate the UI at intended viewport sizes.
9.  Report assumptions, implementation decisions and deviations from
    this specification.

**Design principle:** Consistent visual language, clear tender
information, and predictable interactions across web and mobile.
