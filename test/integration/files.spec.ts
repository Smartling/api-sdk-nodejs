import dotenv from "dotenv";
import assert from "assert";
import { SmartlingFilesApi } from "../../api/files/index";
import { SmartlingProjectsApi } from "../../api/projects/index";
import { SmartlingException } from "../../api/exception/index";
import { UploadFileParameters } from "../../api/files/params/upload-file-parameters";
import { FileType } from "../../api/files/params/file-type";
import { UploadStatus } from "../../api/files/params/upload-status";
import { UploadDto } from "../../api/files/dto/upload-dto";
import { logResponse } from "./helpers/log-response";
import { buildApi } from "./helpers/build-api";

dotenv.config();

const accountUid = process.env.SMARTLING_ACCOUNT_UID as string;
const userId = process.env.SMARTLING_USER_ID as string;
const userSecret = process.env.SMARTLING_USER_SECRET as string;
const hasCredentials = Boolean(accountUid && userId && userSecret);

function delay(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}

describe("SmartlingFilesApi uploads integration tests.", function integrationSuite() {
    this.timeout(240000);

    let filesApi: SmartlingFilesApi;
    let projectsApi: SmartlingProjectsApi;
    let projectId: string;
    let fileUri: string;
    let uploadUid: string;

    const suiteId = Date.now();
    const uploadFileUri = `api-sdk-nodejs-files-uploads-integration-test-${suiteId}.json`;

    before(function skipWithoutCredentials() {
        if (!hasCredentials) {
            // eslint-disable-next-line no-console
            console.log("Skipping Files uploads integration tests: set SMARTLING_ACCOUNT_UID, SMARTLING_USER_ID, SMARTLING_USER_SECRET in .env");
            this.skip();
        }

        filesApi = buildApi(SmartlingFilesApi);
        projectsApi = buildApi(SmartlingProjectsApi);
    });

    before(async () => {
        const projects = await projectsApi.listProjects(accountUid);

        logResponse("listProjects", projects);
        assert.ok(projects.items.length > 0, "Test account must have at least one project to run Files uploads integration tests");

        ({ projectId } = projects.items[0]);
    });

    after(async () => {
        if (fileUri) {
            await filesApi.deleteFile(projectId, fileUri);
        }
    });

    it("creates an upload", async () => {
        const upload = await filesApi.createUpload(
            projectId,
            new UploadFileParameters()
                .setFileUri(uploadFileUri)
                .setFileType(FileType.JSON)
                .setFileContent(JSON.stringify({
                    greeting: `Hello from the files uploads integration test ${suiteId}`
                }))
        );

        logResponse("createUpload", upload);

        // The file exists from now on, even if processing fails, so remember it for cleanup.
        fileUri = uploadFileUri;
        ({ uploadUid } = upload);

        assert.ok(uploadUid);
        assert.strictEqual(upload.status, undefined);
        assert.strictEqual(upload.file.fileUri, uploadFileUri);
        assert.strictEqual(upload.file.fileType, FileType.JSON);
    });

    it("gets the upload until it succeeds", async () => {
        let upload: UploadDto;

        // The file is parsed asynchronously; allow up to 3 minutes for a slow task queue.
        for (let attempt = 0; attempt < 90; attempt += 1) {
            // eslint-disable-next-line no-await-in-loop
            upload = await filesApi.getUpload(projectId, uploadUid);

            if (upload.status !== UploadStatus.IN_PROGRESS) {
                break;
            }

            // eslint-disable-next-line no-await-in-loop
            await delay(2000);
        }

        logResponse("getUpload", upload);

        assert.strictEqual(upload.uploadUid, uploadUid);
        assert.strictEqual(upload.status, UploadStatus.SUCCEEDED);
        assert.ok(upload.createdDate instanceof Date);
        assert.ok(upload.processedDate instanceof Date);
        assert.strictEqual(upload.error, undefined);
        assert.strictEqual(upload.file.fileUri, uploadFileUri);
        assert.strictEqual(upload.file.fileType, FileType.JSON);
    });

    it("rejects an unknown uploadUid", async () => {
        await assert.rejects(
            filesApi.getUpload(projectId, "nosuchupload"),
            (error: unknown) => {
                logResponse("getUpload (unknown uploadUid)", error);

                assert.ok(error instanceof SmartlingException);
                assert.strictEqual(error.getPayload().statusCode, 400);
                assert.match(String(error.getPayload().errorResponse), /upload\.not\.found/);

                return true;
            }
        );
    });
});
