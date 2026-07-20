# SEG 3125 Assignment 5 — Bilingual Interactive Dashboard

## 1. Designer

- Name: `<NAME>`
- Student number: `<STUDENT_NUMBER>`

## 2. Dashboard Goal and Data

The domain of my dashboard is global financial markets. I created **Global Market Explorer**, a dashboard that helps a general audience explore historical market-index trends and compare the percentage change of major indices during a selected year.

- Dataset: **Global Stock Market Indices 2000–2026**
- Source: https://www.kaggle.com/datasets/ibrahimqasimi/global-stock-market-indices-2000-2026
- Local CSV: `src/data/Global_Stock_Market_Indices_2000_2026.csv`
- Original columns: `Date`, `Open`, `High`, `Low`, `Close`, `Volume`, `Ticker`, and `Index_Name`
- Verified records: 91,648 valid daily records
- Verified indices: 14
- Verified date range: January 3, 2000 to March 25, 2026

The dataset contains historical daily market-index observations. It is not a source of live market data, and index levels are points rather than currency amounts.

I preserved the original CSV and used a preprocessing script to validate its required columns, ISO-format dates, and numeric market fields. The script safely checks for invalid rows before grouping valid daily records by index and calendar month. For each month, the open comes from the first trading record, the high is the maximum daily high, the low is the minimum daily low, the close comes from the final trading record, and volume is summed. All 91,648 source rows were valid, so zero rows were discarded.

The dashboard calculates yearly percentage change from the first and final monthly close in the selected year. Because the source ends on March 25, 2026, 2026 is identified as a partial year. The preprocessing step creates `src/data/generated/globalMarketMonthly.json`, a compact file of 4,410 monthly records, so the browser does not need to load and plot more than 91,000 daily observations.

- Inspiration dashboard: `<INSPIRATION_DASHBOARD_URL_OR_NONE>`

## 3. Reflection and Design

### A. Charts

The line chart answers: “How did the selected index’s closing level change over the selected period?” A line is appropriate because time is ordered and continuity between monthly observations is meaningful. Monthly values keep the longer trends legible and make the interface faster than a chart containing thousands of daily points. Users can change both the index and the period (1, 5, or 10 years, or all available data).

The horizontal bar chart answers: “Which indices increased or decreased the most during the selected year?” Bars support direct comparison across categories. I compare percentage change instead of raw index points because different indices use different point scales. The horizontal orientation gives the long index and country labels enough room. A year menu changes the comparison, including partial 2026 data. Together, the dashboard uses two different interactive chart types: a line chart and a bar chart.

### B. The 3Cs

#### Context

The page title and introduction explain the dashboard’s purpose. Each chart has a descriptive title, a short explanation, and a visible context label showing the active index, period, or year. The line chart identifies its values as index points, while the bar chart identifies its values as percentage change. Historical-data and educational notices appear in the header, and both the selector and chart area identify partial-year data.

#### Clutter-Free

The visualization uses the reduced monthly dataset instead of plotting every daily record. Gridlines are light and restrained, the single-series line chart has no redundant legend, and there are no 3D effects or decorative chart elements. Each chart and its controls are grouped in one card, with the controls beside the related title on wide screens. Consistent spacing and negative space separate summaries, charts, and source information.

#### Contrast

A dark navy header creates a clear entry point, while white chart cards sit on a light neutral background. Teal consistently marks the main data series and active context. Accessible green and rose distinguish positive and negative yearly changes, while explicit plus/minus labels and textual summaries ensure that colour is not the only signal. Heading scale, weight, uppercase control labels, and strong value typography establish hierarchy. Gold focus outlines remain visible for keyboard users.

### C. Layout, Title and Interactions

The single-page layout contains a dashboard header, English/French selector, four summary cards, line-chart card, bar-chart card, data-source section, and back-to-portfolio link. The summary cards show the latest close, selected-period change, high, and low for the active line-chart filters.

The index and time-period menus update the line chart, its summaries, and its accessible text. The year menu updates the sorted bar comparison. Current selections remain visible near their charts, and a polite live region announces changes. On smaller screens, controls and summaries stack, chart containers remain within the viewport, and long French copy wraps. Both charts also include expandable data tables so their values are available without relying on pointer-hover tooltips.

### D. Internationalization

The full dashboard is available in English and French. Repeated UI text is stored in one centralized translation object. Page copy, chart titles and descriptions, controls, period labels, tooltips, notices, empty and error states, live announcements, data-table text, and screen-reader summaries are translated. Country names are localized where appropriate, while index brand names such as S&P 500, NASDAQ, DAX, and Nikkei 225 remain unchanged proper names.

Dates use `Intl.DateTimeFormat` with `en-CA` or `fr-CA`. Index points and percentages use `Intl.NumberFormat`, including explicit plus/minus signs for changes. I did not use currency formatting because index points are not money. The flexible grid, wrapped text, responsive controls, and multi-line bar labels accommodate longer French expressions.

- Translation method and review: `<TRANSLATION_METHOD_AND_REVIEW_DETAILS>`

## 4. High-Fidelity Prototype

I used a restrained navy, teal, white, and cool-grey colour theme. A system sans-serif typeface keeps the dense numerical content readable, and changes in type size and weight guide attention from the page title to chart titles, controls, values, and supporting details. Consistent rounded cards use proximity and common styling to create Gestalt grouping without excessive borders or shadows. The desktop layout balances compact controls with full-width charts, while responsive breakpoints stack content and preserve negative space at narrower widths.

The prototype uses semantic headings, labelled native selects, pressed-state language buttons, skip navigation, clear focus states, localized live status messages, and text summaries for both charts. Expandable tables provide keyboard-accessible alternatives to graphical and hover-based information. The finished dashboard was browser-tested at widths of 320, 375, 768, 1024, and 1440 pixels with no horizontal page overflow. Its portfolio image was replaced with a screenshot of the implemented dashboard.

- Portfolio URL: `<PUBLIC_PORTFOLIO_URL>`
- Direct dashboard URL: `<PUBLIC_DASHBOARD_URL>`

## 5. Code

- GitHub repository: `<GITHUB_REPOSITORY_URL>`

The primary implementation files are `GlobalMarketDashboard.jsx`, `MarketCharts.jsx`, `marketData.js`, `translations.js`, and `globalMarketDashboard.css` in `src/components/analytics/`. The deterministic `scripts/build-market-data.mjs` script validates and aggregates the source CSV before development and production builds.

## 6. Generative AI Acknowledgement

ChatGPT was used to help select the global market dataset and prepare the implementation plan based on the professor’s requirements. OpenAI Codex was used to inspect the existing codebase, preprocess the dataset, implement and debug the React dashboard, and draft this report. Generated work was reviewed and tested rather than accepted without checking.

- Other generative AI use: `<OTHER_GENAI_USE_OR_NONE>`
