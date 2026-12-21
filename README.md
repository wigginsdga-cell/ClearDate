# ClearDate · How late is too late?

**Code Olympics Winter 2026 · Sprint · DeLorean Wiggins**

A student has a tuition award, a possible prize, a confirmed deposit and a housing bill. The month ends with $1,120 either way. But how late can the deposit post before the student runs out of cash?

**Run:** download and open `index.html` in a current desktop browser (on macOS: `open index.html`). It is the complete build. No server, packages, login or network required. The example is fictional. All amounts are in US dollars.

## Try it in 30 seconds

1. The example starts at $450. The first bill leaves $360. The month ends at $1,120. Neither the $2,400 tuition award nor the $1,000 hoped-for prize counts.
2. Slide the deposit delay to **3 days**. The January 5 deposit now coincides with the January 8 housing bill. A debit can post first. The low drops to **−$380** while the ending balance stays **$1,120**. Expand **Inspect the calculation** to see every cash event.
3. Try **4 days**. Now there is an overnight gap too. Set opening cash to **830.00** to test the minimum extra buffer for this scenario. The low becomes exactly zero.
4. Change a date or amount. Use **Save plan** to export a local JSON file, then **Open plan** to restore it. **Start fresh** clears the example after confirmation. Reloading always restores the fictional example.

## Decisions and limits

- The delay threshold scans 0–14 calendar days, independent of the slider. It keeps every bill on its due date and shifts every confirmed deposit equally. It does not move a real payment. The chart uses event order rather than elapsed time; the dot marks the lowest balance.
- Start with cleared funds. Add only future cash changes. Do not enter money twice. Restricted and possible amounts are reported separately and never count. Their dates are reference dates only. Change the category and date if the facts change.
- Debits come before credits on the same day. No bank holiday, time-of-day, interest, overdraft or recurring transaction assumptions. The calculation only covers events entered. It is a scenario, not a bank forecast.
- Signed opening balance; positive items; 250 rows; 9 integer digits and up to 2 decimal places. Integer cents prevent fractional drift. UTC calendar math avoids clock changes. Invalid input clears the displayed results. Imported plans are validated before replacing the current one.
- No telemetry or cloud storage. Saved JSON is **plain text**, not encrypted. Use labels, not account details, and keep saved plans out of public repositories.

## Testing

Optional: `node --test tests/core.test.cjs` (Node 20+; no install beyond Node). The tests read the real embedded engine, check syntax and conservatively count source lines including comments. They cover cent precision, date edges, ordering, the break point and a second ledger calculation across all 15 delays. They do not automate the browser; use the steps above for an interactive check. The sole runtime file is `index.html`; tests and documentation are separate.

## AI disclosure

OpenAI Codex, including a test-writing assistant, proposed and implemented the design, code, sample data, tests and documentation at DeLorean Wiggins’s request. This is substantial AI assistance, not just autocomplete. The [code walkthrough](WALKTHROUGH.md) explains the design and limits. No external runtime library or imported project code is used.
