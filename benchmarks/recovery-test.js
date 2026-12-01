const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

async function main() {
    const browser = await chromium.launch({ headless: true });

    try {
        const page = await browser.newPage({
            viewport: { width: 1280, height: 900 }
        });

        const url = pathToFileURL(
            path.resolve(__dirname, '../index.html')
        ).href;

        await page.goto(url);

        const stages = [
            { name: 'Before stress', count: 20 },
            { name: 'High load', count: 5000 },
            { name: 'After stress', count: 20 }
        ];

        const rows = [
            'stage,patients,run,accepted,latency_ms,errors'
        ];

        const summary = [];

        for (const stage of stages) {
            await page.evaluate(count => {
                const ids = Object.keys(S);

                for (const id of ids.slice(count)) {
                    delete S[id];
                }

                for (let i = ids.length; i < count; i++) {
                    const p = mk(
                        'RECOVERY-' + (i + 1),
                        'Post-op',
                        'Ward-1'
                    );

                    p.id = 'recovery-' + i;
                    S[p.id] = p;
                }

                sel = Object.keys(S)[0];
                form();
                render();
            }, stage.count);

            const samples = [];
            let totalErrors = 0;
            let totalAccepted = 0;

            for (let run = 1; run <= 30; run++) {
                const result = await page.evaluate(run => {
                    let accepted = 0;
                    let errors = 0;

                    const start = performance.now();

                    for (const p of Object.values(S)) {
                        try {
                            const ok = reading(p, {
                                hr: 70 + run % 10,
                                sp: 98,
                                tp: 36.7
                            }, 'auto');

                            if (ok) accepted++;
                            else errors++;
                        } catch (e) {
                            errors++;
                        }
                    }

                    render();
                    document.body.getBoundingClientRect();

                    return {
                        accepted,
                        errors,
                        latency: performance.now() - start
                    };
                }, run);

                samples.push(result.latency);
                totalErrors += result.errors;
                totalAccepted += result.accepted;

                rows.push([
                    stage.name,
                    stage.count,
                    run,
                    result.accepted,
                    result.latency.toFixed(4),
                    result.errors
                ].join(','));
            }

            const mean = samples.reduce(
                (a, b) => a + b, 0
            ) / samples.length;

            const sorted = [...samples].sort((a, b) => a - b);

            const p95 = sorted[
                Math.ceil(sorted.length * 0.95) - 1
            ];

            const sd = Math.sqrt(samples.reduce(
                (s, x) => s + (x - mean) ** 2, 0
            ) / (samples.length - 1));

            const result = {
                stage: stage.name,
                patients: stage.count,
                runs: samples.length,
                accepted: totalAccepted,
                mean_ms: Number(mean.toFixed(3)),
                sd_ms: Number(sd.toFixed(3)),
                p95_ms: Number(p95.toFixed(3)),
                errors: totalErrors
            };

            summary.push(result);
            console.log(result);
        }

        fs.writeFileSync(
            'results/recovery-results.csv',
            rows.join('\n') + '\n'
        );

        fs.writeFileSync(
            'results/recovery-summary.json',
            JSON.stringify(summary, null, 2)
        );

        console.log('\nRecovery test completed.');

    } finally {
        await browser.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
