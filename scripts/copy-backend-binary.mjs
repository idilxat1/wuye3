import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendBinary = resolve(rootDir, "apps/backend/dist/property-backend.exe");
const backendEnvDesktop = resolve(rootDir, "apps/backend/.env.desktop");
const backendEnvDefault = resolve(rootDir, "apps/backend/.env");
const targetDir = resolve(rootDir, "apps/frontend/src-tauri/bin");
const targetBinary = resolve(targetDir, "property-backend.exe");
const targetEnv = resolve(targetDir, ".env");

if (!existsSync(backendBinary)) {
  throw new Error(
    `Backend executable not found at ${backendBinary}. Please run "pnpm --filter @property/backend build:exe" first.`
  );
}

mkdirSync(targetDir, { recursive: true });
cpSync(backendBinary, targetBinary);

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

console.log(`Copied backend binary to ${targetBinary}`);
console.log(`Copied env file to ${targetEnv}`);
