import { BaseParameters } from "../../parameters/index";

export class RemoveStringsFromJobParameters extends BaseParameters {
    setHashcodes(hashcodes: string[]): RemoveStringsFromJobParameters {
        this.set("hashcodes", hashcodes);
        return this;
    }

    setLocaleIds(localeIds: string[]): RemoveStringsFromJobParameters {
        this.set("localeIds", localeIds);
        return this;
    }
}
