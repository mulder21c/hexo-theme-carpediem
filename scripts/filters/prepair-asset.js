const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { minify } = require("terser");

const THEME_ROOT = path.resolve(__dirname, "../..");
const DEFAULT_SOURCE_PATH = path.join(THEME_ROOT, "source", "js", "prepair.js");
const AFTER_RENDER_FILTER = "after_render:js";
const BEFORE_GENERATE_FILTER = "before_generate";

function normalizeAbsolutePath(filePath) {
  return path.normalize(
    path.isAbsolute(filePath) ? filePath : path.resolve(THEME_ROOT, filePath),
  );
}

function createDiagnostic(code, stage, sourcePath, cause) {
  const detail = cause instanceof Error ? cause.message : cause;
  const message = detail
    ? `Prepair asset ${sourcePath} failed during ${stage}: ${code} (${detail})`
    : `Prepair asset ${sourcePath} failed during ${stage}: ${code}`;
  const error = new Error(message);

  error.code = code;
  error.sourcePath = sourcePath;
  error.stage = stage;

  return error;
}

function isIdentifierCharacter(character) {
  return Boolean(character) && /[A-Za-z0-9_$]/.test(character);
}

function skipQuotedText(source, index, quote) {
  let cursor = index + 1;

  while (cursor < source.length) {
    if (source[cursor] === "\\") {
      cursor += 2;
      continue;
    }

    if (source[cursor] === quote) {
      return cursor + 1;
    }

    cursor += 1;
  }

  return cursor;
}

function skipLineComment(source, index) {
  const newlineIndex = source.indexOf("\n", index + 2);
  return newlineIndex === -1 ? source.length : newlineIndex + 1;
}

function skipBlockComment(source, index) {
  const endIndex = source.indexOf("*/", index + 2);
  return endIndex === -1 ? source.length : endIndex + 2;
}

function scanTemplateLiteral(source, index) {
  let cursor = index + 1;

  while (cursor < source.length) {
    const character = source[cursor];

    if (character === "\\") {
      cursor += 2;
      continue;
    }

    if (character === "`") {
      return { cursor: cursor + 1, foundDynamicImport: false };
    }

    if (character === "$" && source[cursor + 1] === "{") {
      const expression = scanCode(source, cursor + 2, true);
      if (expression.foundDynamicImport) {
        return expression;
      }
      cursor = expression.cursor;
      continue;
    }

    cursor += 1;
  }

  return { cursor, foundDynamicImport: false };
}

function scanCode(source, index = 0, stopAtTemplateExpressionEnd = false) {
  let cursor = index;
  let braceDepth = 0;

  while (cursor < source.length) {
    const character = source[cursor];
    const nextCharacter = source[cursor + 1];

    if (stopAtTemplateExpressionEnd && character === "}" && braceDepth === 0) {
      return { cursor: cursor + 1, foundDynamicImport: false };
    }

    if (character === "{") {
      braceDepth += 1;
      cursor += 1;
      continue;
    }

    if (character === "}" && braceDepth > 0) {
      braceDepth -= 1;
      cursor += 1;
      continue;
    }

    if (character === "'" || character === '"') {
      cursor = skipQuotedText(source, cursor, character);
      continue;
    }

    if (character === "`") {
      const template = scanTemplateLiteral(source, cursor);
      if (template.foundDynamicImport) {
        return template;
      }
      cursor = template.cursor;
      continue;
    }

    if (character === "/" && nextCharacter === "/") {
      cursor = skipLineComment(source, cursor);
      continue;
    }

    if (character === "/" && nextCharacter === "*") {
      cursor = skipBlockComment(source, cursor);
      continue;
    }

    if (
      source.startsWith("import", cursor) &&
      !isIdentifierCharacter(source[cursor - 1]) &&
      !isIdentifierCharacter(source[cursor + "import".length])
    ) {
      let importCursor = cursor + "import".length;
      while (/\s/.test(source[importCursor] || "")) {
        importCursor += 1;
      }

      if (source[importCursor] === "(") {
        return { cursor: importCursor, foundDynamicImport: true };
      }
    }

    cursor += 1;
  }

  return { cursor, foundDynamicImport: false };
}

function containsDynamicImport(source) {
  return scanCode(source).foundDynamicImport;
}

function hasCompatibleRenderer(hexoInstance, sourcePath) {
  const renderer = hexoInstance?.render;
  const filterRegistry = hexoInstance?.extend?.filter;

  if (
    !renderer ||
    typeof renderer.isRenderable !== "function" ||
    typeof renderer.getOutput !== "function" ||
    !filterRegistry ||
    typeof filterRegistry.register !== "function"
  ) {
    return false;
  }

  return renderer.isRenderable(sourcePath) && renderer.getOutput(sourcePath) === "js";
}

function createTerserOptions() {
  return {
    compress: false,
    format: {
      comments: false,
    },
    keep_fnames: true,
    mangle: {
      keep_fnames: true,
      properties: false,
      toplevel: false,
    },
    module: false,
    toplevel: false,
  };
}

function createPrepairAssetFilter({
  fileSystem = fs,
  hexo: hexoInstance,
  minifyFunction = minify,
  sourcePath = DEFAULT_SOURCE_PATH,
} = {}) {
  const normalizedSourcePath = normalizeAbsolutePath(sourcePath);
  let preflightResult;

  async function minifyTarget(sourceText, stage) {
    try {
      const result = await minifyFunction(sourceText, createTerserOptions());
      if (result?.error) {
        throw result.error;
      }
      if (typeof result?.code !== "string") {
        throw new Error("Terser produced no JavaScript output");
      }
      return result.code;
    } catch (error) {
      const reason =
        stage === BEFORE_GENERATE_FILTER ? "terser-parse" : "transform-failure";
      throw createDiagnostic(reason, stage, normalizedSourcePath, error);
    }
  }

  function validateClassicScript(sourceText) {
    try {
      new vm.Script(sourceText, { filename: normalizedSourcePath });
    } catch (error) {
      throw createDiagnostic(
        "classic-syntax",
        BEFORE_GENERATE_FILTER,
        normalizedSourcePath,
        error,
      );
    }

    if (containsDynamicImport(sourceText)) {
      throw createDiagnostic(
        "dynamic-import",
        BEFORE_GENERATE_FILTER,
        normalizedSourcePath,
      );
    }
  }

  async function beforeGenerate() {
    if (!fileSystem.existsSync(normalizedSourcePath)) {
      throw createDiagnostic("missing", BEFORE_GENERATE_FILTER, normalizedSourcePath);
    }

    let sourceText;
    try {
      sourceText = fileSystem.readFileSync(normalizedSourcePath, "utf8");
    } catch (error) {
      throw createDiagnostic(
        "missing",
        BEFORE_GENERATE_FILTER,
        normalizedSourcePath,
        error,
      );
    }

    if (sourceText.length === 0) {
      preflightResult = undefined;
      return;
    }

    if (!hasCompatibleRenderer(hexoInstance, normalizedSourcePath)) {
      throw createDiagnostic(
        "renderer-unavailable",
        BEFORE_GENERATE_FILTER,
        normalizedSourcePath,
      );
    }

    validateClassicScript(sourceText);
    preflightResult = {
      output: await minifyTarget(sourceText, BEFORE_GENERATE_FILTER),
      sourceText,
    };
  }

  async function afterRender(text, data = {}) {
    if (normalizeAbsolutePath(data.path || "") !== normalizedSourcePath) {
      return text;
    }

    if (text.length === 0) {
      return text;
    }

    if (preflightResult?.sourceText === text) {
      const { output } = preflightResult;
      preflightResult = undefined;
      return output;
    }

    return minifyTarget(text, AFTER_RENDER_FILTER);
  }

  return {
    afterRender,
    beforeGenerate,
    sourcePath: normalizedSourcePath,
  };
}

function registerPrepairAssetFilter(hexoInstance) {
  const filter = createPrepairAssetFilter({ hexo: hexoInstance });
  const filterRegistry = hexoInstance?.extend?.filter;

  if (!filterRegistry || typeof filterRegistry.register !== "function") {
    return filter;
  }

  filterRegistry.register(BEFORE_GENERATE_FILTER, filter.beforeGenerate);
  filterRegistry.register(AFTER_RENDER_FILTER, filter.afterRender);

  return filter;
}

if (typeof hexo !== "undefined") {
  registerPrepairAssetFilter(hexo);
}

module.exports = {
  containsDynamicImport,
  createPrepairAssetFilter,
  registerPrepairAssetFilter,
};
