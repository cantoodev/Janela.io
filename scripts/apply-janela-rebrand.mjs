import {
  readFile,
  writeFile,
} from "node:fs/promises";
import {
  resolve,
} from "node:path";

const configPath =
  resolve(
    process.cwd(),
    "src/config/app.ts",
  );

const source =
  await readFile(
    configPath,
    "utf8",
  );

const appNamePattern =
  /(export\s+const\s+APP_NAME\s*=\s*)["'`][^"'`]*["'`]/m;

if (
  !appNamePattern.test(
    source,
  )
) {
  throw new Error(
    "APP_NAME não encontrado em src/config/app.ts.",
  );
}

const updated =
  source.replace(
    appNamePattern,
    '$1"Janela.io"',
  );

await writeFile(
  configPath,
  updated,
  "utf8",
);

console.log(
  'APP_NAME atualizado para "Janela.io".',
);
