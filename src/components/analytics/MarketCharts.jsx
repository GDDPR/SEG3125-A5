import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import {
    calculatePeriodSummary,
    formatDate,
    formatMonthYear,
    formatPoints,
    formatSignedPercent,
} from './marketData';

const POSITIVE_COLOUR = '#087f6b';
const NEGATIVE_COLOUR = '#c2415b';

function LineTooltip({ active, payload, t, locale }) {
    if (!active || !payload?.[0]?.payload) {
        return null;
    }

    const record = payload[0].payload;

    return (
        <div className="gm-tooltip" role="status">
            <p className="gm-tooltip-date">{formatDate(record.date, locale)}</p>
            <p><span>{t.close}</span><strong>{formatPoints(record.close, locale)} {t.pointsShort}</strong></p>
        </div>
    );
}

function BarTooltip({ active, payload, t, locale }) {
    if (!active || !payload?.[0]?.payload) {
        return null;
    }

    const record = payload[0].payload;

    return (
        <div className="gm-tooltip" role="status">
            <p className="gm-tooltip-date">{record.displayName}</p>
            <p><span>{t.annualChange}</span><strong>{formatSignedPercent(record.change, locale)}</strong></p>
        </div>
    );
}

function IndexAxisTick({ x, y, payload }) {
    const label = String(payload?.value ?? '');
    const match = label.match(/^(.*) \((.*)\)$/);
    const primary = match?.[1] ?? label;
    const secondary = match?.[2] ?? '';

    return (
        <g transform={`translate(${x},${y})`}>
            <text x={-8} y={secondary ? -4 : 3} textAnchor="end" fill="#26364d" fontSize="11.5" fontWeight="650">
                <tspan x={-8}>{primary}</tspan>
                {secondary && <tspan x={-8} dy="14" fill="#66758b" fontWeight="500">{secondary}</tspan>}
            </text>
        </g>
    );
}

function BarValueLabel({ x, y, width, height, value, locale }) {
    if (![x, y, width, height, value].every(Number.isFinite)) {
        return null;
    }

    const isPositive = value >= 0;
    const labelX = isPositive ? x + width + 6 : x - 6;

    return (
        <text
            x={labelX}
            y={y + height / 2}
            dy="0.35em"
            textAnchor={isPositive ? 'start' : 'end'}
            fill="#26364d"
            fontSize="11"
            fontWeight="700"
        >
            {formatSignedPercent(value, locale)}
        </text>
    );
}

export function MarketLineChart({ data, t, locale }) {
    const summary = calculatePeriodSummary(data);

    if (!summary) {
        return <p className="gm-empty-state" role="status">{t.lineEmpty}</p>;
    }

    const change = formatSignedPercent(summary.change, locale) || t.notAvailable;
    const screenReaderSummary = t.lineSummary({
        startDate: formatDate(summary.firstDate, locale),
        endDate: formatDate(summary.finalDate, locale),
        startValue: formatPoints(summary.firstClose, locale),
        endValue: formatPoints(summary.finalClose, locale),
        change,
    });

    return (
        <>
            <p className="gm-sr-only">{screenReaderSummary}</p>
            <div className="gm-line-chart" role="img" aria-label={screenReaderSummary}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 14, right: 18, bottom: 6, left: 5 }} accessibilityLayer>
                        <CartesianGrid stroke="#dce3ec" strokeDasharray="3 5" vertical={false} />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(value) => formatMonthYear(value, locale, true)}
                            interval="preserveStartEnd"
                            minTickGap={50}
                            tick={{ fill: '#617086', fontSize: 12 }}
                            tickLine={false}
                            axisLine={{ stroke: '#b9c5d3' }}
                        />
                        <YAxis
                            width={68}
                            tickFormatter={(value) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value)}
                            tick={{ fill: '#617086', fontSize: 12 }}
                            tickLine={false}
                            axisLine={false}
                            domain={['auto', 'auto']}
                            label={{
                                value: t.closingPointsAxis,
                                angle: -90,
                                position: 'insideLeft',
                                fill: '#506077',
                                fontSize: 11,
                            }}
                        />
                        <Tooltip
                            content={<LineTooltip t={t} locale={locale} />}
                            cursor={{ stroke: '#8a9aac', strokeDasharray: '4 4' }}
                            isAnimationActive={false}
                        />
                        <Line
                            type="monotone"
                            dataKey="close"
                            name={t.close}
                            stroke="#087f8c"
                            strokeWidth={3}
                            dot={false}
                            activeDot={{ r: 5, fill: '#ffffff', stroke: '#087f8c', strokeWidth: 3 }}
                            isAnimationActive={false}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            <details className="gm-data-details">
                <summary>{t.showLineData}</summary>
                <div className="gm-table-scroll" tabIndex="0">
                    <table>
                        <caption>{t.dataTableCaptionLine}</caption>
                        <thead>
                            <tr><th scope="col">{t.month}</th><th scope="col">{t.close} ({t.pointsShort})</th></tr>
                        </thead>
                        <tbody>
                            {data.map((record) => (
                                <tr key={`${record.ticker}-${record.yearMonth}`}>
                                    <td>{formatMonthYear(record.date, locale)}</td>
                                    <td>{formatPoints(record.close, locale)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </>
    );
}

export function MarketYearBarChart({ data, t, locale, year }) {
    if (!Array.isArray(data) || data.length === 0) {
        return <p className="gm-empty-state" role="status">{t.barEmpty}</p>;
    }

    const highest = data[0];
    const lowest = data.at(-1);
    const screenReaderSummary = t.barSummary({
        year,
        highestName: highest.displayName,
        highestChange: formatSignedPercent(highest.change, locale),
        lowestName: lowest.displayName,
        lowestChange: formatSignedPercent(lowest.change, locale),
    });
    const values = data.map((record) => record.change);
    const chartMin = Math.min(0, ...values);
    const chartMax = Math.max(0, ...values);
    const padding = Math.max((chartMax - chartMin) * 0.16, 3);
    const domain = [chartMin - padding, chartMax + padding];
    const chartHeight = Math.max(430, data.length * 48 + 74);

    return (
        <>
            <p className="gm-sr-only">{screenReaderSummary}</p>
            <div
                className="gm-bar-chart"
                style={{ height: `${chartHeight}px` }}
                role="img"
                aria-label={screenReaderSummary}
            >
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={data}
                        layout="vertical"
                        margin={{ top: 10, right: 74, bottom: 26, left: 4 }}
                        accessibilityLayer
                    >
                        <CartesianGrid stroke="#dce3ec" strokeDasharray="3 5" horizontal={false} />
                        <XAxis
                            type="number"
                            domain={domain}
                            tickFormatter={(value) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)}%`}
                            tick={{ fill: '#617086', fontSize: 12 }}
                            tickLine={false}
                            axisLine={{ stroke: '#b9c5d3' }}
                            label={{
                                value: t.annualChangeAxis,
                                position: 'insideBottom',
                                offset: -18,
                                fill: '#506077',
                                fontSize: 11,
                            }}
                        />
                        <YAxis
                            type="category"
                            dataKey="displayName"
                            width={145}
                            interval={0}
                            tick={<IndexAxisTick />}
                            tickLine={false}
                            axisLine={false}
                        />
                        <ReferenceLine x={0} stroke="#56667b" strokeWidth={1.5} />
                        <Tooltip
                            content={<BarTooltip t={t} locale={locale} />}
                            cursor={{ fill: 'rgba(74, 93, 118, 0.07)' }}
                            isAnimationActive={false}
                        />
                        <Bar dataKey="change" radius={[0, 5, 5, 0]} maxBarSize={25} isAnimationActive={false}>
                            {data.map((record) => (
                                <Cell
                                    key={record.ticker}
                                    fill={record.change >= 0 ? POSITIVE_COLOUR : NEGATIVE_COLOUR}
                                />
                            ))}
                            <LabelList dataKey="change" content={<BarValueLabel locale={locale} />} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <details className="gm-data-details">
                <summary>{t.showBarData}</summary>
                <div className="gm-table-scroll" tabIndex="0">
                    <table>
                        <caption>{t.dataTableCaptionBar}</caption>
                        <thead>
                            <tr><th scope="col">{t.index}</th><th scope="col">{t.annualChange}</th></tr>
                        </thead>
                        <tbody>
                            {data.map((record) => (
                                <tr key={record.ticker}>
                                    <td>{record.displayName}</td>
                                    <td>{formatSignedPercent(record.change, locale)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </>
    );
}
