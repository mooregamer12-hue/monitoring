const fs = require('node:fs');

const rows = fs.readFileSync(
    'results/baseline-results.csv', 'utf8'
).trim().split(/\r?\n/).slice(1);

const groups = {};

for (const row of rows) {
    const [mode, patients, run, accepted,
        processing, rendering, total,
        throughput, heap, errors] = row.split(',');

    const key = mode + ',' + patients;

    (groups[key] ??= []).push({
        accepted: Number(accepted),
        total: Number(total),
        heap: Number(heap),
        errors: Number(errors)
    });
}

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

const sd = a => Math.sqrt(
    a.reduce((s, x) => s + (x - mean(a)) ** 2, 0)
    / (a.length - 1)
);

const p95 = a => [...a].sort((x, y) => x - y)[
    Math.ceil(a.length * 0.95) - 1
];

const output = [
    'mode,patients,runs,mean_ms,sd_ms,p95_ms,throughput_rps,mean_heap_mb,errors'
];

for (const [key, group] of Object.entries(groups)) {
    const latency = group.map(x => x.total);
    const heap = group.map(x => x.heap);

    const accepted = group.reduce(
        (s, x) => s + x.accepted, 0
    );

    const errors = group.reduce(
        (s, x) => s + x.errors, 0
    );

    const throughput = accepted * 1000 /
        latency.reduce((s, x) => s + x, 0);

    output.push([
        key,
        group.length,
        mean(latency).toFixed(3),
        sd(latency).toFixed(3),
        p95(latency).toFixed(3),
        throughput.toFixed(2),
        mean(heap).toFixed(3),
        errors
    ].join(','));
}

fs.writeFileSync(
    'results/baseline-summary.csv',
    output.join('\n') + '\n'
);

console.log(output.join('\n'));
