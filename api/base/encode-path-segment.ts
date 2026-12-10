import { SmartlingException } from "../exception/index";

// eslint-disable-next-line no-control-regex
const FORBIDDEN_CHARACTERS = /[/\\?#;%\u0000-\u001f\u007f]/;

function reject(reason: string): never {
    throw new SmartlingException(`Invalid path segment: ${reason}`, { reason });
}

/**
 * Validates and encodes a value that is placed into a request path as exactly one segment.
 *
 * Throws {@link SmartlingException} instead of encoding when the value could change the shape of
 * the path or be decoded into something else further along the way:
 * - anything but a string or a finite number, and empty strings;
 * - the dot segments `.` and `..`;
 * - `/`, `\`, `?`, `#`, `;`, control characters and `%`.
 *
 * `%` is rejected rather than encoded as `%25` so that a value that is already percent-encoded
 * is never silently encoded twice: pass the raw value and let this function encode it.
 *
 * For path segments only: values that can contain `/` (such as `fileUri`) belong in the query
 * string or body.
 */
export function encodePathSegment(value: string | number): string {
    if (typeof value !== "string" && typeof value !== "number") {
        return reject("value must be a string or a number");
    }

    if (typeof value === "number" && !Number.isFinite(value)) {
        return reject("value is not a finite number");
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
