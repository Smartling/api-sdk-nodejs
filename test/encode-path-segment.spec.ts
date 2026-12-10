import assert from "assert";
import { encodePathSegment, SmartlingException } from "../index";
import { REJECTED_PATH_SEGMENTS, ACCEPTED_PATH_SEGMENTS } from "./path-segment-cases";

describe("encodePathSegment", () => {
    REJECTED_PATH_SEGMENTS.forEach((value) => {
        it(`rejects ${JSON.stringify(value)}`, () => {
            assert.throws(() => encodePathSegment(value as string), SmartlingException);
        });
    });

    ACCEPTED_PATH_SEGMENTS.forEach(([value, encoded]) => {
        it(`encodes ${JSON.stringify(value)} as ${encoded}`, () => {
            assert.strictEqual(encodePathSegment(value), encoded);
        });
    });
});
