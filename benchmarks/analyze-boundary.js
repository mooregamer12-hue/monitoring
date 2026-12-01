const fs = require('node:fs');
const path = require('node:path');

const input = path.resolve(
    __dirname, '../results/stress-boundary-results.csv'
);

const output = path.resolve(
    __dirname, '../results/stress-boundary-summary.csv'
);

const lines = fs.readFileSync(input, 'utf8')
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/);

const headers = lines.shift().split(',');

const rows = lines.map(line => {
    const values = line.split(',');
    return Object.fromEntries(
        headers.map((h, i) => [
            h,
            values[i] === '' ? null : Number(values[i])
        ])
    );
});

const mean = a =>
    a.reduce((s, x) => s + x, 0) / a.length;

const sd = a => {
    const m = mean(a);
    return a.length > 1
        ? Math.sqrt(
            a.reduce((s, x) => s + (x - m) ** 2, 0)
            / (a.length - 1)
        )
        : 0;
};

const median = a => {
    const s = [...a].sort((x, y) => x - y);
    const i = Math.floor(s.length / 2);
    return s.length % 2
        ? s[i]
        : (s[i - 1] + s[i]) / 2;
};

const p95 = a => {
    const s = [...a].sort((x, y) => x - y);
    return s[Math.ceil(s.length * 0.95) - 1];
};

const levels = [...new Set(
    rows.map(r => r.patients)
)].sort((a, b) => a - b);

const summary = levels.map(n => {
    const group = rows.filter(r => r.patients === n);
    const times = group.map(r => r.total_ms);
    const accepted = group.reduce(
        (s, r) => s + r.accepted, 0
    );
    const errors = group.reduce(
        (s, r) => s + r.errors, 0
    );
    const attempted = n * group.length;
    const totalTime = times.reduce((s, x) => s + x, 0);

    const heaps = group
        .map(r => r.heap_mb)
        .filter(x => x !== null && Number.isFinite(x));

    return {
        patients: n,
        runs: group.length,
        attempted,
        accepted,
        errors,
        mean_ms: mean(times).toFixed(3),
        median_ms: median(times).toFixed(3),
        sd_ms: sd(times).toFixed(3),
        p95_ms: p95(times).toFixed(3),
        min_ms: Math.min(...times).toFixed(3),
        max_ms: Math.max(...times).toFixed(3),
        throughput_rps: totalTime > 0
            ? (accepted * 1000 / totalTime).toFixed(2)
            : '',
        mean_heap_mb: heaps.length
            ? mean(heaps).toFixed(2)
            : '',
        delivery_pct: (
            accepted / attempted * 100
        ).toFixed(2),
        error_pct: (
            errors / attempted * 100
        ).toFixed(2),
        p95_target: p95(times) <= 100
            ? 'PASS' : 'FAIL'
    };
});

console.table(summary);

const keys = Object.keys(summary[0]);

fs.writeFileSync(output,
    keys.join(',') + '\n' +
    summary.map(row =>
        keys.map(k => row[k]).join(',')
    ).join('\n') + '\n'
);

console.log('\nTotal runs:', rows.length);

console.log('Total attempted readings:',
    summary.reduce((s, r) => s + r.attempted, 0)
);

console.log('Total accepted readings:',
    summary.reduce((s, r) => s + r.accepted, 0)
);

console.log('Total errors:',
    summary.reduce((s, r) => s + r.errors, 0)
);

console.log('Summary saved to:', output);

