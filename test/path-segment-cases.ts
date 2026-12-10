export const REJECTED_PATH_SEGMENTS: unknown[] = [
    "", ".", "..", "a/b", "../x", "a\\b", "a?b", "a#b", "a;b", "..;", "a%2Fb", "%2e%2e", ".%2e", "100%",
    "a\u0000b", "a\u001fb", "a\u007fb", "\uD800", null, undefined, { id: "x" }, true, NaN, Infinity, -Infinity
];

export const ACCEPTED_PATH_SEGMENTS: Array<[string | number, string]> = [
    ["abc123XYZ", "abc123XYZ"], ["fr-FR", "fr-FR"], ["a b", "a%20b"], ["a+b=c", "a%2Bb%3Dc"],
    ["urn:x", "urn%3Ax"], ["a.b", "a.b"], ["...", "..."], [42, "42"],
    ["\u00fc", "%C3%BC"], [" a", "%20a"], ["a ", "a%20"]
];
