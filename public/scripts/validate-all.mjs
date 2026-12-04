import { spawnSync } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const checks = [
  ["manifest.js", "validate-manifest.mjs"],
  ["tool.js", "validate-tool.mjs"],
  ["page.js", "validate-page.mjs"],
  ["content.mdx", "validate-content.mjs"]
];
const excludedRootDirectories = new Set(["agent", "development", "node_modules", "public"]);

async function findPackages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const names = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name));
  const packages = checks.some(([file]) => names.has(file)) ? [directory] : [];

  for (const entry of entries) {
    if (
      entry.isDirectory() &&
      !entry.name.startsWith(".") &&
      entry.name !== "node_modules" &&
      !(directory === root && excludedRootDirectories.has(entry.name))
    ) {
      packages.push(...await findPackages(join(directory, entry.name)));
    }
  }

  return packages;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || args[0]?.startsWith("-")) {
    console.error("Usage: npm run validate -- [tool-package-directory]");
    return 2;
  }

  let packages;
  if (args.length === 1) {
    const directory = resolve(args[0]);
    if (!(await stat(directory)).isDirectory()) {
      throw new Error(`Not a directory: ${directory}`);
    }
    const entries = await readdir(directory, { withFileTypes: true });
    if (!entries.some((entry) => entry.isFile() && checks.some(([file]) => file === entry.name))) {
      throw new Error(`No tool package files found in ${directory}`);
    }
    packages = [directory];
  } else {
    packages = await findPackages(root);
  }

  packages.sort();
  if (packages.length === 0) {
    throw new Error("No tool packages found.");
  }

  let failed = 0;
  let executionError = false;
  console.log(`Validating ${packages.length} tool package(s).`);

  for (const directory of packages) {
    console.log(`\n=== ${relative(root, directory) || directory} ===`);
    const entries = await readdir(directory, { withFileTypes: true });
    const files = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name));

    for (const [file, script] of checks) {
      console.log(`\n[validate] ${file}`);
      if (!files.has(file)) {
        console.error(`[missing] ${join(directory, file)}`);
        failed++;
        continue;
      }

      // Separate processes preserve each validator's existing CLI behavior and exit status.
      const result = spawnSync(process.execPath, [join(root, "public", "scripts", script), join(directory, file)], {
        stdio: "inherit"
      });
      if (result.error || result.signal || result.status === null) {
        console.error(`[error] Could not complete ${file}: ${result.error?.message || result.signal || "unknown error"}`);
        executionError = true;
        failed++;
      } else if (result.status !== 0) {
        console.error(`[failed] ${file} (exit ${result.status})`);
        failed++;
        if (result.status !== 1) executionError = true;
      } else {
        console.log(`[passed] ${file}`);
      }
    }
  }

  console.log(`\nValidation complete: ${packages.length} package(s), ${failed} failed check(s).`);
  return executionError ? 2 : failed > 0 ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(`Validation could not run: ${error.message}`);
  process.exitCode = 2;
}
