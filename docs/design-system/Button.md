The one way to ask for an action: a terracotta primary button, or an outlined secondary beside it.

**You provide:** a label of two to four words that starts with a verb, and a link or a click handler. Add the arrow only when the button leads to another page.

- Use `jf-btn jf-btn--primary` once per screen, for the step you most want taken: "Book a visit".
- Use `jf-btn jf-btn--secondary` for the quieter alternative: "See the price range".
- Use `jf-btn--sm` only in the header. Use `jf-btn--block` on phones so the button spans the column.
- While a form is sending, set `aria-busy="true"`, show `jf-btn__spinner` and change the label to "Sending". Do not disable the button beforehand; let the form explain what is missing.
- Never place two primary buttons side by side, and never recolour a button.

**States:** hover deepens the fill and nudges the arrow 4px; pressing scales the button to 0.97; keyboard focus shows a 2px `focus` ring.
