<div align="center">
  <a href="https://toolgek.com">
    <img src="public/assets/toolgek-tools-readme-banner.png" alt="Toolgek"/>
  </a>
</div>

# toolgek/tools

<div align="left">

![Version](https://img.shields.io/github/package-json/v/toolgek/tools?label=Version&labelColor=0A0E0A&color=5CDE73)
![Release](https://img.shields.io/github/v/release/toolgek/tools?label=Release&labelColor=0A0E0A&color=E55CFF)
![License](https://img.shields.io/github/license/toolgek/tools?label=License&labelColor=0A0E0A&color=40D6FF)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.12.0-339933?labelColor=0A0E0A&color=FFB340)
![Last Commit](https://img.shields.io/github/last-commit/toolgek/tools?label=Last%20Commit&labelColor=0A0E0A&color=FF4F4F)

</div>

**`toolgek/tools` is an open-source collection of self-describing JavaScript tool packages for everyday developer tasks.**

Each tool package brings together everything needed to define, implement, present, and document an individual tool. This includes its JavaScript implementation, machine-readable definition, localized metadata, interface messages, and long-form content.

[toolgek.com](https://toolgek.com) is the public Toolgek platform that consumes these packages and makes the tools available through the web.

> [!WARNING]
> `toolgek/tools` is currently in **alpha** and under active development. The structure, content, APIs, and package formats may change anytime without notice.

## What is Toolgek?

[Toolgek](https://toolgek.com) is a growing collection of simple, fast, browser-based developer utilities for tasks such as text transformation, encoding, validation, and other everyday development work.

The tools are designed to execute locally in the browser. Tool inputs are processed on the client rather than being sent to Toolgek servers as part of normal tool execution.

The Toolgek project is split between two repositories with different responsibilities:

```mermaid
flowchart TD
    A["@toolgek/tools"] -->|contains| B["Tool Packages"]

    B --> C["Can be inspected"]
    B --> D["Can be used or adapted"]
    B --> E["Can be consumed by applications"]

    E -->|consumed by| F["@toolgek/platform"]
    F -->|presents| G["toolgek.com"]

    classDef repository fill:#111711,stroke:#33FF33,color:#FFFFFF,stroke-width:2px
    classDef packages fill:#182019,stroke:#5CDE73,color:#FFFFFF,stroke-width:2px
    classDef capabilities fill:#0A0E0A,stroke:#263228,color:#B8C5B9,stroke-width:1px
    classDef application fill:#111711,stroke:#2E9F49,color:#FFFFFF,stroke-width:2px
    classDef website fill:#182019,stroke:#78E58A,color:#FFFFFF,stroke-width:2px

    class A repository
    class B packages
    class C,D,E capabilities
    class F application
    class G website

    linkStyle default stroke:#5CDE73,stroke-width:1.5px,color:#5CDE73
```

This repository contains the open-source tools themselves. The Toolgek platform provides the application, runtime, shared interface, and supporting functionality required to discover, load, and present them.

## Tool packages

Each tool is organized as an individual package within a domain directory.

A tool package is a self-contained collection of files that defines, implements, presents, and documents a tool. Its structure separates runtime logic from presentation information and localized content while keeping everything associated with the tool together.

Packages are organized by domain under the repository root, with each package identified by its canonical ID.

### Package structure

A typical tool package looks like this:

```text
<domain>/<tool-id>/
├── manifest.json
├── tool.js
├── metadata/
│   └── en.json
├── messages/
│   └── en.json
└── content/
    └── en.mdx
```

The files and directories in a package each have a distinct responsibility. Keeping these pieces together makes each tool package self-contained, understandable, and independently versionable.

### `manifest.json`

The tool's authoritative, machine-readable definition.

The manifest describes the package's identity, version, capabilities, resources, localization configuration, and user interface.

It establishes the contract between an individual tool package and the application consuming it. The platform uses this definition to understand the tool's structure, available functionality, and how its resources should be loaded without needing to make assumptions about its implementation.

### `tool.js`

The tool's JavaScript implementation.

This contains the logic responsible for accepting input and producing the tool's result.

Implementations follow a consistent interface, allowing the platform to execute different tools through the same runtime. The implementation is independent of the platform's presentation layer.

### `/metadata/`

Localized information used to describe the tool.

Metadata provides the descriptive information associated with a tool, such as its name, description, and other information used by the platform for presentation, discovery, and search.

Each locale has its own JSON file, keeping descriptive content separate from the runtime implementation and machine-readable package definition.

### `/messages/`

Localized interface messages.

Messages contain the text associated with a tool's interface, including labels, instructions, and other user-facing interface strings.

Keeping interface messages separate makes it possible to localize a tool without changing its implementation or package definition.

### `/content/`

Localized, long-form content associated with the tool.

Content provides educational and informational material, including explanations of what a tool does, how it works, examples, and related concepts.

Content is written in MDX, allowing documentation to combine Markdown with supported components where appropriate.

### Localization

Tool packages support localized resources using [BCP 47](https://www.rfc-editor.org/info/rfc5646/) language tags.

The manifest declares the package's default locale and any additional supported locales. A default locale is required, while additional locales can be included as the package's localized resources become available.

Each locale uses matching files across the resource directories:

```text
slugify/
├── manifest.json
├── tool.js
├── metadata/
│   ├── en.json
│   └── fr.json
├── messages/
│   ├── en.json
│   └── fr.json
└── content/
    ├── en.mdx
    └── fr.mdx
```

The default locale provides the resources used by the platform at runtime. Additional declared locales are validated as part of package validation, while broader multilingual runtime support will evolve independently.

## Using the Repository

`toolgek/tools` is structured as a collection of self-contained packages rather than a traditional JavaScript library with a single public API.

**The repository can be used at whatever level is useful.** An individual implementation can be reused directly, a complete tool package can be copied or adapted, or the repository can be consumed as a collection by another application.

### Direct use

Individual `tool.js` implementations are ordinary JavaScript modules and can be imported into other projects.

For example, implementations follow this general pattern:

```javascript
function toolName(value) {
  // Tool logic
  return value;
}

const tool = {
  run(input = {}) {
    return toolName(input.inputId ?? "");
  },
};

export default tool;
```

The actual input structure and expected behavior depend on the individual tool's manifest and implementation.

Using an implementation directly does not require using the Toolgek platform. However, the consuming application is responsible for providing any required inputs, context, and surrounding functionality.

### Import as a dependency

The complete repository can also be consumed by another application as a Git dependency.

The Toolgek platform currently consumes the repository through Git:

```json
{
  "dependencies": {
    "@toolgek/tools": "github:toolgek/tools#<commit>"
  }
}
```

The platform pins a specific commit so that the collection of available tools remains reproducible between installations and deployments.

Git dependencies can also reference branches or tags when appropriate. For reproducible installations, an exact commit SHA is recommended.

After installation, an application can discover the tool packages and use their manifests, implementations, localized resources, and content according to its own requirements.

The repository does not prescribe a particular user interface or application architecture. Other projects can build their own experiences around the same packages.

## Repository structure

The repository separates individual tool packages from resources used to maintain and document the collection.

### Tool packages

Tool packages are organized by domain, with each package residing in its own directory beneath the appropriate domain:

```text
toolgek/tools/
├── <domain>/
│   ├── <tool-id>/
│   │   ├── manifest.json
│   │   ├── tool.js
│   │   ├── metadata/
│   │   ├── messages/
│   │   └── content/
│   └── <another-tool-id>/
│       └── ...
└── public/
```

The package ID is its canonical identity. Directory names and locations organize packages but do not replace the ID declared in their manifests.

### Public resources

`public/` is the repository-level resource directory. It is not a tool package and is excluded from tool package discovery.

It contains supporting resources used by the repository itself, such as visual assets, documentation, validation scripts, and package specifications.

```text
public/
├── assets/
├── docs/
├── scripts/
└── spec/
```

Keeping these resources outside individual tool packages prevents repository-level documentation and maintenance files from being treated as tool resources.

## The Toolgek project

### Vision

Toolgek aims to become a dependable place to find and use developer tools.

The long-term goal is to build a broad collection of useful tools that can be accessed in different ways, depending on what works best for the task. Whether through the browser, integrations, or other future offerings, the underlying tools should remain simple, fast, and useful.

Accessibility, localization, transparency, and privacy are central to this direction. Toolgek should make useful functionality easier to access without unnecessary complexity getting in the way.

### Why this repository exists

The Toolgek platform and its tool packages have different responsibilities.

The platform provides:

- Tool discovery and package loading
- Runtime execution and shared functionality
- The common user interface
- Navigation and page structure
- Platform-level functionality

This repository provides:

- Individual tool implementations
- Machine-readable tool definitions
- Localized metadata and interface messages
- Tool-specific documentation and educational content
- Independently versioned tool packages

Keeping these responsibilities separate allows the platform and individual tools to evolve independently.

It also makes the tools easier to inspect, reuse, maintain, and consume outside the Toolgek platform.

### Why is it open source?

The tools used by [toolgek.com](https://toolgek.com) are published here so that their implementations and associated resources are visible rather than hidden behind the website.

Anyone can inspect how a tool works, evaluate its implementation, use the repository as a learning resource, or adapt individual files and complete packages for their own projects.

Publishing the tools also makes their implementations and educational material available to the wider developer community, independently of the platform that originally presents them.

### The Toolgek platform

The [Toolgek platform](https://github.com/toolgek/platform) is a separate project responsible for making the tools available through [toolgek.com](https://toolgek.com).

It provides the application and shared infrastructure that consume and present the packages maintained in this repository.

The platform and tools are developed as separate projects and are licensed independently. This separation also leaves room for the tools to be used through other applications and future services without depending on the Toolgek website.

## Development

### Contributing

Toolgek is currently developed internally.

The repository does not currently accept external pull requests or development contributions.

### Versioning

Tool packages and the repository have separate version numbers with different purposes.

#### Tool package versions

Each tool package has its own version defined in its `manifest.json`.

The package version describes changes to that individual tool, allowing tools to evolve independently of the wider collection.

#### Repository versions

The `@toolgek/tools` repository also has its own version. This version describes releases of the collection as a whole, including changes to its package structure and repository conventions.

The current versioning policy is:

- **Patch releases** — Changes to existing tools that do not introduce breaking changes to the repository structure or package format.
- **Minor releases** — New tools or significant non-breaking additions to the collection.
- **Major releases** — Breaking changes to the repository structure, package format, or other changes that require consuming applications to adapt.

Individual tool versions can therefore change independently of the repository's release version, while the repository version tracks the evolution of the collection as a whole.

## Legal

### License

This repository is licensed under the [Mozilla Public License 2.0 (MPL-2.0)](https://www.mozilla.org/en-US/MPL/2.0/).

The MPL is a file-level copyleft license. In general, modified MPL-covered files remain subject to the MPL when distributed, while larger works containing those files may be distributed under different terms, subject to the license's requirements.

This allows the tools in this repository to be incorporated into larger applications without requiring the entire application to be distributed under the MPL. Modifications to MPL-covered files remain subject to the license.

See the [LICENSE](LICENSE) file for the complete license terms.

### Copyright and trademarks

&copy; Toolgek&trade; 2026. All rights reserved except as expressly permitted under the applicable license.

The Toolgek name, logo, and associated brand identifiers are reserved project identifiers. The MPL-2.0 license does not grant permission to use Toolgek branding in a way that implies endorsement, affiliation, or official status.

Use of the software and its source code is governed by the repository's license. Use of the Toolgek name and branding is separate from those software rights.