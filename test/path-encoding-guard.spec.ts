/* eslint-disable no-template-curly-in-string -- sample sources below are code held in strings */
import assert from "assert";
import fs from "fs";
import path from "path";
import ts from "typescript";

const API_DIRECTORY = path.resolve(__dirname, "../../api");
const MAX_RESOLUTION_DEPTH = 10;

// Interpolations that are safe without encodePathSegment. Each entry is one expression in one file.
const KNOWN_SAFE_INTERPOLATIONS = [
    { file: "projects/index.ts", expression: "resource", reason: "private callers pass string literals" },
    { file: "context/index.ts", expression: "encodeURIComponent(offset)", reason: "query string value" }
];

function listTypeScriptFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const entryPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            return entry.name === "base" ? [] : listTypeScriptFiles(entryPath);
        }

        return entry.name.endsWith(".ts") ? [entryPath] : [];
    });
}

function collect<T>(node: ts.Node, pick: (candidate: ts.Node) => T | undefined): T[] {
    const own = pick(node);
    const nested = node.getChildren().flatMap((child) => collect(child, pick));

    return own === undefined ? nested : [own, ...nested];
}

function enclosingFunction(node: ts.Node): ts.Node | undefined {
    if (!node.parent) {
        return undefined;
    }

    return ts.isFunctionLike(node.parent) ? node.parent : enclosingFunction(node.parent);
}

function findUnsafeUrlParts(file: string, source: string): { urlCount: number; unsafe: string[] } {
    const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.ES2019, true);
    const textOf = (node: ts.Node): string => node.getText(sourceFile);

    const isKnownSafe = (expression: string): boolean => KNOWN_SAFE_INTERPOLATIONS
        .some((known) => known.file === file && known.expression === expression);

    const returnedExpressions = (methodName: string): ts.Expression[] => collect(
        sourceFile,
        (node) => (
            ts.isMethodDeclaration(node) && textOf(node.name) === methodName ? node : undefined
        )
    ).flatMap((method) => collect(
        method,
        (node) => (ts.isReturnStatement(node) && node.expression ? node.expression : undefined)
    ));

    const localInitializers = (scope: ts.Node | undefined, name: string): ts.Expression[] => (
        scope
            ? collect(scope, (node) => (
                ts.isVariableDeclaration(node) && textOf(node.name) === name
                    ? node.initializer
                    : undefined
            ))
            : []
    );

    const unsafeParts = (expression: ts.Expression, depth: number): string[] => {
        const text = textOf(expression);
        const next = (inner: ts.Expression): string[] => unsafeParts(inner, depth + 1);

        if (isKnownSafe(text) || text === "this.entrypoint" || text === "smartlingApiBaseUrl") {
            return [];
        }
        if (depth > MAX_RESOLUTION_DEPTH) {
            return [text];
        }
        if (ts.isParenthesizedExpression(expression) || ts.isAsExpression(expression)
            || ts.isNonNullExpression(expression)) {
            return next(expression.expression);
        }
        if (ts.isStringLiteralLike(expression)) {
            return [];
        }
        if (ts.isTemplateExpression(expression)) {
            return expression.templateSpans.flatMap((span) => next(span.expression));
        }
        if (ts.isBinaryExpression(expression)
            && expression.operatorToken.kind === ts.SyntaxKind.PlusToken) {
            return [...next(expression.left), ...next(expression.right)];
        }
        if (ts.isConditionalExpression(expression)) {
            return [...next(expression.whenTrue), ...next(expression.whenFalse)];
        }
        if (ts.isCallExpression(expression)) {
            const callee = textOf(expression.expression);
            const returned = callee.startsWith("this.") ? returnedExpressions(callee.slice("this.".length)) : [];

            if (callee === "encodePathSegment") {
                return [];
            }
            if (callee === "this.entrypoint.replace") {
                return expression.arguments.flatMap(next);
            }

            return returned.length > 0 ? returned.flatMap(next) : [text];
        }
        if (ts.isIdentifier(expression)) {
            const initializers = localInitializers(enclosingFunction(expression), text);

            return initializers.length === 1 ? next(initializers[0]) : [text];
        }

        return [text];
    };

    const urls = collect(sourceFile, (node) => (
        ts.isCallExpression(node) && textOf(node.expression) === "this.makeRequest" && node.arguments.length > 1
            ? node.arguments[1]
            : undefined
    ));

    return { urlCount: urls.length, unsafe: urls.flatMap((url) => unsafeParts(url, 0)) };
}

describe("Request path building", () => {
    describe("guard detection", () => {
        const unsafeIn = (body: string, extra = ""): string[] => findUnsafeUrlParts(
            "sample.ts",
            `class Sample { ${extra} run(projectId: string, rawInput: string) { ${body} } }`
        ).unsafe;

        it("accepts encoded segments", () => {
            assert.deepStrictEqual(
                unsafeIn("return this.makeRequest(\"get\", `${this.entrypoint}/${encodePathSegment(projectId)}/x`);"),
                []
            );
        });

        it("accepts a URL built through a local variable and a helper method with encoded segments", () => {
            assert.deepStrictEqual(
                unsafeIn(
                    "const url = this.scopeUrl(projectId); return this.makeRequest(\"get\", `${url}/x`);",
                    "scopeUrl(id: string) { const base = `${this.entrypoint}/${encodePathSegment(id)}`; return base; }"
                ),
                []
            );
        });

        it("flags a raw value in a literal that starts with this.entrypoint", () => {
            assert.deepStrictEqual(
                unsafeIn("return this.makeRequest(\"get\", `${this.entrypoint}/${projectId}/x`);"),
                ["projectId"]
            );
        });

        it("flags a raw value in a literal that starts with a local variable", () => {
            assert.deepStrictEqual(
                unsafeIn("const base = this.entrypoint; return this.makeRequest(\"get\", `${base}/${projectId}/x`);"),
                ["projectId"]
            );
        });

        it("flags a raw value in a literal that starts with a method call", () => {
            assert.deepStrictEqual(
                unsafeIn(
                    "return this.makeRequest(\"get\", `${this.scopeUrl()}/${projectId}/x`);",
                    "scopeUrl() { return this.entrypoint; }"
                ),
                ["projectId"]
            );
        });

        it("flags a helper method that returns an unencoded value", () => {
            assert.deepStrictEqual(
                unsafeIn(
                    "return this.makeRequest(\"get\", this.urlFor(projectId));",
                    "urlFor(id: string) { return `${this.entrypoint}/${id}`; }"
                ),
                ["id"]
            );
        });

        it("flags raw input hidden behind a variable named query", () => {
            assert.deepStrictEqual(
                unsafeIn("const query = rawInput; return this.makeRequest(\"get\", `${this.entrypoint}/p/list${query}`);"),
                ["rawInput"]
            );
        });
    });

    it("interpolates only encoded path segments into request URLs", () => {
        const results = listTypeScriptFiles(API_DIRECTORY).map((absolute) => {
            const file = path.relative(API_DIRECTORY, absolute).split(path.sep).join("/");

            return { file, ...findUnsafeUrlParts(file, fs.readFileSync(absolute, "utf8")) };
        });

        assert.ok(
            results.reduce((total, { urlCount }) => total + urlCount, 0) > 100,
            "the guard must find the makeRequest calls it is meant to check"
        );
        assert.deepStrictEqual(
            results
                .filter(({ unsafe }) => unsafe.length > 0)
                .map(({ file, unsafe }) => ({ file, unsafe })),
            []
        );
    });
});
