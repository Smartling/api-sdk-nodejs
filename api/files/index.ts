import FormData from "form-data";
import { SmartlingBaseFileApi, encodePathSegment } from "../base";
import { AccessTokenProvider } from "../auth/access-token-provider";
import { Logger } from "../logger";
import { DownloadFileParameters } from "./params/download-file-parameters";
import { DownloadFileWithMetadataParameters } from "./params/download-file-with-metadata-parameters";
import { UploadFileParameters } from "./params/upload-file-parameters";
import { FileStatusForAllLocalesDto } from "./dto/file-status-for-all-locales-dto";
import { SmartlingListResponse } from "../http/smartling-list-response";
import { fixContentTypeHeaderCase, appendToFormData } from "../http/form-data-utils";
import { LastModifiedForLocale } from "./dto/last-modified-for-locale-dto";
import { UploadedFileDto } from "./dto/uploaded-file-dto";
import { UploadDto } from "./dto/upload-dto";
import { ImportFileParameters } from "./params/import-file-parameters";
import { ImportedFileDto } from "./dto/imported-file-dto";
import { FileStatusForProjectDto } from "./dto/file-status-for-project-dto";
import { DownloadFileAllTranslationsParameters } from "./params/download-file-all-translations-parameters";
import { RecentlyUploadedFilesParameters } from "./params/recently-uploaded-files";
import { DownloadMultipleFilesTranslationsParameters } from "./params/download-multiple-files-translations-parameters";
import { ResponseBodyType } from "../base/enum/response-body-type";
import { TranslatedFileDto } from "../dto/translated-file-dto";

export class SmartlingFilesApi extends SmartlingBaseFileApi {
    constructor(smartlingApiBaseUrl: string, authApi: AccessTokenProvider, logger: Logger) {
        super(logger);
        this.authApi = authApi;
        this.entrypoint = `${smartlingApiBaseUrl}/files-api/v2/projects`;
    }

    async getStatusForAllLocales(
        projectId: string, fileUri: string
    ): Promise<FileStatusForAllLocalesDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file/status`,
            { fileUri }
        );
    }

    async getLastModified(
        projectId: string, fileUri: string
    ): Promise<SmartlingListResponse<LastModifiedForLocale>> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file/last-modified`,
            { fileUri }
        );
    }

    async downloadFile(
        projectId: string,
        fileUri: string,
        locale: string,
        params: DownloadFileParameters,
        responseType: ResponseBodyType = ResponseBodyType.TEXT
    ): Promise<string> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(projectId)}/locales/${encodePathSegment(locale)}/file`,
            Object.assign(params.export(), { fileUri }),
            responseType
        );
    }

    async downloadFileWithMetadata(
        projectId: string,
        fileUri: string,
        locale: string,
        params: DownloadFileWithMetadataParameters
    ): Promise<TranslatedFileDto> {
        return await SmartlingBaseFileApi.downloadResponseToTranslatedFileDto(
            await this.makeRequest(
                "get",
                `${this.entrypoint}/${encodePathSegment(projectId)}/locales/${encodePathSegment(locale)}/file`,
                Object.assign(params.export(), { fileUri }),
                ResponseBodyType.RAW_RESPONSE
            )
        );
    }

    async downloadFileAllTranslations(
        projectId: string,
        fileUri: string,
        params: DownloadFileAllTranslationsParameters
    ): Promise<ArrayBuffer> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(projectId)}/locales/all/file/zip`,
            Object.assign(params.export(), { fileUri }),
            ResponseBodyType.ARRAY_BUFFER
        );
    }

    async deleteFile(projectId: string, fileUri: string): Promise<boolean> {
        const form = new FormData();

        form.append("fileUri", fileUri);

        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file/delete`,
            form,
            false,
            fixContentTypeHeaderCase(form)
        );
    }

    async renameFile(projectId: string, fileUri: string, newFileUri: string): Promise<boolean> {
        const form = new FormData();

        form.append("fileUri", fileUri);
        form.append("newFileUri", newFileUri);

        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file/rename`,
            form,
            false,
            fixContentTypeHeaderCase(form)
        );
    }

    async uploadFile(
        projectId: string, parameters: UploadFileParameters
    ): Promise<UploadedFileDto> {
        const formData = new FormData();
        const exported = parameters.export();
        Object.keys(exported).forEach((key) => {
            appendToFormData(formData, key, exported[key]);
        });

        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file`,
            formData,
            false,
            fixContentTypeHeaderCase(formData)
        );
    }

    /**
     *  Uploads a file asynchronously: takes the same parameters as uploadFile and answers
     *  before the file is processed. Poll getUpload with the returned uploadUid until the
     *  status is not IN_PROGRESS. For a PDF the returned file is the converted ".docx" file.
     *  @returns uploadUid and the file; status is not set.
     */
    async createUpload(
        projectId: string, parameters: UploadFileParameters
    ): Promise<UploadDto> {
        const formData = new FormData();
        const exported = parameters.export();
        Object.keys(exported).forEach((key) => {
            appendToFormData(formData, key, exported[key]);
        });

        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file/uploads`,
            formData,
            false,
            fixContentTypeHeaderCase(formData)
        );
    }

    /**
     *  Returns the state of an upload started by createUpload. An unknown, expired or
     *  inaccessible uploadUid fails with a 400 VALIDATION_ERROR, key "upload.not.found".
     */
    async getUpload(projectId: string, uploadUid: string): Promise<UploadDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(projectId)}/file/uploads/${encodePathSegment(uploadUid)}`
        );
    }

    async importFile(
        projectId: string,
        locale: string,
        parameters: ImportFileParameters
    ): Promise<ImportedFileDto> {
        const formData = new FormData();
        const exported = parameters.export();
        Object.keys(exported).forEach((key) => {
            appendToFormData(formData, key, exported[key]);
        });

        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(projectId)}/locales/${encodePathSegment(locale)}/file/import`,
            formData,
            false,
            fixContentTypeHeaderCase(formData)
        );
    }

    async getRecentlyUploadedFiles(
        projectId: string,
        params: RecentlyUploadedFilesParameters
    ): Promise<SmartlingListResponse<FileStatusForProjectDto>> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/${encodePathSegment(projectId)}/files/list`,
            params.export()
        );
    }

    /**
     *  Downloads multiple files translations as a ZIP archive.
     *  @returns ArrayBuffer for zip archive with translated files,
     *              if files found for the given file filter;
     *           null, if no files found for the given file filter.
     */
    async downloadMultipleFilesTranslations(
        projectId: string,
        params: DownloadMultipleFilesTranslationsParameters
    ): Promise<ArrayBuffer | null> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/${encodePathSegment(projectId)}/files/zip`,
            JSON.stringify(params.export()),
            ResponseBodyType.ARRAY_BUFFER
        );
    }
}
