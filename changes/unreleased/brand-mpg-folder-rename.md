Rename the MPG brand id to `mpg-test` and finish the folder rename.

The brand now lives in `front/src/config/branding/mpg-test/` and its `brand.json`
carries `id: "mpg-test"`. The folder is only the container a brand's files sit
in (`brands.js` keys profiles on `data.id || folder`), so moving the files alone
left `?brand=mpg` resolving: the id is what all selectors match.

- `?brand=mpg-test` selects the brand; the aliases `mpg-ohb` and `ohb` still do.
- `?brand=mpg` no longer resolves; a visit using the old id falls back to the
  deployment default.
- A deployment profile that wants this brand must now say
  `"brands": { "default": "mpg-test" }`.
- Hashed asset URLs point at `branding/mpg-test/…`; the specs that asserted the
  old paths and id were updated.

Renaming does not remove the brand from a bundle: every profile is inlined by an
eager `import.meta.glob`, so the content still ships wherever the folder exists.
