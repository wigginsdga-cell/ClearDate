# Reading ClearDate

Open `index.html` in a text editor. The first script is the calculation; the last handles the screen. In between, CSS styles a two-column view that becomes one column on narrow screens. HTML provides a reusable ledger row and a hidden file picker.

1. **check** throws on a failed requirement. **cents** checks the entire string before splitting at the decimal point. It pads the fractional part on the right, so 1.2 becomes 120 cents. With 250 events the largest total is still within JavaScript’s safe integer range.
2. **shift** constructs midnight UTC, verifies the date survives a round trip (February 30 would change) and moves it by calendar days. Sorting the resulting four-digit-year strings is chronological.
3. **forecast** starts at the opening balance. Restricted and possible entries only increase excluded totals. Each bill becomes a negative event; deposits are positive and shift by the chosen delay. The second sort key puts negative changes first on ties. Walk the sorted list once to record the running balance, lowest value and first negative date. A negative opening is already a gap.
4. **breakpoint** repeats that calculation for each delay until it finds a shortfall. Later deposits cannot improve cash available before a bill. The scan is bounded to 15 sorts of at most 250 events. No conclusion is made about day 15.
5. **el**, **read** and **append** find controls, read the four fields in each row and clone the row template. Each remove button closes over its own row. **render** updates accessible labels, runs the calculation and redraws or clears results. **show** uses text content so a label is never interpreted as HTML.
6. **plot** maps balances onto a shared vertical scale including zero. Each event adds a horizontal segment followed by a vertical step. The all-zero fallback avoids division by zero. Only computed numbers and fixed colors enter the SVG string. The ordered list gives a text alternative.
7. **replace** validates before clearing the old rows. **Save** serializes the current inputs into a temporary download URL and releases it afterward. **Open** reads a small local file as JSON, never as code. The last lines map fictional tuples to rows and call **demo** on startup.

**Check your understanding:** Why can a positive ending balance coexist with a gap? Which row should change if the tuition award is paid directly to the school? Which day causes the first gap in the sample? Explain the result from the event trace before presenting it.
