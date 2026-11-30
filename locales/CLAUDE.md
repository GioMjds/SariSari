# locales/

i18next resources. English (`en/`) is the default and fallback; Tagalog (`tl/`) is the translation.

## Structure and naming

- One namespace per JSON file, with the same filename in both languages (`en/sales.json` and `tl/sales.json`).
- Keys are flat camelCase (`title`, `colMonth`). Toast messages are prefixed `toast` (`toastCategoryAdded`).
- Interpolation uses `{{name}}` (`{{count}}`). The variable names must be identical in `en` and `tl`.
- No nested ad-hoc structure. If a namespace grows large, split it into a new namespace.

## Adding or changing text

1. Add the key to `en/<ns>.json` and `tl/<ns>.json` in the same change. The two key sets must stay identical.
2. Use it with `useTranslation('<ns>')` and `t('key')` in components, or `i18n.t('key', { ns: '<ns>' })` in hooks and stores.
3. Adding a new namespace: create both JSON files, then update `lib/i18n.ts` in three places: the JSON import, the `resources` object, and the `ns` list. A JSON file that is not registered there is never loaded.

## Rules

- `defaultNS` is `common`. Shared words ("Cancel", "Save") belong in `common`, not repeated per namespace.
- `returnNull` is false and `escapeValue` is false. Do not put HTML or untrusted input into a message.
- Keep `tl` natural for a sari-sari store owner. Keep product terms consistent with the existing `tl` files.
- Never remove a key without searching for its usages (`t('key'`, `i18n.t('key'`).

## Do not

- Do not add code or non-JSON files here.
- Do not add a key to one language only.
- Do not hardcode user-facing strings in components, hooks or stores to avoid adding a key.
- Do not rename a key without updating both languages and every usage.

## Related

`lib/i18n.ts` registers namespaces. Known gap: `unimplemented.json` exists in both folders but is not registered there.
