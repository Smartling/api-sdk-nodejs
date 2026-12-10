import { SmartlingBaseApi, encodePathSegment } from "../base/index";
import { AccessTokenProvider } from "../auth/access-token-provider";
import { Logger } from "../logger";
import { TeamViewFilterParameters } from "./params/team-view-filter-parameters";
import { TeamViewItemDto } from "./dto/team-view-item-dto";
import { PeopleOffsetPageResponse } from "./dto/people-offset-page-response";

export class SmartlingPeopleApi extends SmartlingBaseApi {
    constructor(smartlingApiBaseUrl: string, authApi: AccessTokenProvider, logger: Logger) {
        super(logger);
        this.authApi = authApi;
        this.entrypoint = `${smartlingApiBaseUrl}/people-api/v3`;
    }

    async searchAccountUsers(
        accountUid: string,
        params: TeamViewFilterParameters = new TeamViewFilterParameters()
    ): Promise<PeopleOffsetPageResponse<TeamViewItemDto>> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/users`,
            JSON.stringify(params.export())
        );
    }
}
