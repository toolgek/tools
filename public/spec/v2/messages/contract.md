# Toolgek Messages Contract

This contract describes the structure every message directory must follow, for both humans and agents adding new tools. The rules are enforced by `public/messages/schema.json`. Messages are validated by `public/scripts/validate-tool.mjs`. The expected messages data shape is outlined in `public/messages/template.json` which can act as starter template for new tool packages.

## File Structure

```text
/tools/{domain}/{tool-id}/
├── messages/
│   └── {locale-id}.json
└── ...
```

Tool messages define localized label resources using [BCP 47](https://www.rfc-editor.org/info/rfc5646/) language tags for the {locale-id}.

## Definitions

| Key | Expected Value |
| --- | --- |
| `input.text` | 
| `actions.run` |
| `actions.optionLabel` |
| `output.result` |