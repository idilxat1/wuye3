import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendBundleDir = resolve(rootDir, "apps/backend/dist/tauri-bundle");
const backendEnvDesktop = resolve(rootDir, "apps/backend/.env.desktop");
const backendEnvDefault = resolve(rootDir, "apps/backend/.env");
const targetDir = resolve(rootDir, "apps/frontend/src-tauri/bin");
const targetBundleDir = resolve(targetDir, "backend");
const targetEnv = resolve(targetBundleDir, ".env");

if (!existsSync(backendBundleDir)) {
  throw new Error(
    `Backend bundle not found at ${backendBundleDir}. Please run "pnpm --filter @property/backend build:tauri" first.`
  );
}

// Clean target directory first
if (existsSync(targetBundleDir)) {
  rmSync(targetBundleDir, { recursive: true, force: true });
}

mkdirSync(targetBundleDir, { recursive: true });

// Copy all files from bundle directory
cpSync(backendBundleDir, targetBundleDir, { recursive: true, force: true });

const envSource = existsSync(backendEnvDesktop)
  ? backendEnvDesktop
  : backendEnvDefault;

if (existsSync(envSource)) {
  cpSync(envSource, targetEnv);
} else {
  console.warn(
    "No .env or .env.desktop file found for the backend. Remember to place one next to the executable manually."
  );
}

console.log(`Copied backend bundle to ${targetBundleDir}`);
console.log(`Copied env file to ${targetEnv}`);
