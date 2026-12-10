# Call Number Format

## Format

The call number is generated as:

```text
CLASSIFICATION AUTHOR-CUTTER + lowercase title mark YEAR
```

Example:

```text
PL 704.9424 K626s 1999
```

- `PL 704.9424` — classification code entered by the librarian.
- `K626` — Cutter-Sanborn code for the first author's surname.
- `s` — lowercase first letter of the title's first significant word. Initial
  articles `A`, `An`, and `The` are skipped.
- `1999` — publication year.

The title mark is a lowercase letter, not a second numeric Cutter. The copy
suffix (for example `c.1`) is not currently generated.

## Adding or Editing a Book

1. Enter a manual classification code, such as `PL 704.9424`.
2. Enter the title, author, and publication year.
3. Check the call-number preview before saving.

The edit form regenerates the call number when classification, title, author,
or year changes. Existing books without a classification code keep their
current call number until a classification is entered.

## Cutter Table and Overrides

Author Cutter numbers use `src/data/cutterSanbornTable.json`. Locally verified
exceptions are stored in `src/data/cutterSanbornOverrides.json` and take
precedence over the table. The `kintanar: 626` override is based on the
provided cataloging example. Add other overrides only when verified against
the library's chosen cataloging reference.
