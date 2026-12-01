const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

const cases = [
    ['HR_low', 49, 98, 36.7, 1],
    ['HR_min', 50, 98, 36.7, 0],
    ['HR_normal', 75, 98, 36.7, 0],
    ['HR_max', 120, 98, 36.7, 0],
    ['HR_high', 121, 98, 36.7, 1],
    ['SpO2_low', 75, 91.9, 36.7, 1],
    ['SpO2_min', 75, 92, 36.7, 0],
    ['SpO2_normal', 75, 98, 36.7, 0],
    ['Temp_low', 75, 98, 35.4, 1],
    ['Temp_min', 75, 98, 35.5, 0],
    ['Temp_normal', 75, 98, 36.7, 0],
    ['Temp_max', 75, 98, 38, 0],
    ['Temp_high', 75, 98, 38.1, 1]
];

async function main() {
    const browser = await chromium.launch({
        headless: true
    });

    const output = path.resolve(
        __dirname, '../results/alert-results.csv'
    );

    fs.writeFileSync(output,
        'scenario,run,hr,spo2,temp,expected,detected,visible_alert,processing_ms,display_ms\n'
    );

    let TP = 0, TN = 0, FP = 0, FN = 0;
    const latencies = [];

    try {
        const page = await browser.newPage({
            viewport: { width: 1280, height: 900 }
        });

        await page.goto(pathToFileURL(
            path.resolve(__dirname, '../index.html')
        ).href);

        await page.evaluate(() => {
            const p = mk(
                'ALERT-TEST', 'Post-op', 'Ward-1'
            );
            S = {};
            S[p.id] = p;
            sel = p.id;
            form();
            render();
        });

        for (const c of cases) {
            for (let run = 1; run <= 30; run++) {
                const result = await page.evaluate(
                    ({ hr, sp, tp }) => {
                        const p = S[sel];

                        p.hist = [];
                        p.alerts = [];
                        p.act = {};

                        reading(p, {
                            hr: 75,
                            sp: 98,
                            tp: 36.7
                        }, 'manual');

                        render();

                        const start = performance.now();

                        reading(p, { hr, sp, tp }, 'manual');

                        const detected = p.alerts.some(
                            a => a.type === 'crit'
                        );

                        const processed = performance.now();

                        render();
                        document.body.getBoundingClientRect();

                        const visible = document
                            .getElementById('banner')
                            .textContent.includes('ALERT');

                        const end = performance.now();

                        return {
                            detected: Number(detected),
                            visible: Number(visible),
                            processing: processed - start,
                            display: end - start
                        };
                    },
                    { hr: c[1], sp: c[2], tp: c[3] }
                );

                const expected = c[4];
                const actual = result.detected;

                if (expected && actual) TP++;
                else if (!expected && !actual) TN++;
                else if (!expected && actual) FP++;
                else FN++;

                if (expected && actual && result.visible) {
                    latencies.push(result.display);
                }

                fs.appendFileSync(output, [
                    c[0], run, c[1], c[2], c[3],
                    expected, actual, result.visible,
                    result.processing.toFixed(4),
                    result.display.toFixed(4)
                ].join(',') + '\n');
            }

            console.log(c[0] + ': 30 runs completed');
        }
    } finally {
        await browser.close();
    }

    const sensitivity = TP / (TP + FN);
    const specificity = TN / (TN + FP);
    const precision = TP / (TP + FP);
    const accuracy = (TP + TN) / (TP + TN + FP + FN);
    const f1 = 2 * TP / (2 * TP + FP + FN);

    latencies.sort((a, b) => a - b);

    const summary = {
        total: TP + TN + FP + FN,
        TP, TN, FP, FN,
        sensitivity_pct: sensitivity * 100,
        specificity_pct: specificity * 100,
        precision_pct: precision * 100,
        accuracy_pct: accuracy * 100,
        f1_score: f1,
        displayed_true_positives: latencies.length,
        mean_alert_display_ms: latencies.length
            ? latencies.reduce((a, b) => a + b, 0)
                / latencies.length
            : null,
        p95_alert_display_ms: latencies.length
            ? latencies[Math.ceil(latencies.length * 0.95) - 1]
            : null,
        max_alert_display_ms: latencies.length
            ? Math.max(...latencies)
            : null
    };

    console.table(summary);

    fs.writeFileSync(
        path.resolve(
            __dirname, '../results/alert-summary.json'
        ),
        JSON.stringify(summary, null, 2)
    );

    console.log('Alert evaluation completed.');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
