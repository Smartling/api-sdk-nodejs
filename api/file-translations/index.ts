import FormData from "form-data";
import { SmartlingBaseFileApi, encodePathSegment } from "../base";
import { AccessTokenProvider } from "../auth/access-token-provider";
import { Logger } from "../logger";
import { FtsUploadedFileDto } from "./dto/fts-uploaded-file-dto";
import { FtsUploadFileParameters } from "./params/fts-upload-file-parameters";
import { TranslationDto } from "./dto/translation-dto";
import { TranslateFileParameters } from "./params/translate-file-parameters";
import { TranslationStatusDto } from "./dto/translation-status-dto";
import { LanguageDetectionDto } from "./dto/language-detection-dto";
import { LanguageDetectionStatusDto } from "./dto/language-detection-status-dto";
import { TranslatedFileDto } from "../dto/translated-file-dto";
import { ResponseBodyType } from "../base/enum/response-body-type";
import { LanguageDetectionParameters } from "./params/language-detection-parameters";
import { fixContentTypeHeaderCase } from "../http/form-data-utils";

export class SmartlingFileTranslationsApi extends SmartlingBaseFileApi {
    constructor(smartlingApiBaseUrl: string, authApi: AccessTokenProvider, logger: Logger) {
        super(logger);
        this.authApi = authApi;
        this.entrypoint = `${smartlingApiBaseUrl}/file-translations-api/v2/accounts`;
    }

    async uploadFile(
        accountUid: string, parameters: FtsUploadFileParameters
    ): Promise<FtsUploadedFileDto> {
        const formData = new FormData();
        const exported = parameters.export();

        const fileOptions: Record<string, unknown> = {};
        if (exported.fileName) {
            fileOptions.filename = exported.fileName;
        }
        if (exported.contentType) {
            fileOptions.contentType = exported.contentType;
        }

        formData.append("file", exported.file, fileOptions);
        formData.append("request", JSON.stringify(exported.request), {
            contentType: "application/json"
        });

        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files`,
            formData,
            false,
            fixContentTypeHeaderCase(formData)
        );
    }

    async translateFile(
        accountUid: string, fileUid: string, params: TranslateFileParameters
    ): Promise<TranslationDto> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt`,
            JSON.stringify(params.export())
        );
    }

    async getTranslationProgress(
        accountUid: string, fileUid: string, mtUid: string
    ): Promise<TranslationStatusDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt/${encodePathSegment(mtUid)}/status`
        );
    }

    async downloadTranslatedFile(
        accountUid: string, fileUid: string, mtUid: string, localeId: string
    ): Promise<string> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt/${encodePathSegment(mtUid)}/locales/${encodePathSegment(localeId)}/file`,
            null,
            true
        );
    }

    async downloadTranslatedFileWithMetadata(
        accountUid: string, fileUid: string, mtUid: string, localeId: string
    ): Promise<TranslatedFileDto> {
        return await SmartlingBaseFileApi.downloadResponseToTranslatedFileDto(
            await this.makeRequest(
                "get",
                `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt/${encodePathSegment(mtUid)}/locales/${encodePathSegment(localeId)}/file`,
                null,
                ResponseBodyType.RAW_RESPONSE
            )
        );
    }

    async downloadTranslatedFiles(
        accountUid: string, fileUid: string, mtUid: string
    ): Promise<ArrayBuffer> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt/${encodePathSegment(mtUid)}/locales/all/file/zip`,
            null,
            ResponseBodyType.ARRAY_BUFFER
        );
    }

    async downloadTranslatedFilesWithMetadata(
        accountUid: string, fileUid: string, mtUid: string
    ): Promise<TranslatedFileDto> {
        return await SmartlingBaseFileApi.downloadResponseToTranslatedFileDto(
            await this.makeRequest(
                "get",
                `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt/${encodePathSegment(mtUid)}/locales/all/file/zip`,
                null,
                ResponseBodyType.RAW_RESPONSE
            )
        );
    }

    async cancelFileTranslation(
        accountUid: string, fileUid: string, mtUid: string
    ): Promise<void> {
        await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/mt/${encodePathSegment(mtUid)}/cancel`
        );
    }

    async detectFileLanguage(
        accountUid: string, fileUid: string, params?: LanguageDetectionParameters
    ): Promise<LanguageDetectionDto> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/language-detection`,
            JSON.stringify(params?.export())
        );
    }

    async getLanguageDetectionProgress(
        accountUid: string, fileUid: string, languageDetectionUid: string
    ): Promise<LanguageDetectionStatusDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(accountUid)}/files/${encodePathSegment(fileUid)}/language-detection/${encodePathSegment(languageDetectionUid)}/status`
        );
    }
}
