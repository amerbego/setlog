# SETLOG --- Brand & Product Design Specification

**Version:** 1.0\
**Status:** Visual direction / implementation handoff\
**Platform:** Mobile-first web app (responsive, installable PWA-ready)\
**Design direction:** Swiss minimalism × Apple-inspired interface × warm
liquid gradients

------------------------------------------------------------------------

## 1. Product and brand direction

### Product concept

SETLOG is a focused strength-training companion for logging workouts
with minimal friction. It helps users record exercises, sets, reps,
weight, rest periods and training history, then turns that information
into useful progress charts and training insights.

The app should feel like a considered digital product rather than a
generic gym tracker. It should be calm, precise and premium, while still
having enough energy to make training feel engaging.

### Brand attributes

-   **Focused:** remove distractions and keep the current training task
    obvious.
-   **Precise:** clear numbers, consistent spacing and reliable data
    presentation.
-   **Minimal:** only show information that helps the user act or
    understand progress.
-   **Premium:** refined typography, soft materials, subtle depth and
    restrained motion.
-   **Energetic:** orange gradient moments provide warmth and momentum
    without overwhelming the interface.

### Design principle

> Quiet interface. Strong data. Warm energy.

The interface is predominantly warm off-white and charcoal. Orange is
the main brand accent, used for active states, progress, selected
controls and occasional gradient surfaces. It should not become a
full-screen orange theme.

------------------------------------------------------------------------

## 2. Visual identity

### Logo direction

Use a simple, geometric training mark that can work as an app icon and
as a small navigation symbol. The reference concept is a compact
dumbbell/barbell motif made from a few strong strokes.

**Logo requirements** - Simple silhouette, legible at 16--24 px. -
Monochrome by default. - Orange gradient may be used for the app icon
background, not required in the core logo. - Avoid detailed
illustrations, mascots and literal gym imagery. - Wordmark: `SETLOG`
in uppercase with moderate letter spacing.

The generated brandboard is a visual direction, not a final vector logo.
Rebuild the mark as SVG in the implementation.

### Colour palette

Use these as initial design tokens. Adjust only if contrast testing
requires it.

  Token                           Hex Role
  ----------------------- ----------- ------------------------------------
  `--color-orange`          `#FF7A1A` Primary brand accent
  `--color-orange-deep`     `#E85D04` Active accent / chart emphasis
  `--color-peach`           `#FFD9C2` Soft orange tint
  `--color-cream`           `#FAF8F5` Main app background
  `--color-bone`            `#F1EFEC` Secondary background / surfaces
  `--color-stone`           `#D9D6D1` Borders, dividers, inactive tracks
  `--color-charcoal`        `#1A1A1A` Primary text
  `--color-muted`           `#77736E` Secondary text
  `--color-white`           `#FFFFFF` Cards and high-contrast surfaces
  `--color-success`         `#4F755B` Completed / positive state
  `--color-danger`          `#C94B43` Destructive / error state

### Colour usage ratio

As a general visual guide: - 65--75% cream, bone and white. - 15--25%
charcoal and neutral text. - 5--10% orange and peach accents.

Orange is the main accent colour, but it should be used selectively.
Avoid filling every card, icon and button with orange.

### Gradient system

Gradients should feel like soft, flowing light rather than a decorative
wallpaper.

**Primary orange gradient**

``` css
background: linear-gradient(
  135deg,
  #FFD9C2 0%,
  #FF9A4D 45%,
  #FF7A1A 100%
);
```

**Subtle accent gradient**

``` css
background: linear-gradient(
  145deg,
  rgba(255, 217, 194, 0.18) 0%,
  rgba(255, 122, 26, 0.30) 100%
);
```

**Neutral glass surface**

``` css
background: rgba(255, 255, 255, 0.58);
backdrop-filter: blur(24px) saturate(145%);
-webkit-backdrop-filter: blur(24px) saturate(145%);
border: 1px solid rgba(255, 255, 255, 0.72);
```

**Gradient rules** - Use a large, blurred orange shape behind selected
hero areas, not behind every component. - Keep the gradient mostly at
the edge or lower corner of a section. - Use orange as a soft glow or
curved field; avoid sharp multi-colour ribbons. - Never put a gradient
behind dense text or data labels if it reduces legibility. - On the
active workout screen, a gradient can sit behind the rest timer. - On
analytics screens, use orange for the data series and a very light
orange chart fill.

------------------------------------------------------------------------

## 3. Typography

### Typeface

Preferred stack:

``` css
font-family:
  -apple-system,
  BlinkMacSystemFont,
  "SF Pro Display",
  "SF Pro Text",
  "Helvetica Neue",
  Arial,
  sans-serif;
```

Use the native system font where possible. If a custom font is required,
use a clean neo-grotesk such as Inter. Avoid decorative, rounded or
overly futuristic fonts.

### Type character

-   Strong, clean sans-serif.
-   Large headlines with compact line-height.
-   Uppercase labels can use letter spacing.
-   Numbers should be highly legible and visually prominent.
-   Body copy should be sentence case, not all caps.

### Suggested type scale

  Style               Size   Line height   Weight Use
  ------------ ----------- ------------- -------- -----------------------------
  Display            36 px          1.08      600 Dashboard greeting / hero
  H1                 30 px          1.12      600 Main page title
  H2                 22 px           1.2      600 Section heading
  H3                 17 px           1.3      600 Card / exercise title
  Body           15--16 px          1.45      400 Main content
  Body small         13 px           1.4      400 Supporting text
  Label          11--12 px           1.3      600 Metadata / uppercase labels
  Metric         32--44 px           1.0      500 Timer / key statistics

Use letter spacing of approximately `0.12em` for small uppercase
navigation labels. Do not apply wide tracking to paragraphs or numeric
values.

------------------------------------------------------------------------

## 4. Layout and spacing

### Grid

-   Mobile-first layout.
-   Base spacing unit: 4 px.
-   Main horizontal padding: 22--24 px on mobile.
-   Section spacing: 28--36 px.
-   Card internal padding: 18--22 px.
-   Use consistent alignment and a restrained number of columns.

### Radius

  Component                          Radius
  ----------------------------- -----------
  Small icon button                  999 px
  Pill / segmented control           999 px
  Standard card                   22--26 px
  Bottom navigation container        999 px
  Input                           14--16 px
  Large hero surface              28--32 px

Avoid excessive rounding on every small element. Use a consistent radius
system.

### Borders and shadows

-   Prefer a fine translucent border over a dark outline.
-   Use soft, low-opacity shadows only to establish hierarchy.
-   Avoid heavy drop shadows and strong black strokes.
-   Dividers should be subtle: `rgba(26, 26, 26, 0.08)`.

------------------------------------------------------------------------

## 5. Component language

### Cards

Cards are the main structural element.

**Standard card** - Cream/white translucent surface. - 1 px subtle
border. - 22--26 px radius. - Minimal shadow. - Consistent internal
padding.

**Hero workout card** - Large and visually calm. - May use the orange
gradient as a background glow behind a translucent glass surface. -
Contains workout name, muscle group summary and a clear arrow/action. -
Should not look like a promotional banner.

**Data card** - White or bone surface. - Clear title and unit labels. -
Chart or metric gets visual priority. - Avoid unnecessary icons and
decoration.

### Buttons

**Primary action** - Use a warm orange fill or very light orange-tinted
surface. - Text should be charcoal or white depending on contrast. -
Rounded pill or 16--18 px radius. - Medium weight, never overly bold. -
Example: `COMPLETE SET`.

**Secondary action** - Neutral glass or bone background. - Charcoal
text. - Fine border. - Example: `+30 SEC`, `SKIP REST`.

**Destructive action** - Use muted red only when necessary. - Do not use
orange for destructive actions.

Avoid large, pure-black buttons. The interface should feel inviting, not
aggressive.

### Liquid glass

Use Apple-inspired glass sparingly for: - Bottom pill navigation. -
Floating timer controls. - Segmented controls. - Small floating icon
buttons. - Optional active workout overlay.

Glass should have: - Translucent white fill. - Backdrop blur. - Thin
bright border. - Very subtle inner highlight. - Low-contrast shadow.

Do not apply glass to every card. Too much blur makes the app visually
soft and reduces readability. Important data areas should remain solid
and clear.

### Pill navigation

Use a floating pill-shaped bottom navigation bar with four destinations:

1.  **TRAIN** --- workout dashboard.
2.  **PROGRESS** --- analytics and insights.
3.  **HISTORY** --- previous sessions / calendar.
4.  **PROFILE** --- settings and personal details.

The active destination uses a slightly brighter inset pill and an orange
icon or small accent. Inactive items use muted charcoal/gray icons.

On smaller screens: - Respect the safe area at the bottom. - Keep the
navigation above the home indicator. - Ensure tap targets are at least
44 × 44 px. - Do not let the bar cover scrollable content.

------------------------------------------------------------------------

## 6. App information architecture

### Main navigation

  Destination   Purpose
  ------------- ------------------------------------------
  Train         Start and manage workouts
  Progress      Strength, volume, frequency and insights
  History       Past workouts and calendar
  Profile       Exercises, settings and personal data

### Train dashboard

The dashboard should answer three questions quickly: 1. What can I train
now? 2. What have I completed this week? 3. What is my next relevant
action?

**Suggested content order** 1. Header: `TRAIN`, profile/quick action. 2.
Greeting: `GOOD MORNING, [NAME]`. 3. Featured workout card: e.g. PUSH.
4. Weekly progress: `3 / 4 SESSIONS`. 5. Planned sessions list. 6.
Optional recent activity or personal record.

Avoid putting too many stats above the fold. The featured workout and
weekly progress are the priority.

### Active workout

This is the most important functional screen. It must be fast to use
between sets.

**Header** - Back/finish control. - Workout name. - More options.

**Rest timer** - Large countdown. - Circular progress indicator. -
`+30 SEC` action. - Pause/resume or skip action. - Orange accent may be
used in the timer progress arc or soft background glow.

**Exercise/set panel** - Exercise name. - Current set indicator. - Set
rows with: - Set number. - Weight in kg. - Reps. - Completion state. -
Clearly highlight the current set. - Provide a direct action to
complete/log the set.

**Logging behaviour** - Weight and reps should be editable quickly. -
Use numeric inputs with appropriate mobile keyboards. - Support
previous-set values as sensible defaults. - Preserve the previous
exercise's values where relevant. - Clearly show completed sets. - Make
it easy to add, remove or edit a set without navigating away.

**Rest behaviour** - Starting/completing a set should trigger the
configured rest timer. - Timer must continue accurately if the user
switches tabs or the screen locks, subject to browser/PWA limitations. -
Provide quick adjustments such as `+15 SEC`, `+30 SEC` and `SKIP`. -
Show the next exercise or next set context where useful. - Do not make
sound/vibration mandatory; provide user settings.

### Progress dashboard

The progress screen should make training development understandable.

**Top-level tabs** - STRENGTH - VOLUME - FREQUENCY

**Strength** - Exercise selector. - Estimated 1RM or best working set. -
Time-series chart. - Date range selector. - Recent personal record.

**Volume** - Total training volume (kg × reps). - Volume by week. -
Volume by muscle group. - Comparison with previous period.

**Frequency** - Sessions per week. - Training days / consistency. -
Muscle-group frequency. - Calendar or weekly activity view.

**Insights** Examples: - `+12.8%` estimated strength over 8 weeks. -
Most improved exercise. - Most frequently trained muscle group. - Weekly
consistency. - Exercises with no recent progression. - Training volume
trend.

Insights must be calculated from actual logged data. Do not show
invented or static claims in the production app. If there is
insufficient data, show a clear empty state such as
`LOG MORE SESSIONS TO SEE YOUR TREND`.

### History

-   List previous workouts by date.
-   Show workout duration, exercises and total sets.
-   Allow users to open a session and inspect its exact logged data.
-   Include a calendar or timeline view if it remains uncluttered.
-   Support editing or deleting a session with confirmation.

### Profile and settings

Include: - Units: kg / lb. - Rest timer defaults. - Exercise library. -
Personal bodyweight (optional). - Theme preference. - Notification and
haptic preferences. - Data export / account controls.

------------------------------------------------------------------------

## 7. Data model recommendations

The interface should be backed by a structured model rather than storing
workout information as free-form text.

### Workout template

``` ts
type WorkoutTemplate = {
  id: string;
  name: string;
  description?: string;
  exerciseIds: string[];
  createdAt: string;
  updatedAt: string;
};
```

### Exercise

``` ts
type Exercise = {
  id: string;
  name: string;
  muscleGroups: string[];
  equipment?: string;
  movementPattern?: string;
  isCustom: boolean;
};
```

### Workout session

``` ts
type WorkoutSession = {
  id: string;
  templateId?: string;
  name: string;
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  status: "in_progress" | "completed" | "abandoned";
  exercises: SessionExercise[];
};
```

### Session exercise and sets

``` ts
type SessionExercise = {
  id: string;
  exerciseId: string;
  exerciseNameSnapshot: string;
  order: number;
  sets: WorkoutSet[];
};

type WorkoutSet = {
  id: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  completed: boolean;
  completedAt?: string;
  restSecondsAfter?: number;
  setType?: "warmup" | "working" | "drop" | "failure";
};
```

### Important calculations

-   **Volume:** sum of `weightKg × reps` for completed working sets.
-   **Estimated 1RM:** use one consistent formula and label it as
    estimated. For example, Epley: `weight × (1 + reps / 30)`.
-   **Personal record:** define whether it refers to max weight,
    estimated 1RM, or volume; label the metric clearly.
-   **Workout duration:** `completedAt - startedAt`, with pauses handled
    consistently.
-   **Frequency:** count completed sessions in a selected time window.

Never mix warm-up sets with working sets in volume or strength insights
unless the user explicitly chooses that behaviour.

------------------------------------------------------------------------

## 8. Charts and data visualisation

Charts should be simple, accurate and readable.

### Chart styling

-   Main line: orange (`#E85D04` or `#FF7A1A`).
-   Area fill: low-opacity peach/orange.
-   Gridlines: very light stone.
-   Labels: muted charcoal.
-   Active data point: orange circle.
-   Avoid 3D charts, gradients with high opacity, excessive legends and
    unnecessary animation.

### Chart types

  Metric                      Recommended chart
  --------------------------- ------------------------------
  Estimated 1RM over time     Line chart
  Weekly volume               Bar chart
  Training frequency          Bar chart / calendar heatmap
  Muscle group distribution   Simple horizontal bars
  Workout duration            Line or bar chart

Always show units and date ranges. Do not truncate axes in a misleading
way. Provide a textual summary alongside charts for accessibility.

------------------------------------------------------------------------

## 9. Interaction and motion

Motion should support understanding, not decorate the interface.

### Recommended transitions

-   Screen transitions: 180--260 ms, ease-out.
-   Button press: subtle scale to 0.98.
-   Card appearance: restrained fade/slide.
-   Timer ring: smooth progress update.
-   Set completion: quick checkmark state transition.
-   Chart reveal: short, subtle animation.

Avoid: - Constantly moving gradient backgrounds. - Large elastic/bouncy
transitions. - Parallax that competes with the workout. - Long
animations after logging a set.

Respect `prefers-reduced-motion`.

------------------------------------------------------------------------

## 10. Accessibility and usability

-   Maintain WCAG AA contrast for normal text wherever possible.
-   Do not communicate completion or errors by colour alone.
-   Use accessible labels for icon-only controls.
-   Minimum touch target: 44 × 44 px.
-   Ensure forms work with mobile keyboards.
-   Keep focus states visible.
-   Support keyboard navigation on desktop.
-   Use semantic headings and buttons.
-   Include text alternatives or summaries for charts.
-   Keep important controls reachable with one hand during training.

------------------------------------------------------------------------

## 11. Responsive behaviour

Although the product is mobile-first, it is a web app and should work on
desktop.

### Mobile: 320--767 px

-   Single-column layout.
-   Floating pill navigation.
-   Sticky or easily reachable workout actions.
-   Compact chart labels.
-   No horizontal overflow.

### Tablet: 768--1023 px

-   Wider cards and optional two-column dashboard.
-   Keep workout logging focused in a central column.
-   Navigation can remain pill-based.

### Desktop: 1024 px and above

-   Constrain content width to approximately 1100--1240 px.
-   Use a left navigation rail or top navigation if more practical.
-   Dashboard may use a two-column grid.
-   Active workout can use a main logging panel with a secondary session
    summary.
-   Avoid stretching data cards across the entire viewport.

------------------------------------------------------------------------

## 12. Suggested CSS tokens

``` css
:root {
  color-scheme: light;

  --color-orange: #FF7A1A;
  --color-orange-deep: #E85D04;
  --color-peach: #FFD9C2;

  --color-cream: #FAF8F5;
  --color-bone: #F1EFEC;
  --color-stone: #D9D6D1;
  --color-charcoal: #1A1A1A;
  --color-muted: #77736E;
  --color-white: #FFFFFF;

  --color-success: #4F755B;
  --color-danger: #C94B43;

  --surface-card: rgba(255, 255, 255, 0.72);
  --surface-glass: rgba(255, 255, 255, 0.58);
  --border-subtle: rgba(26, 26, 26, 0.08);
  --border-glass: rgba(255, 255, 255, 0.72);

  --radius-sm: 14px;
  --radius-md: 20px;
  --radius-lg: 26px;
  --radius-pill: 999px;

  --shadow-card:
    0 8px 28px rgba(32, 25, 18, 0.045);

  --shadow-glass:
    0 8px 28px rgba(32, 25, 18, 0.07);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
}
```

### Example glass utility

``` css
.glass {
  background: var(--surface-glass);
  border: 1px solid var(--border-glass);
  box-shadow: var(--shadow-glass);
  backdrop-filter: blur(24px) saturate(145%);
  -webkit-backdrop-filter: blur(24px) saturate(145%);
}
```

Use a solid fallback when `backdrop-filter` is unavailable.

------------------------------------------------------------------------

## 13. Implementation guidance for Claude Code

Treat this document and the accompanying brandboard PNG as the design
source of truth.

### Before implementation

1.  Inspect the existing repository and identify its framework, routing,
    styling system and data persistence.
2.  Do not replace working infrastructure without a reason.
3.  Establish reusable design tokens before building individual pages.
4.  Build the core app shell and navigation first.
5.  Implement the workout logging flow before secondary analytics.
6.  Use realistic sample data during development, but keep sample data
    clearly separated from real user data.

### Recommended component structure

``` text
src/
  components/
    app-shell/
      BottomPillNav
      PageHeader
    ui/
      GlassSurface
      Button
      IconButton
      SegmentedControl
      ProgressBar
      MetricCard
      EmptyState
    workout/
      WorkoutHeroCard
      ExerciseCard
      SetRow
      RestTimer
      WorkoutSummary
    progress/
      StrengthChart
      VolumeChart
      FrequencyChart
      InsightCard
  pages/
    TrainPage
    ActiveWorkoutPage
    ProgressPage
    HistoryPage
    ProfilePage
  data/
    exercises
    sampleWorkouts
  hooks/
    useWorkoutTimer
    useWorkoutSession
  lib/
    calculations
    persistence
  styles/
    tokens.css
    global.css
```

Adapt this structure to the existing project rather than forcing it if
the repository already has a sensible architecture.

### Build order

**Phase 1 --- Foundation** - Design tokens. - Typography and global
layout. - App shell. - Pill navigation. - Reusable cards, buttons and
inputs.

**Phase 2 --- Workout logging** - Workout dashboard. - Exercise
selection. - Set logging. - Weight/reps editing. - Rest timer. - Session
completion and summary.

**Phase 3 --- Progress** - Strength chart. - Volume chart. - Frequency
view. - Insight calculations. - Empty and loading states.

**Phase 4 --- Quality** - History and profile. - Persistence and data
validation. - Responsive layouts. - Accessibility. - Error handling and
edge cases.

### Functional acceptance criteria

-   A user can create or select a workout.
-   A user can add exercises and multiple sets.
-   Each set supports weight in kg and reps.
-   A user can mark a set complete and edit it afterwards.
-   Rest timer can start, pause, resume, add time and skip.
-   An active session survives ordinary navigation within the app.
-   A completed session is stored and visible in history.
-   Progress charts use stored session data, not hardcoded values.
-   Empty states appear when there is not enough data.
-   The UI works on common mobile viewport sizes.
-   The design remains readable when glass effects are unavailable.

------------------------------------------------------------------------

## 14. Do / Don't

### Do

-   Use whitespace as a design element.
-   Keep typography clean and consistent.
-   Use orange as the main accent, not as the whole interface.
-   Use gradients as occasional atmospheric surfaces.
-   Keep workout logging fast and obvious.
-   Use glass only for floating or layered UI.
-   Make data visualisations clear and honest.
-   Prefer subtle borders and soft shadows.

### Don't

-   Make the app look like a gaming dashboard.
-   Use black, high-contrast CTA buttons everywhere.
-   Use neon gradients or multiple competing accent colours.
-   Put blur behind every card.
-   Add decorative icons that do not communicate anything.
-   Use oversized headings on every screen.
-   Fake progress metrics in the production app.
-   Sacrifice usability for visual effects.

------------------------------------------------------------------------

## 15. Final design intent

The final product should feel like a premium Apple-native fitness
utility with a Swiss editorial layout: structured, calm, minimal and
highly functional. Warm orange brings energy to the interface, while
cream, charcoal and translucent surfaces keep it restrained.

The active workout experience is the functional centre of the product.
Every visual decision should make it easier to log a set, manage rest
and understand progress.

**Reference hierarchy** 1. This specification for design tokens,
behaviour and implementation intent. 2. The accompanying brandbook PNG
for visual direction. 3. Existing repository conventions for technical
architecture, unless they conflict with a requirement above.
