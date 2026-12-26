import { execFileSync } from "node:child_process";

function run(command, args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

try {
  const output = run("npx", ["drizzle-kit", "generate"]);
  process.stdout.write(output);
} catch (error) {
  console.error("drizzle-kit generate failed.");
  if (error.stdout) process.stdout.write(String(error.stdout));
  if (error.stderr) process.stderr.write(String(error.stderr));
  process.exit(1);
}

const status = run("git", ["status", "--porcelain", "--", "drizzle"]).trim();
if (status) {
  console.error("Schema changes are not captured in a committed migration.");
  console.error("Run npm run db:generate and commit the new files in drizzle/.");
  console.error(status);
  process.exit(1);
}

console.log("Migrations match the schema.");
