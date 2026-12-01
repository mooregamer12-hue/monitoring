const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

const levels = [500, 600, 700, 800, 900, 1000];
const repetitions = 30;

async function main() {
    const browser = await chromium.launch({ headless: true });

    const url = pathToFileURL(
        path.resolve(__dirname, '../index.html')
    ).href;

    const output = path.resolve(
        __dirname, '../results/stress-boundary-results.csv'
    );

    fs.mkdirSync(path.dirname(output), { recursive: true });

    fs.writeFileSync(output,
        'patients,run,accepted,processing_ms,render_ms,total_ms,throughput_rps,heap_mb,errors\n'
    );

    try {
        for (const count of levels) {
            console.log(`\nTesting ${count} patients...`);

            const page = await browser.newPage({
                viewport: { width: 1280, height: 900 }
            });

            await page.goto(url);

            await page.evaluate((count) => {
                S = {};

                for (let i = 0; i < count; i++) {
                    const p = mk(
                        'TEST-' + (i + 1),
                        'Post-op',
                        'Ward-1'
                    );

                    p.id = 'benchmark-' + i;
                    S[p.id] = p;

                    reading(p, {
                        hr: 72,
                        sp: 98,
                        tp: 36.7
                    }, 'auto');
                }

                sel = Object.keys(S)[0];
                form();
                render();
            }, count);

            const samples = [];

            for (let run = 1; run <= repetitions; run++) {
                const result = await page.evaluate((run) => {
                    const patients = Object.values(S);
                    let accepted = 0;
                    let errors = 0;

                    const start = performance.now();

                    for (const p of patients) {
                        try {
                            const ok = reading(p, {
                                hr: 70 + (run % 10),
                                sp: 98,
                                tp: 36.7
                            }, 'auto');

                            if (ok) accepted++;
                            else errors++;
                        } catch (e) {
                            errors++;
                        }
                    }

                    const processed = performance.now();

                    render();

                    // Force browser layout calculation.
                    document.body.getBoundingClientRect();

                    const end = performance.now();

                    const total = end - start;

                    return {
                        accepted,
                        errors,
                        processing: processed - start,
                        rendering: end - processed,
                        total,
                        throughput: total > 0
                            ? accepted * 1000 / total
                            : null,
                        heap: performance.memory
                            ? performance.memory.usedJSHeapSize / 1048576
                            : null
                    };
                }, run);

                samples.push(result.total);

                fs.appendFileSync(output, [
                    count,
                    run,
                    result.accepted,
                    result.processing.toFixed(4),
                    result.rendering.toFixed(4),
                    result.total.toFixed(4),
                    result.throughput === null
                        ? '' : result.throughput.toFixed(2),
                    result.heap === null
                        ? '' : result.heap.toFixed(2),
                    result.errors
                ].join(',') + '\n');

                console.log(
                    `Run ${run}/${repetitions}: ` +
                    `${result.total.toFixed(2)} ms, ` +
                    `accepted=${result.accepted}, ` +
                    `errors=${result.errors}`
                );
            }

            const mean = samples.reduce(
                (a, b) => a + b, 0
            ) / samples.length;

            console.log(
                `Patients: ${count} | ` +
                `Mean latency: ${mean.toFixed(2)} ms`
            );

            await page.close();
        }
    } finally {
        await browser.close();
    }

    console.log('\nBenchmark completed.');
    console.log('Results saved to:', output);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});

