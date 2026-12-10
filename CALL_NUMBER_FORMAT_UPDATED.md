# Call Number Format

## Automatic Format

Call numbers are generated from the selected collection type, DDC subject,
author, title, and publication year:

```text
COLLECTION.DDC AUTHOR-CUTTER + lowercase title mark YEAR
```

Example:

```text
F.740 K51s 1999
```

- `F` — Filipiniana collection prefix (`R` for Reference, `C` for Circulation).
- `740` — DDC number from the selected subject.
- `K51` — Cutter-Sanborn number for the author's surname, looked up in
  `src/data/cutterSanbornTable.json`.
- `s` — lowercase first letter of the title's first significant word. Leading
  articles `A`, `An`, and `The` are skipped.
- `1999` — publication year.

The call number updates automatically when the relevant book details change.
No manual classification code or Cutter override is used. The copy suffix
(such as `c.1`) is not currently generated.
