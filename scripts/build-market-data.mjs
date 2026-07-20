import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(
    projectRoot,
    'src/data/Global_Stock_Market_Indices_2000_2026.csv',
);
const outputPath = resolve(
    projectRoot,
    'src/data/generated/globalMarketMonthly.json',
);
const requiredColumns = [
    'Date',
    'Open',
    'High',
    'Low',
    'Close',
    'Volume',
    'Ticker',
    'Index_Name',
];

function parseCsvLine(line) {
    const fields = [];
    let field = '';
    let inQuotes = false;

    for (let index = 0; index < line.length; index += 1) {
        const character = line[index];

        if (character === '"') {
            if (inQuotes && line[index + 1] === '"') {
                field += '"';
                index += 1;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (character === ',' && !inQuotes) {
            fields.push(field.trim());
            field = '';
        } else {
            field += character;
        }
    }

    fields.push(field.trim());
    return inQuotes ? null : fields;
}

function isValidIsoDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const parsedDate = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsedDate.getTime())
        && parsedDate.toISOString().slice(0, 10) === value;
}

function toFiniteNumber(value) {
    if (value === '') {
        return null;
    }

    const parsedValue = Number(value);
    return Number.isFinite(parsedValue) ? parsedValue : null;
}

function aggregateMonth(rows) {
    const sortedRows = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    const firstRow = sortedRows[0];
    const finalRow = sortedRows.at(-1);

    return {
        yearMonth: finalRow.date.slice(0, 7),
        date: finalRow.date,
        open: firstRow.open,
        high: Math.max(...sortedRows.map((row) => row.high)),
        low: Math.min(...sortedRows.map((row) => row.low)),
        close: finalRow.close,
        volume: sortedRows.reduce((sum, row) => sum + row.volume, 0),
        ticker: finalRow.ticker,
        indexName: finalRow.indexName,
    };
}

async function buildMarketData() {
    const source = await readFile(sourcePath, 'utf8');
    const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
    const header = parseCsvLine(lines[0] ?? '');

    if (!header) {
        throw new Error('The market CSV header is malformed.');
    }

    const missingColumns = requiredColumns.filter((column) => !header.includes(column));
    if (missingColumns.length > 0) {
        throw new Error(`The market CSV is missing: ${missingColumns.join(', ')}`);
    }

    const columnIndex = Object.fromEntries(
        requiredColumns.map((column) => [column, header.indexOf(column)]),
    );
    const groupedRows = new Map();
    const indexMetadata = new Map();
    let validSourceRows = 0;
    let ignoredSourceRows = 0;
    let minDate = null;
    let maxDate = null;

    for (const line of lines.slice(1)) {
        if (!line.trim()) {
            continue;
        }

        const fields = parseCsvLine(line);
        if (!fields || fields.length !== header.length) {
            ignoredSourceRows += 1;
            continue;
        }

        const date = fields[columnIndex.Date];
        const ticker = fields[columnIndex.Ticker];
        const indexName = fields[columnIndex.Index_Name];
        const open = toFiniteNumber(fields[columnIndex.Open]);
        const high = toFiniteNumber(fields[columnIndex.High]);
        const low = toFiniteNumber(fields[columnIndex.Low]);
        const close = toFiniteNumber(fields[columnIndex.Close]);
        const volume = toFiniteNumber(fields[columnIndex.Volume]);

        if (
            !isValidIsoDate(date)
            || !ticker
            || !indexName
            || [open, high, low, close, volume].some((value) => value === null)
        ) {
            ignoredSourceRows += 1;
            continue;
        }

        const groupKey = `${ticker}\u0000${date.slice(0, 7)}`;
        const row = { date, open, high, low, close, volume, ticker, indexName };
        const group = groupedRows.get(groupKey) ?? [];
        group.push(row);
        groupedRows.set(groupKey, group);
        indexMetadata.set(ticker, indexName);
        validSourceRows += 1;
        minDate = minDate === null || date < minDate ? date : minDate;
        maxDate = maxDate === null || date > maxDate ? date : maxDate;
    }

    if (validSourceRows === 0) {
        throw new Error('The market CSV does not contain any valid data rows.');
    }

    const monthlyData = [...groupedRows.values()]
        .map(aggregateMonth)
        .sort((a, b) => (
            a.ticker.localeCompare(b.ticker)
            || a.date.localeCompare(b.date)
        ));
    const indices = [...indexMetadata.entries()]
        .map(([ticker, indexName]) => ({ ticker, indexName }))
        .sort((a, b) => a.indexName.localeCompare(b.indexName));
    const payload = {
        metadata: {
            sourceFilename: basename(sourcePath),
            minDate,
            maxDate,
            validSourceRows,
            ignoredSourceRows,
            numberOfIndices: indices.length,
            indices,
        },
        monthlyData,
    };

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(payload)}\n`, 'utf8');

    console.log(
        `Built ${monthlyData.length.toLocaleString('en-CA')} monthly records from `
        + `${validSourceRows.toLocaleString('en-CA')} valid daily rows `
        + `(${ignoredSourceRows.toLocaleString('en-CA')} ignored).`,
    );
    console.log(`Coverage: ${minDate} to ${maxDate}; indices: ${indices.length}.`);
    console.log(`Output: ${outputPath}`);
}

buildMarketData().catch((error) => {
    console.error(`Market data build failed: ${error.message}`);
    process.exitCode = 1;
});
