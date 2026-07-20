import generatedMarketData from '../../data/generated/globalMarketMonthly.json';

const PERIOD_LENGTHS = {
    '1y': 12,
    '5y': 60,
    '10y': 120,
};

function isIsoDate(value) {
    return typeof value === 'string'
        && /^\d{4}-\d{2}-\d{2}$/.test(value)
        && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
}

function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

function normalizeMonthlyRecord(record) {
    if (
        !record
        || !isIsoDate(record.date)
        || typeof record.ticker !== 'string'
        || record.ticker.length === 0
        || typeof record.indexName !== 'string'
        || record.indexName.length === 0
        || ![record.open, record.high, record.low, record.close, record.volume]
            .every(isFiniteNumber)
    ) {
        return null;
    }

    return {
        yearMonth: record.date.slice(0, 7),
        date: record.date,
        open: record.open,
        high: record.high,
        low: record.low,
        close: record.close,
        volume: record.volume,
        ticker: record.ticker,
        indexName: record.indexName,
    };
}

function buildDataset(payload) {
    const monthlyData = Array.isArray(payload?.monthlyData)
        ? payload.monthlyData
            .map(normalizeMonthlyRecord)
            .filter(Boolean)
            .sort((a, b) => a.date.localeCompare(b.date))
        : [];

    if (monthlyData.length === 0) {
        return {
            isValid: false,
            metadata: null,
            monthlyData: [],
            indices: [],
        };
    }

    const derivedIndices = [...new Map(
        monthlyData.map((record) => [record.ticker, record.indexName]),
    ).entries()]
        .map(([ticker, indexName]) => ({ ticker, indexName }))
        .sort((a, b) => a.indexName.localeCompare(b.indexName));
    const sourceMetadata = payload?.metadata ?? {};
    const metadata = {
        sourceFilename: typeof sourceMetadata.sourceFilename === 'string'
            ? sourceMetadata.sourceFilename
            : 'Global_Stock_Market_Indices_2000_2026.csv',
        minDate: isIsoDate(sourceMetadata.minDate)
            ? sourceMetadata.minDate
            : monthlyData[0].date,
        maxDate: isIsoDate(sourceMetadata.maxDate)
            ? sourceMetadata.maxDate
            : monthlyData.at(-1).date,
        validSourceRows: isFiniteNumber(sourceMetadata.validSourceRows)
            ? sourceMetadata.validSourceRows
            : null,
        ignoredSourceRows: isFiniteNumber(sourceMetadata.ignoredSourceRows)
            ? sourceMetadata.ignoredSourceRows
            : null,
        numberOfIndices: derivedIndices.length,
        indices: derivedIndices,
    };

    return {
        isValid: true,
        metadata,
        monthlyData,
        indices: derivedIndices,
    };
}

export const marketDataset = buildDataset(generatedMarketData);

export function getDefaultTicker(indices) {
    return indices.find((index) => index.indexName.startsWith('S&P 500'))?.ticker
        ?? indices[0]?.ticker
        ?? '';
}

export function getIndexRecords(monthlyData, ticker) {
    if (!ticker) {
        return [];
    }

    return monthlyData
        .filter((record) => record.ticker === ticker)
        .sort((a, b) => a.date.localeCompare(b.date));
}

export function getPeriodRecords(monthlyData, ticker, period) {
    const indexRecords = getIndexRecords(monthlyData, ticker);
    const periodLength = PERIOD_LENGTHS[period];

    return periodLength ? indexRecords.slice(-periodLength) : indexRecords;
}

export function calculatePeriodSummary(records) {
    if (!Array.isArray(records) || records.length === 0) {
        return null;
    }

    const firstRecord = records[0];
    const finalRecord = records.at(-1);
    const change = firstRecord.close === 0
        ? null
        : ((finalRecord.close - firstRecord.close) / firstRecord.close) * 100;
    const high = Math.max(...records.map((record) => record.high));
    const low = Math.min(...records.map((record) => record.low));

    if (![finalRecord.close, high, low].every(Number.isFinite)) {
        return null;
    }

    return {
        latestClose: finalRecord.close,
        latestDate: finalRecord.date,
        change: Number.isFinite(change) ? change : null,
        high,
        low,
        firstClose: firstRecord.close,
        firstDate: firstRecord.date,
        finalClose: finalRecord.close,
        finalDate: finalRecord.date,
    };
}

export function getAvailableYears(monthlyData) {
    return [...new Set(monthlyData.map((record) => Number(record.date.slice(0, 4))))]
        .filter(Number.isFinite)
        .sort((a, b) => b - a);
}

export function getLatestCompleteYear(years, maxDate) {
    if (!Array.isArray(years) || years.length === 0) {
        return '';
    }

    if (!isIsoDate(maxDate)) {
        return years[0];
    }

    const latestYear = Number(maxDate.slice(0, 4));
    const latestMonth = Number(maxDate.slice(5, 7));
    const completeYear = latestMonth === 12 ? latestYear : latestYear - 1;

    return years.find((year) => year <= completeYear) ?? years[0];
}

export function isPartialYear(year, maxDate) {
    if (!isIsoDate(maxDate) || !Number.isFinite(Number(year))) {
        return false;
    }

    return Number(year) === Number(maxDate.slice(0, 4))
        && Number(maxDate.slice(5, 7)) < 12;
}

export function calculateYearChanges(monthlyData, year) {
    if (!Number.isFinite(Number(year))) {
        return [];
    }

    const yearPrefix = `${year}-`;
    const groupedByTicker = new Map();

    monthlyData.forEach((record) => {
        if (!record.date.startsWith(yearPrefix)) {
            return;
        }

        const group = groupedByTicker.get(record.ticker) ?? [];
        group.push(record);
        groupedByTicker.set(record.ticker, group);
    });

    return [...groupedByTicker.values()]
        .map((records) => {
            const sortedRecords = [...records].sort((a, b) => a.date.localeCompare(b.date));
            const firstRecord = sortedRecords[0];
            const finalRecord = sortedRecords.at(-1);

            if (sortedRecords.length < 2 || firstRecord.close === 0) {
                return null;
            }

            const change = ((finalRecord.close - firstRecord.close) / firstRecord.close) * 100;
            if (!Number.isFinite(change)) {
                return null;
            }

            return {
                ticker: finalRecord.ticker,
                indexName: finalRecord.indexName,
                firstDate: firstRecord.date,
                finalDate: finalRecord.date,
                firstClose: firstRecord.close,
                finalClose: finalRecord.close,
                change,
            };
        })
        .filter(Boolean)
        .sort((a, b) => b.change - a.change);
}

export function toDate(date) {
    return isIsoDate(date) ? new Date(`${date}T12:00:00Z`) : null;
}

export function formatDate(date, locale, options = {}) {
    const parsedDate = toDate(date);
    if (!parsedDate) {
        return '';
    }

    return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
        ...options,
    }).format(parsedDate);
}

export function formatMonthYear(date, locale, short = false) {
    return formatDate(date, locale, {
        month: short ? 'short' : 'long',
        year: short ? '2-digit' : 'numeric',
        day: undefined,
    });
}

export function formatPoints(value, locale) {
    return Number.isFinite(value)
        ? new Intl.NumberFormat(locale, {
            maximumFractionDigits: 2,
            minimumFractionDigits: 0,
        }).format(value)
        : '';
}

export function formatSignedPercent(value, locale) {
    return Number.isFinite(value)
        ? new Intl.NumberFormat(locale, {
            style: 'percent',
            signDisplay: 'always',
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
        }).format(value / 100)
        : '';
}
