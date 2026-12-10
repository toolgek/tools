# Validation

## Tool manifests

The [manifest validator](../scripts/validate-manifest.mjs) checks each selected
tool's root `manifest.json` against the [v2 schema](../spec/v2/manifest/schema.json).
Install the repository dependencies first, then run from the repository root:

```sh
npm run validate:manifest                    # All tools
npm run validate:manifest -- text            # All tools in a domain
npm run validate:manifest -- slugify         # One package by name
npm run validate:manifest -- text/slugify    # One package by domain and name
```

Use the domain/package form when a package name is ambiguous. The validator
reports each result and a summary; missing, malformed, or invalid manifests
produce a nonzero exit status. Run with `--help` for usage.