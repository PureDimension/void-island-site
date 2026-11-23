import fs from "node:fs/promises";
import openapiTS, { astToString } from "openapi-typescript";

const output = new URL("../client/api/generated/schema.d.ts", import.meta.url);
const generated = astToString(await openapiTS(new URL("../contracts/openapi.yaml", import.meta.url)));
if (process.argv.includes("--check")) {
  if (await fs.readFile(output, "utf8") !== generated) throw new Error("API types are stale. Run npm run api:generate.");
} else {
  await fs.mkdir(new URL("../client/api/generated/", import.meta.url), { recursive: true });
  await fs.writeFile(output, generated);
}
