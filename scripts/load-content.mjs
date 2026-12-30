import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Static content modules are shared by the website, OKF, and the RAG index.
export function loadContent() {
  return Object.assign({}, ...[
    "profile", "experience", "projects", "projectCards", "publications", "blog", "copy", "knowledge", "knowledge-taxonomy",
  ].map((name) => {
    const source = readFileSync(new URL(`../content/${name}.ts`, import.meta.url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    });
    const context = { exports: {} };
    runInNewContext(outputText, context, { filename: `${name}.ts`, timeout: 1000 });
    return context.exports;
  }));
}
