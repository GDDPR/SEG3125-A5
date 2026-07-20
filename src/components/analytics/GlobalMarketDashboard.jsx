import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { MarketLineChart, MarketYearBarChart } from './MarketCharts';
import {
    calculatePeriodSummary,
    calculateYearChanges,
    formatDate,
    formatPoints,
    formatSignedPercent,
    getAvailableYears,
    getDefaultTicker,
    getLatestCompleteYear,
    getPeriodRecords,
    isPartialYear,
    marketDataset,
} from './marketData';
import { localizeIndexName, translations } from './translations';
import './globalMarketDashboard.css';

const KAGGLE_URL = 'https://www.kaggle.com/datasets/ibrahimqasimi/global-stock-market-indices-2000-2026';
const PERIOD_OPTIONS = ['1y', '5y', '10y', 'all'];

function SummaryCard({ label, value, unit, help, meta, tone, accessibleValue }) {
    return (
        <article className={`gm-summary-card${tone ? ` gm-summary-card--${tone}` : ''}`}>
            <p className="gm-summary-label">{label}</p>
            <p className="gm-summary-value" aria-label={accessibleValue || undefined}>
                {value}
                {unit && <span>{unit}</span>}
            </p>
            <p className="gm-summary-meta">{meta || help}</p>
            {meta && <p className="gm-summary-help">{help}</p>}
        </article>
    );
}

function LanguageSelector({ language, onLanguageChange, t }) {
    return (
        <div className="gm-language" role="group" aria-label={t.languageSelector}>
            {Object.entries(t.languageNames).map(([languageCode, languageName]) => (
                <button
                    key={languageCode}
                    type="button"
                    className={language === languageCode ? 'is-active' : ''}
                    aria-pressed={language === languageCode}
                    onClick={() => onLanguageChange(languageCode)}
                >
                    {languageName}
                </button>
            ))}
        </div>
    );
}

function GlobalMarketDashboard() {
    const [language, setLanguage] = useState('en');
    const [selectedTicker, setSelectedTicker] = useState(() => getDefaultTicker(marketDataset.indices));
    const [selectedPeriod, setSelectedPeriod] = useState('5y');
    const availableYears = useMemo(
        () => getAvailableYears(marketDataset.monthlyData),
        [],
    );
    const defaultYear = getLatestCompleteYear(availableYears, marketDataset.metadata?.maxDate);
    const [selectedYear, setSelectedYear] = useState(defaultYear);
    const t = translations[language] ?? translations.en;
    const locale = t.locale;

    useEffect(() => {
        const previousLanguage = document.documentElement.lang;
        document.documentElement.lang = t.htmlLanguage;
        document.title = `${t.title} | SEG 3125`;

        return () => {
            document.documentElement.lang = previousLanguage;
            document.title = 'Kevin | SEG 3125 Portfolio';
        };
    }, [t]);

    useEffect(() => {
        if (!marketDataset.indices.some((index) => index.ticker === selectedTicker)) {
            setSelectedTicker(getDefaultTicker(marketDataset.indices));
        }
    }, [selectedTicker]);

    useEffect(() => {
        if (!availableYears.includes(Number(selectedYear))) {
            setSelectedYear(defaultYear);
        }
    }, [availableYears, defaultYear, selectedYear]);

    const selectedIndex = marketDataset.indices.find(
        (index) => index.ticker === selectedTicker,
    );
    const selectedIndexName = localizeIndexName(selectedIndex?.indexName, language);
    const trendData = useMemo(
        () => getPeriodRecords(marketDataset.monthlyData, selectedTicker, selectedPeriod),
        [selectedPeriod, selectedTicker],
    );
    const trendSummary = useMemo(() => calculatePeriodSummary(trendData), [trendData]);
    const yearChanges = useMemo(
        () => calculateYearChanges(marketDataset.monthlyData, selectedYear).map((record) => ({
            ...record,
            displayName: localizeIndexName(record.indexName, language),
        })),
        [language, selectedYear],
    );
    const metadata = marketDataset.metadata;
    const partialSelection = isPartialYear(selectedYear, metadata?.maxDate);
    const selectedYearLabel = partialSelection
        ? `${selectedYear} — ${t.partialYear}`
        : `${selectedYear}`;
    const coverage = metadata
        ? `${formatDate(metadata.minDate, locale)} – ${formatDate(metadata.maxDate, locale)}`
        : t.notAvailable;
    const changeTone = trendSummary?.change > 0
        ? 'positive'
        : trendSummary?.change < 0
            ? 'negative'
            : 'neutral';
    const changeMeaning = changeTone === 'positive'
        ? t.positiveChange
        : changeTone === 'negative'
            ? t.negativeChange
            : t.noChange;
    const formattedChange = trendSummary?.change === null || !trendSummary
        ? t.notAvailable
        : formatSignedPercent(trendSummary.change, locale);
    const lineContext = t.lineContext(selectedIndexName, t.periods[selectedPeriod]);
    const barContext = t.barContext(selectedYearLabel);
    const liveUpdate = t.filtersUpdated({
        indexName: selectedIndexName,
        period: t.periods[selectedPeriod],
        year: selectedYearLabel,
    });

    if (!marketDataset.isValid) {
        return (
            <div className="gm-dashboard" lang={t.htmlLanguage}>
                <a className="gm-skip-link" href="#dashboard-content">{t.skipToContent}</a>
                <header className="gm-hero gm-hero--compact">
                    <div className="gm-container">
                        <div className="gm-topbar">
                            <Link to="/" state={{ scrollTo: 'projects' }} className="gm-back-link">← {t.backToPortfolio}</Link>
                            <LanguageSelector language={language} onLanguageChange={setLanguage} t={t} />
                        </div>
                    </div>
                </header>
                <main id="dashboard-content" className="gm-container gm-error" tabIndex={-1}>
                    <h1>{t.dataErrorTitle}</h1>
                    <p>{t.dataError}</p>
                </main>
            </div>
        );
    }

    return (
        <div className="gm-dashboard" lang={t.htmlLanguage}>
            <a className="gm-skip-link" href="#dashboard-content">{t.skipToContent}</a>

            <header className="gm-hero">
                <div className="gm-container">
                    <div className="gm-topbar">
                        <Link to="/" state={{ scrollTo: 'projects' }} className="gm-back-link">
                            <span aria-hidden="true">←</span> {t.backToPortfolio}
                        </Link>
                        <LanguageSelector language={language} onLanguageChange={setLanguage} t={t} />
                    </div>

                    <div className="gm-hero-grid">
                        <div className="gm-hero-copy">
                            <p className="gm-eyebrow">{t.eyebrow}</p>
                            <h1>{t.title}</h1>
                            <p className="gm-intro">{t.description}</p>
                        </div>

                        <dl className="gm-dataset-meta">
                            <div>
                                <dt>{t.coverageLabel}</dt>
                                <dd>{coverage}</dd>
                            </div>
                            <div>
                                <dt>{t.sourceLabel}</dt>
                                <dd>
                                    <a href={KAGGLE_URL} target="_blank" rel="noreferrer">
                                        {t.sourceName}
                                    </a>
                                </dd>
                            </div>
                        </dl>
                    </div>

                    <div className="gm-notices">
                        <p className="gm-historical-pill"><span aria-hidden="true">●</span> {t.historicalNotice}</p>
                        <p>{t.educationalNotice}</p>
                    </div>
                </div>
            </header>

            <main id="dashboard-content" className="gm-main gm-container" tabIndex={-1}>
                <p className="gm-sr-only" aria-live="polite" aria-atomic="true">{liveUpdate}</p>

                <section aria-labelledby="summary-heading" className="gm-summary-section">
                    <div className="gm-section-heading">
                        <div>
                            <p className="gm-section-kicker">{selectedIndexName}</p>
                            <h2 id="summary-heading">{t.summaryHeading}</h2>
                        </div>
                        <span className="gm-context-chip">{t.periods[selectedPeriod]}</span>
                    </div>

                    <div className="gm-summary-grid">
                        <SummaryCard
                            label={t.latestClose}
                            value={trendSummary ? formatPoints(trendSummary.latestClose, locale) : t.notAvailable}
                            unit={trendSummary ? t.pointsShort : ''}
                            help={t.latestCloseHelp}
                            meta={trendSummary ? t.asOf(formatDate(trendSummary.latestDate, locale)) : ''}
                        />
                        <SummaryCard
                            label={t.periodChange}
                            value={formattedChange}
                            help={t.periodChangeHelp}
                            meta={trendSummary?.change === null || !trendSummary ? '' : changeMeaning}
                            tone={changeTone}
                            accessibleValue={trendSummary?.change === null || !trendSummary ? t.notAvailable : `${formattedChange}, ${changeMeaning}`}
                        />
                        <SummaryCard
                            label={t.periodHigh}
                            value={trendSummary ? formatPoints(trendSummary.high, locale) : t.notAvailable}
                            unit={trendSummary ? t.pointsShort : ''}
                            help={t.periodHighHelp}
                        />
                        <SummaryCard
                            label={t.periodLow}
                            value={trendSummary ? formatPoints(trendSummary.low, locale) : t.notAvailable}
                            unit={trendSummary ? t.pointsShort : ''}
                            help={t.periodLowHelp}
                        />
                    </div>
                </section>

                <section className="gm-chart-card" aria-labelledby="line-chart-title">
                    <div className="gm-chart-header">
                        <div className="gm-chart-heading">
                            <p className="gm-chart-number" aria-hidden="true">01</p>
                            <div>
                                <h2 id="line-chart-title">{t.lineTitle}</h2>
                                <p>{t.linePurpose}</p>
                            </div>
                        </div>

                        <div className="gm-controls gm-controls--line">
                            <div className="gm-field">
                                <label htmlFor="market-index">{t.indexSelector}</label>
                                <select
                                    id="market-index"
                                    value={selectedTicker}
                                    onChange={(event) => setSelectedTicker(event.target.value)}
                                >
                                    {marketDataset.indices.map((index) => (
                                        <option key={index.ticker} value={index.ticker}>
                                            {localizeIndexName(index.indexName, language)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="gm-field">
                                <label htmlFor="trend-period">{t.periodSelector}</label>
                                <select
                                    id="trend-period"
                                    value={selectedPeriod}
                                    onChange={(event) => setSelectedPeriod(event.target.value)}
                                >
                                    {PERIOD_OPTIONS.map((period) => (
                                        <option key={period} value={period}>{t.periods[period]}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    <p className="gm-chart-context">{lineContext}</p>
                    <MarketLineChart data={trendData} t={t} locale={locale} />
                </section>

                <section className="gm-chart-card" aria-labelledby="bar-chart-title">
                    <div className="gm-chart-header">
                        <div className="gm-chart-heading">
                            <p className="gm-chart-number" aria-hidden="true">02</p>
                            <div>
                                <h2 id="bar-chart-title">{t.barTitle}</h2>
                                <p>{t.barPurpose}</p>
                            </div>
                        </div>

                        <div className="gm-controls">
                            <div className="gm-field">
                                <label htmlFor="comparison-year">{t.yearSelector}</label>
                                <select
                                    id="comparison-year"
                                    value={selectedYear}
                                    onChange={(event) => setSelectedYear(Number(event.target.value))}
                                >
                                    {availableYears.map((year) => {
                                        const optionLabel = isPartialYear(year, metadata.maxDate)
                                            ? `${year} — ${t.partialYear}`
                                            : `${year}`;
                                        return <option key={year} value={year}>{optionLabel}</option>;
                                    })}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="gm-bar-context-row">
                        <p className="gm-chart-context">{barContext}</p>
                        {partialSelection && (
                            <p className="gm-partial-notice">
                                {t.partialYearNotice(formatDate(metadata.maxDate, locale))}
                            </p>
                        )}
                    </div>
                    <MarketYearBarChart data={yearChanges} t={t} locale={locale} year={selectedYear} />
                    <p className="gm-metric-note">{t.annualMetricNote}</p>
                </section>

                <section className="gm-source-card" aria-labelledby="data-source-title">
                    <div>
                        <p className="gm-section-kicker">{t.sourceLabel}</p>
                        <h2 id="data-source-title">{t.dataSourceTitle}</h2>
                    </div>
                    <div className="gm-source-content">
                        <dl>
                            <div>
                                <dt>{t.datasetTitleLabel}</dt>
                                <dd>Global Stock Market Indices 2000–2026</dd>
                            </div>
                            <div>
                                <dt>{t.sourceCoverage}</dt>
                                <dd>{coverage}</dd>
                            </div>
                        </dl>
                        <div className="gm-source-notes">
                            <p>{t.sourceAggregation}</p>
                            <p>{t.sourcePartial(formatDate(metadata.maxDate, locale))}</p>
                            <p>{t.sourceHistorical}</p>
                            <a href={KAGGLE_URL} target="_blank" rel="noreferrer">
                                {t.sourceLinkLabel} <span className="gm-sr-only">{t.sourceNewWindow}</span>
                                <span aria-hidden="true"> ↗</span>
                            </a>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default GlobalMarketDashboard;
