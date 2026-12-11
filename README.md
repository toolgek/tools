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

> [!WARNING]
> `@toolgek/tools` is currently in **alpha** and under active development. The structure, content, APIs, and package formats may change anytime without notice.

---

**`toolgek/tools` is an open-source collection of self-describing JavaScript tool packages for performing everyday developer tasks.**

Each tool package brings together everything needed to define, execute, present, and document a tool. This includes its implementation, machine-readable definition, localized page content, and long-form documentation.

[toolgek.com](https://toolgek.com) is the public Toolgek platform that consumes these packages and makes the tools available to use through the web.

## What is Toolgek?

[toolgek.com](https://toolgek.com) is **a growing collection of simple, fast, browser-based developer utilities** for tasks such as text transformation, encoding, validation, and other everyday development work.

The tools are designed to execute locally in the browser. Tool inputs are processed on the client rather than being sent to a server.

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

This repository contains the open-source tools themselves. The Toolgek platform provides an application, runtime, shared interface, and other functionality that loads and presents them for public use.

## Tool packages

Each directory in this repository represents a **tool package**.

A tool package is a self-contained collection of files that defines, implements, presents, and documents a tool.

Tools are sorted by domain under the repository root and then named by the canonical id both declared in the tools manifest.

`manifest.json` and `tool.js` are canonical while `/metadata`, `/messages` and `/content` contain localized content using BCP 47 locale identifiers for names. Read more about each below.

Tool package example:

```text
slugify/
├── manifest.json
├── tool.js
├──── metadata/
│     └── en.json
├──── messages/
│     └── en.json
└──── content/
      └── en.mdx
```

The files in a package each have a different responsibility. Keeping these pieces together makes each tool package self-contained, understandable, and independently versionable.

### `manifest.json`

The tool's machine-readable definition.

The manifest describes information such as the tool's ID, version, UI, inputs, actions, and outputs.

The Toolgek platform uses the manifest to understand how the tool should be loaded and presented without needing to know the details of its implementation.

### `tool.js`

The tool's implementation.

This contains the JavaScript logic that accepts input and produces the tool's result.

### `/metadata/`

Information used to describe the tool to the browser, to the user on the page and to internal search functions or other related components. Content is separate from the tool's runtime implementation

### `/messages/`

Localized interface keys.

### `/content/`

Long-form content associated with the tool.

This provides educational and informational material about the tool, including explanations of what it does, how it works, and related concepts.

## Using the Repository

`@toolgek/tools` is structured as a collection of self-contained packages rather than as a traditional library with a single public API.

**The repository can be used at whatever level is useful.** An individual implementation file can be used directly, a complete tool package can be copied or adapted, or the repository can be consumed as a collection by another application.

### Example 1: Direct use

For example, `tool.js` can be used as ordinary JavaScript. All implementations follow the same shape and can be used by directly calling the function.

```javascript
function toolName(value) {
  // Tool logic Here
  return value;
}

const tool = {
  run(input = {}) {
    return toolName(input.inputId ?? "");
  },
};

export default tool;
```

### Example 2: Import as Dependency

The accompanying manifest and files can be used by another system to build its own interface or documentation around the tool.

The Toolgek platform currently consumes the repository as an npm dependency through Git:

```json
{
  "dependencies": {
    "@toolgek/tools": "github:toolgek/tools#<commit>"
  }
}
```

The platform pins a specific commit so that the set of available tools is reproducible. You can also use a branch, tag or...

After installation, the platform discovers the tool packages and uses their manifests, implementations, page information, and content as required.

## Repository Structure

### Root

```text
toolgek/tools
        └── tool-name/
            ├── manifest.json
            ├── tool.js
            ├── metadata/
            ├── messages/
            └── content/
```

### Public

Public is the only directory under the root that is not a tool package and should be ignored when being read by an application. It contains things like repo assets, documentation, scripts for validation and spec files to ensure packages conform to the expected shape and structure.

```text
toolgek/tools
        └── public/
            ├── assets/
            │   └── en.json
            ├── docs/
            │   └── en.json
            ├── scripts/
            │   └── en.json
            └── spec/
                └── en.mdx
```

## The Toolgek project

### Toolgek's vision

Toolgek aims to become a large collection of developer tools becoming the canocnical place to find the developer tool you need offering it in any way it can to be most useful. It aims to be fast, simple, transparent and private. Toolgek aims to be accessable, localized and never in your way.

### Why This Repository Exists

The Toolgek application and its tools have different responsibilities.

The application provides:

* Tool discovery
* Loading and runtime execution
* The shared user interface
* Navigation and page structure
* Common platform functionality

This repository provides:

* Individual tool implementations
* Tool definitions and manifests
* Tool page information
* Educational and informational content
* Versioned tool packages

Keeping these responsibilities separate allows the platform and the tools to evolve independently.

### Why is it open source?

The tools used by [toolgek.com](https://toolgek.com) are published here so that their implementations are visible rather than hidden behind the website.

Anyone can inspect the code and content, make their own assessment of how the tools work, use the repository as a learning resource, or adapt individual files and packages for their own projects.

Publishing the tools also allows the project to contribute useful implementations and educational material to the broader developer community.

### The Toolgek platform

The [toolgek/platform](https://github.com/toolgek/platform) is a separately licensed project from toolgek that serves toolgek/tools on the web and aims to eventually offer differnt ways to interact with toolgek tools, premium services, hosted solutions and more.

## Development

### Contributing

Toolgek is currently developed internally.

The repository does not currently accept external pull requests or development contributions.

### Versioning

Tool packages and the repository have separate version numbers with different purposes.

#### Tool package versions

Each tool package has its own version defined in its `manifest.js`.

The package version describes changes to that individual tool.

#### Repository versions

The `@toolgek/tools` repository also has its own version. The repository version describes releases of the collection as a whole.

The current versioning policy is:

* **Patch releases** — changes to existing tools that do not introduce a breaking change to the repository structure or package format.
* **Minor releases** — new tools or significant additions to the collection.
* **Major releases** — breaking changes to the repository structure, package format, or other changes that require consumers to adapt.

Individual tool versions can therefore change independently of the repository's release version while the repository version tracks the evolution of the collection.

## Legal

### License

This repository is licensed under the [Mozilla Public License 2.0 (MPL-2.0)](https://www.mozilla.org/en-US/MPL/2.0/).

The MPL is a file-level copyleft license. In general, modified MPL-covered files remain subject to the MPL when distributed, while larger works containing those files may be distributed under different terms, subject to the license's requirements.

This allows the tools in this repository to be incorporated into larger applications without requiring the entire application to be distributed under the MPL. Changes to MPL-covered files remain subject to the license.

### Copyright and Trademark

The Toolgek platform's original content and materials are copyright &copy; [year] Toolgek and its contributors. The Toolgek platform is subject to its own licence and terms independent of the toolgek/tools packages.

Toolgek, the Toolgek name, logo, and related brand identifiers are trademarks or service marks of their respective owners. Use of these marks does not grant permission to imply endorsement or affiliation. Add the final ownership, attribution, and permitted-use details here.