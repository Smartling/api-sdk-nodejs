import FormData from "form-data";
import { appendToFormData } from "../http/form-data-utils";
import { SmartlingBaseFileApi, encodePathSegment } from "../base";
import { AccessTokenProvider } from "../auth/access-token-provider";
import { Logger } from "../logger";
import { SmartlingException } from "../exception/index";
import { ResponseBodyType } from "../base/enum/response-body-type";
import { TranslatedFileDto } from "../dto/translated-file-dto";
import { ImportTmxFileParameters } from "./params/import-tmx-file-parameters";
import { TmxImportSummaryDto } from "./dto/tmx-import-summary-dto";
import { CreateStringSearchFilterParameters } from "./params/create-string-search-filter-parameters";
import { CreateStringSearchResultDto } from "./dto/create-string-search-result-dto";
import { BulkExportTmStringsParameters } from "./params/bulk-export-tm-strings-parameters";
import { AsyncActionResultDto } from "./dto/async-action-result-dto";
import { StringsExportAsyncActionResultDto } from "./dto/strings-export-async-action-result-dto";
import { CreateTmParameters } from "./params/create-tm-parameters";
import { UpdateTmParameters } from "./params/update-tm-parameters";
import { SearchTmsParameters } from "./params/search-tms-parameters";
import { TmDto } from "./dto/tm-dto";

const TM_FIELDS = `
    tmUid
    name
    description
    sourceLocaleId
    sourceLocale {
        localeId
        localeDescription
        rtlLanguage
        wordSpacing
    }
    creator {
        userUid
        name
    }
    created
    lastModifier {
        userUid
        name
    }
    lastModified
    localeSummary {
        translationLocaleId
        translationLocale {
            localeId
            localeDescription
            rtlLanguage
            wordSpacing
        }
        stringCount
        wordCount
    }
    translationQuality
    managedWordsEnabled
`;

const CREATE_TM_QUERY = `
    mutation createTm($createTm: CreateTm!) {
        createTm(createTm: $createTm) {
            ${TM_FIELDS}
        }
    }
`;

const UPDATE_TM_QUERY = `
    mutation updateTm($updateTm: UpdateTm!) {
        updateTm(updateTm: $updateTm) {
            ${TM_FIELDS}
        }
    }
`;

const DELETE_TM_QUERY = `
    mutation deleteTm($deleteTm: DeleteTm!) {
        deleteTm(deleteTm: $deleteTm) {
            ${TM_FIELDS}
        }
    }
`;

const GET_TM_QUERY = `
    query tm($tmUid: ID!) {
        tm(tmUid: $tmUid) {
            ${TM_FIELDS}
        }
    }
`;

const SEARCH_TMS_QUERY = `
    query searchTms($searchTmFilter: SearchTmFilter!) {
        searchTms(searchTmFilter: $searchTmFilter) {
            ${TM_FIELDS}
        }
    }
`;

const CREATE_STRING_SEARCH_QUERY = `
    mutation createStringSearch($createStringSearchFilter: CreateStringSearchFilter!) {
        createStringSearch(createStringSearchFilter: $createStringSearchFilter) {
            searchUid
            stringCount
            wordCount
            duplicateStrings {
                duplicateKey
                count
                srcText
                srcLocale
                translationLocale
            }
            duplicateSearch
            actionUid
            offlineReportUid
        }
    }
`;

const BULK_EXPORT_TM_STRINGS_QUERY = `
    mutation bulkExportTmStrings($bulkExportTmStrings: BulkExportTmStrings!) {
        bulkExportTmStrings(bulkExportTmStrings: $bulkExportTmStrings) {
            actionUid
            totalCount
            processedCount
            errorCount
            executionComplete
            actionStatus
        }
    }
`;

const BULK_EXPORT_TM_STRINGS_STATUS_QUERY = `
    query bulkExportTmStringsStatus($actionUid: ID!) {
        bulkExportTmStringsStatus(actionUid: $actionUid) {
            actionUid
            totalCount
            processedCount
            errorCount
            executionComplete
            tmxDownloadKey
            expired
            actionStatus
        }
    }
`;

export class SmartlingTranslationMemoryApi extends SmartlingBaseFileApi {
    constructor(smartlingApiBaseUrl: string, authApi: AccessTokenProvider, logger: Logger) {
        super(logger);
        this.authApi = authApi;
        this.entrypoint = smartlingApiBaseUrl;
    }

    /* eslint-disable-next-line class-methods-use-this */
    alterRequestData(uri: string, opts: Record<string, unknown>): Record<string, unknown> {
        // Guard against re-converting an already-built FormData body: makeRequest() calls
        // alterRequestData() again on a 401 retry, reusing the same opts object.
        if (!(opts.body instanceof FormData)
            && uri.match(/tm-tmx-api\/v2\/accounts\/.*\/tmx\/file$/g)) {
            const formData = new FormData();

            Object.keys(opts.body).forEach((key) => {
                if (key === "file" && Buffer.isBuffer(opts.body[key])) {
                    appendToFormData(formData, key, opts.body[key], {
                        filename: (opts.body as Record<string, string>).fileUri
                    });
                } else {
                    appendToFormData(formData, key, opts.body[key]);
                }
            });

            opts.headers["Content-Type"] = formData.getHeaders()["content-type"];
            opts.body = formData;
        }

        return opts;
    }

    // A 401-triggered retry is not guaranteed byte-safe for a streamed upload
    // (setFileFromLocalFilePath/setFileContent): the underlying Node stream is a one-shot
    // resource, so if it was already partially or fully read by the first attempt, the retried
    // request can go out empty or truncated. The underlying one-shot-stream problem is shared by
    // every alterRequestData-based upload in this SDK (api/job-batches, api/context), not
    // something specific to this method; use setFileContentFromBuffer for a retry-safe upload
    // here (a Buffer can be re-read, and this file's alterRequestData guards against reusing an
    // already-built FormData on retry, as does api/context's). job-batches still lacks that
    // FormData guard, so a buffer alone would not make its uploads retry-safe too.
    async importTmxFile(
        accountUid: string, params: ImportTmxFileParameters
    ): Promise<TmxImportSummaryDto> {
        const result: TmxImportSummaryDto = await this.makeRequest(
            "post",
            `${this.entrypoint}/tm-tmx-api/v2/accounts/${encodePathSegment(accountUid)}/tmx/file`,
            params.export()
        );

        if (result.translationMemoryImportErrors?.length || result.parsingErrors?.length) {
            this.logger.warn(`importTmxFile completed with partial errors: ${JSON.stringify({
                translationMemoryImportErrors: result.translationMemoryImportErrors,
                parsingErrors: result.parsingErrors
            })}`);
        }

        return result;
    }

    async downloadTmxFile(accountUid: string, tmxFileKey: string): Promise<TranslatedFileDto> {
        // tmxFileKey is base64 and may contain "/", so it must not go through encodePathSegment
        if (tmxFileKey === "" || tmxFileKey === "." || tmxFileKey === "..") {
            throw new SmartlingException("Invalid TMX file key: value is empty or a dot segment");
        }

        const encodedTmxFileKey = encodeURIComponent(tmxFileKey);

        return await SmartlingBaseFileApi.downloadResponseToTranslatedFileDto(
            await this.makeRequest(
                "get",
                `${this.entrypoint}/tm-tmx-api/v2/accounts/${encodePathSegment(accountUid)}/tmx/file/${encodedTmxFileKey}`,
                null,
                ResponseBodyType.RAW_RESPONSE
            )
        );
    }

    async createStringSearch(
        accountUid: string, filter: CreateStringSearchFilterParameters
    ): Promise<CreateStringSearchResultDto | null> {
        return await this.executeGraphQl(
            accountUid,
            CREATE_STRING_SEARCH_QUERY,
            { createStringSearchFilter: filter.export() },
            "createStringSearch"
        );
    }

    async bulkExportTmStrings(
        accountUid: string, params: BulkExportTmStringsParameters
    ): Promise<AsyncActionResultDto | null> {
        return await this.executeGraphQl(
            accountUid,
            BULK_EXPORT_TM_STRINGS_QUERY,
            { bulkExportTmStrings: params.export() },
            "bulkExportTmStrings"
        );
    }

    async getBulkExportTmStringsStatus(
        accountUid: string, actionUid: string
    ): Promise<StringsExportAsyncActionResultDto | null> {
        return await this.executeGraphQl(
            accountUid,
            BULK_EXPORT_TM_STRINGS_STATUS_QUERY,
            { actionUid },
            "bulkExportTmStringsStatus"
        );
    }

    async createTm(accountUid: string, params: CreateTmParameters): Promise<TmDto | null> {
        return await this.executeGraphQl(
            accountUid,
            CREATE_TM_QUERY,
            { createTm: params.export() },
            "createTm"
        );
    }

    async updateTm(accountUid: string, params: UpdateTmParameters): Promise<TmDto | null> {
        return await this.executeGraphQl(
            accountUid,
            UPDATE_TM_QUERY,
            { updateTm: params.export() },
            "updateTm"
        );
    }

    // deleteTm isn't documented on the public GraphQL reference site, but it exists in the real
    // backend schema (tmm.graphqls) with the same non-internal-only doc comment as
    // createTm/updateTm ("Deletes a translation memory"), so it's included here per
    // source-code-wins reconciliation.
    async deleteTm(accountUid: string, tmUid: string): Promise<TmDto | null> {
        return await this.executeGraphQl(
            accountUid,
            DELETE_TM_QUERY,
            { deleteTm: { tmUid } },
            "deleteTm"
        );
    }

    async getTm(accountUid: string, tmUid: string): Promise<TmDto | null> {
        return await this.executeGraphQl(
            accountUid,
            GET_TM_QUERY,
            { tmUid },
            "tm"
        );
    }

    // Array<TmDto | null> (not Array<TmDto>): the real schema's searchTms(...): [TM] has no "!"
    // on the inner TM, so an individual list entry is nullable too, not just the list itself.
    async searchTms(
        accountUid: string, params: SearchTmsParameters
    ): Promise<Array<TmDto | null> | null> {
        return await this.executeGraphQl(
            accountUid,
            SEARCH_TMS_QUERY,
            { searchTmFilter: params.export() },
            "searchTms"
        );
    }

    // makeRequest()'s own JSON handling assumes the REST envelope shape ({response: {data}}) and
    // unwraps it automatically - a GraphQL response's {data, errors} envelope doesn't match that,
    // so this method requests the raw Response via ResponseBodyType.RAW_RESPONSE and parses the
    // GraphQL envelope itself instead, mirroring makeRequest's own error-handling shape as closely
    // as the different envelope allows.
    private async executeGraphQl<T>(
        accountUid: string,
        query: string,
        variables: Record<string, unknown>,
        operationName: string
    ): Promise<T | null> {
        const response: Response = await this.makeRequest(
            "post",
            `${this.entrypoint}/tm-graphql-api/v2/accounts/${encodePathSegment(accountUid)}/graphql`,
            JSON.stringify({ query, variables }),
            ResponseBodyType.RAW_RESPONSE
        );

        const requestId = response.headers.get("x-sl-requestid");
        let textResponse: string;
        let jsonResponse: { data?: Record<string, unknown>; errors?: Array<unknown> };

        try {
            textResponse = await response.text();

            // The date reviver only matches these bare key names, not a path - harmless today
            // since no nested field in this domain's DTOs shares them, but worth keeping in mind
            // if a future field reuses "created"/"lastModified" for a non-Date value.
            const parsed = JSON.parse(textResponse, (key, value) => {
                if ((key === "created" || key === "lastModified") && value) {
                    return new Date(value);
                }

                return value;
            });

            if (!parsed || typeof parsed !== "object") {
                throw new SmartlingException(
                    `GraphQL response for operation "${operationName}" is not a JSON object`,
                    { statusCode: response.status, errorResponse: textResponse, requestId }
                );
            }

            jsonResponse = parsed;
        } catch (e) {
            if (e instanceof SmartlingException) {
                throw e;
            }

            this.logger.error(`Couldn't parse GraphQL response json: ${e.toString()}`);

            throw new SmartlingException("Couldn't parse GraphQL response json", {
                statusCode: response.status,
                errorResponse: textResponse,
                requestId
            }, e);
        }

        // tmxDownloadKey is a bearer-style download token - redact it everywhere this response
        // gets surfaced (the debug log below, and the error payload further down), not just one
        // of the two.
        const redactTmxDownloadKey = (key: string, value: unknown): unknown => (
            key === "tmxDownloadKey" && value ? "[REDACTED]" : value
        );
        const redactedJsonResponse = JSON.parse(JSON.stringify(jsonResponse, redactTmxDownloadKey));

        this.logger.debug(
            `Received GraphQL response for operation "${operationName}": ${JSON.stringify(redactedJsonResponse)}`
        );

        if (jsonResponse.errors && !Array.isArray(jsonResponse.errors)) {
            this.logger.warn(`GraphQL response for operation "${operationName}" has an unexpected "errors" shape: ${JSON.stringify(jsonResponse.errors)}`);
        } else if (Array.isArray(jsonResponse.errors) && jsonResponse.errors.length > 0) {
            const firstMessage = (jsonResponse.errors[0] as { message?: string })?.message;
            const suffix = firstMessage ? `: ${firstMessage}` : "";

            throw new SmartlingException(
                `GraphQL request for operation "${operationName}" failed${suffix}`,
                {
                    errors: jsonResponse.errors,
                    // Partial data can still be present alongside errors (a nested field-level
                    // resolver error doesn't necessarily mean the mutation's side effect - e.g.
                    // a TM actually being created - didn't happen), so surface it for recovery
                    // rather than discarding it. Redacted the same as the debug log above.
                    data: redactedJsonResponse.data,
                    statusCode: response.status,
                    requestId
                }
            );
        }

        if (!jsonResponse.data || !(operationName in jsonResponse.data)) {
            throw new SmartlingException(
                `GraphQL response for operation "${operationName}" is missing the expected field`,
                { response: redactedJsonResponse, statusCode: response.status, requestId }
            );
        }

        // The operation's result is itself nullable per the real GraphQL schema (none of this
        // domain's Mutation/Query root fields are declared non-null) - a present-but-null value
        // is a legitimate result, not a malformed response, so it's returned as-is rather than
        // thrown. Only a genuinely absent key (checked above) is treated as malformed.
        return jsonResponse.data[operationName] as T | null;
    }
}
