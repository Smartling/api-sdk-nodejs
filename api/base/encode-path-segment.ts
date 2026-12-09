import { SmartlingException } from "../exception/index";

// eslint-disable-next-line no-control-regex
const FORBIDDEN_CHARACTERS = /[/\\?#;%\u0000-\u001f\u007f]/;

function reject(reason: string): never {
    throw new SmartlingException(`Invalid path segment: ${reason}`, { reason });
}

/**
 * Validates and encodes a value that is placed into a request path as exactly one segment.
 * For path segments only: values that can contain `/` (such as `fileUri`) belong in the query
 * string or body.
 */
export function encodePathSegment(value: string | number): string {
    if (typeof value !== "string" && typeof value !== "number") {
        return reject("value must be a string or a number");
    }

    const segment = String(value);

    if (segment === "") {
        return reject("value is empty");
    }
    if (segment === "." || segment === "..") {
        return reject("value is a dot segment");
    }
    if (FORBIDDEN_CHARACTERS.test(segment)) {
        return reject("value contains a character that is not allowed in a path segment");
    }

    try {
        return encodeURIComponent(segment);
    } catch (e) {
        return reject("value cannot be encoded");
    }
}
