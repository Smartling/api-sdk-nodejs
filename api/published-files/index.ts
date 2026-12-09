import { SmartlingBaseApi, encodePathSegment } from "../base/index";
import { AccessTokenProvider } from "../auth/access-token-provider";
import { Logger } from "../logger";
import { RecentlyPublishedFilesParameters } from "./params/recently-published-files-parameters";
import { PublishedFileDto } from "./dto/published-file-dto";
import { SmartlingListResponse } from "../http/smartling-list-response";

export class SmartlingPublishedFilesApi extends SmartlingBaseApi {
    constructor(smartlingApiBaseUrl: string, authApi: AccessTokenProvider, logger: Logger) {
        super(logger);

        this.authApi = authApi;
        this.entrypoint = `${smartlingApiBaseUrl}/published-files-api/v2`;
    }

    public async getRecentlyPublishedFiles(
        projectUid: string, params: RecentlyPublishedFilesParameters
    ): Promise<SmartlingListResponse<PublishedFileDto>> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/projects/${encodePathSegment(projectUid)}/files/list/recently-published`,
            params.export()
        );
    }
}
