A labelled text field for the booking form.

**You provide:** a visible label, a placeholder that is a real example of a valid answer, and an optional one-line hint.

- Always show the label above the field. A placeholder is never the label.
- Ask for as little as possible: name, WhatsApp number, area in Dubai, and which of the three products.
- On an error, add `jf-field--error`, set `aria-invalid="true"`, and replace the hint with a sentence that says what to do: "Tell us your area so we can plan the visit." The message carries an icon so it does not rely on colour.
- Validate when the person leaves the field or submits, not while they type.

**States:** the border darkens to `ink` on hover; focus adds the 2px `focus` ring; the error message rises in over 220ms.
