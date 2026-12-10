import assert from "assert";
import fs from "fs";
import path from "path";

const API_DIRECTORY = path.resolve(__dirname, "../../api");
const URL_LITERAL_START = /^(\$\{this\.entrypoint\}|\$\{smartlingApiBaseUrl\}|\/)/;
// `query` is an already encoded query string and `resource` only ever receives string literals.
const SAFE_INTERPOLATION = /^(this\.entrypoint|smartlingApiBaseUrl|query|resource|encodePathSegment\([^)]*\))$/;

function listTypeScriptFiles(directory: string): string[] {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const entryPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            return listTypeScriptFiles(entryPath);
        }

        return entry.name.endsWith(".ts") ? [entryPath] : [];
    });
}

function findUnsafeInterpolations(source: string): string[] {
    return Array.from(source.matchAll(/`([^`]*)`/g))
        .map(([, literal]) => literal)
        .filter((literal) => URL_LITERAL_START.test(literal))
        .flatMap((literal) => Array.from(literal.matchAll(/\$\{([^}]*)\}/g)).map(([, expression]) => expression))
        .filter((expression) => !SAFE_INTERPOLATION.test(expression.trim()));
}

describe("Request path building", () => {
    it("recognises an interpolation that is not wrapped in encodePathSegment", () => {
        assert.deepStrictEqual(
            // eslint-disable-next-line no-template-curly-in-string
            findUnsafeInterpolations("`${this.entrypoint}/${id}/${encodePathSegment(x)}`"),
            ["id"]
        );
    });

    it("interpolates only encoded path segments into request URLs", () => {
        const unsafeByFile = listTypeScriptFiles(API_DIRECTORY)
            .map((file) => ({
                file: path.relative(API_DIRECTORY, file),
                unsafe: findUnsafeInterpolations(fs.readFileSync(file, "utf8"))
            }))
            .filter(({ unsafe }) => unsafe.length > 0);

        assert.deepStrictEqual(unsafeByFile, []);
    });
});
