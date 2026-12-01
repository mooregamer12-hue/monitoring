const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

const levels = [1, 5, 10, 20, 50, 100, 200, 500];
const repetitions = 30;

const url = pathToFileURL(
    path.resolve(__dirname, '../index.html')
).href;

const output = path.resolve(
    __dirname, '../results/baseline-results.csv'
);

async function test(browser, mode, count) {
    const page = await browser.newPage({
        viewport: { width: 1280, height: 900 }
    });

    try {
        await page.goto(url);

        const cdp = await page.context().newCDPSession(page);

        await page.evaluate(({ mode, count }) => {
            S = {};

            for (let i = 0; i < count; i++) {
                const p = mk(
                    'TEST-' + (i + 1),
                    'Post-op',
                    'Ward-1'
                );

                p.id = 'benchmark-' + i;
                S[p.id] = p;

                const r = { hr: 72, sp: 98, tp: 36.7 };

                if (mode === 'MVP') {
                    reading(p, r, 'auto');
                } else {
                    p.vit = r;
                }
            }

            sel = Object.keys(S)[0];

            if (mode === 'MVP') {
                form();
                render();
            } else {
                // Minimal numeric monitoring baseline.
                const table = document.createElement('table');
                table.id = 'baseline-table';
                table.style.cssText =
                    'width:100%;border-collapse:collapse';

                document.body.appendChild(table);

                document.getElementById('list').style.display = 'none';
                document.getElementById('detail').style.display = 'none';

                window.renderBaseline = function () {
                    table.innerHTML =
                        '<thead><tr>' +
                        '<th>Patient</th><th>HR</th>' +
                        '<th>SpO2</th><th>Temperature</th>' +
                        '</tr></thead><tbody>' +
                        Object.values(S).map(p =>
                            '<tr><td>' + p.name + '</td>' +
                            '<td>' + p.vit.hr + '</td>' +
                            '<td>' + p.vit.sp + '</td>' +
                            '<td>' + p.vit.tp + '</td></tr>'
                        ).join('') +
                        '</tbody>';
                };

                window.renderBaseline();
            }
        }, { mode, count });

        for (let run = 1; run <= repetitions; run++) {
            const result = await page.evaluate(({ mode, run }) => {
                const patients = Object.values(S);

                let accepted = 0;
                let errors = 0;

                const start = performance.now();

                for (const p of patients) {
                    try {
                        const r = {
                            hr: 70 + (run % 10),
                            sp: 98,
                            tp: 36.7
                        };

                        if (mode === 'MVP') {
                            if (reading(p, r, 'auto')) accepted++;
                            else errors++;
                        } else {
                            p.vit = r;
                            accepted++;
                        }
                    } catch (e) {
                        errors++;
                    }
                }

                const processed = performance.now();

                if (mode === 'MVP') {
                    render();
                } else {
                    window.renderBaseline();
                }

                document.body.getBoundingClientRect();

                const end = performance.now();

                return {
                    accepted,
                    errors,
                    processing: processed - start,
                    rendering: end - processed,
                    total: end - start
                };
            }, { mode, run });

            const memory = await cdp.send('Runtime.getHeapUsage');
            const heap = memory.usedSize / 1048576;

            const throughput = result.total > 0
                ? result.accepted * 1000 / result.total
                : '';

            fs.appendFileSync(output, [
                mode,
                count,
                run,
                result.accepted,
                result.processing.toFixed(4),
                result.rendering.toFixed(4),
                result.total.toFixed(4),
                throughput === '' ? '' : throughput.toFixed(2),
                heap.toFixed(4),
                result.errors
            ].join(',') + '\n');

            console.log(
                `${mode} | Patients=${count} | ` +
                `Run=${run}/${repetitions} | ` +
                `Latency=${result.total.toFixed(2)} ms | ` +
                `Heap=${heap.toFixed(2)} MB`
            );
        }
    } finally {
        await page.close();
    }
}

async function main() {
    const browser = await chromium.launch({ headless: true });

    fs.mkdirSync(path.dirname(output), { recursive: true });

    fs.writeFileSync(output,
        'mode,patients,run,accepted,processing_ms,render_ms,total_ms,throughput_rps,heap_mb,errors\n'
    );

    try {
        for (const count of levels) {
            await test(browser, 'Baseline', count);
            await test(browser, 'MVP', count);
        }
    } finally {
        await browser.close();
    }

    console.log('\nBaseline comparison completed.');
    console.log('Results saved to:', output);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
