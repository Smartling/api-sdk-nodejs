import * as fs from "fs";
import sinon from "sinon";
import assert from "assert";
import { SmartlingException } from "../api/exception/index";
import { REJECTED_PATH_SEGMENTS } from "./path-segment-cases";
import { authMock, loggerMock, responseMock } from "./mock";
import { SmartlingJobBatchesApi } from "../api/job-batches";
import { SmartlingAuthApi } from "../api/auth";
import { CreateBatchParameters } from "../api/job-batches/params/create-batch-parameters";
import { UploadBatchFileParameters } from "../api/job-batches/params/upload-batch-file-parameters";
import { FileType } from "../api/files/params/file-type";
import { CancelBatchFileParameters } from "../api/job-batches/params/cancel-batch-file-parameters";
import { RegisterBatchFileParameters } from "../api/job-batches/params/register-batch-file-parameters";
import { streamToString } from "./stream-to-string";
import { ListBatchesParameters } from "../api/job-batches/params/list-batches-parameters";
import { Order } from "../api/parameters/order";
import { BatchStatus } from "../api/job-batches/params/batch-status";
import { JobBatchesParameters } from "../api/job-batches/params/job-batches-parameters";
import { JobBatchesParametersMode } from "../api/job-batches/dto/job-batches-parameters-mode";
import { JobBatchesParametersSalt } from "../api/job-batches/dto/job-batches-parameters-salt";

describe("SmartlingJobBatchesAPI class tests.", () => {
    const projectId = "testProjectId";
    const jobUid = "testJobUid";
    const batchUid = "testBatchUid";
    let jobBatchesApi;
    let jobBatchesApiFetchStub;
    let jobServiceApiUaStub;
    let responseMockJsonStub;

    beforeEach(() => {
        jobBatchesApi = new SmartlingJobBatchesApi("https://test.com", authMock as unknown as SmartlingAuthApi, loggerMock);
        jobBatchesApiFetchStub = sinon.stub(jobBatchesApi, "fetch");
        jobServiceApiUaStub = sinon.stub(jobBatchesApi, "ua");
        responseMockJsonStub = sinon.stub(responseMock, "json");

        jobServiceApiUaStub.returns("test_user_agent");
        jobBatchesApiFetchStub.returns(responseMock);
        responseMockJsonStub.returns({
            response: {}
        });
    });

    afterEach(() => {
        jobBatchesApiFetchStub.restore();
        responseMockJsonStub.restore();
        jobServiceApiUaStub.restore();
    });

    describe("Methods", () => {
        it("Create batch", async () => {
            const params = new CreateBatchParameters();

            params
                .setTranslationJobUid(jobUid)
                .setAuthorize(true)
                .setRushJob(true)
                .addFileUri("test_file_uri_1")
                .addFileUri("test_file_uri_2")
                .addLocaleWorkflow({
                    targetLocaleId: "fr",
                    workflowUid: "wf1",
                    contentAssignments: [
                        { workflowStepUid: "step1", userUids: ["user1"] }
                    ],
                    translationJobWorkflowStepDueDates: [
                        { workflowStepUid: "step1", dueDate: "2026-12-31T23:59:59Z" }
                    ]
                })
                .addLocaleWorkflow({
                    targetLocaleId: "de",
                    workflowUid: "wf2"
                });

            await jobBatchesApi.createBatch(projectId, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);
            sinon.assert.calledWithExactly(
                jobBatchesApiFetchStub,
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches`,
                {
                    body: "{\"fileUris\":[\"test_file_uri_1\",\"test_file_uri_2\"],\"localeWorkflows\":[{\"targetLocaleId\":\"fr\",\"workflowUid\":\"wf1\",\"contentAssignments\":[{\"workflowStepUid\":\"step1\",\"userUids\":[\"user1\"]}],\"translationJobWorkflowStepDueDates\":[{\"workflowStepUid\":\"step1\",\"dueDate\":\"2026-12-31T23:59:59Z\"}]},{\"targetLocaleId\":\"de\",\"workflowUid\":\"wf2\"}],\"translationJobUid\":\"testJobUid\",\"authorize\":true,\"rushJob\":true}",
                    headers: {
                        Authorization: "test_token_type test_access_token",
                        "Content-Type": "application/json",
                        "User-Agent": "test_user_agent"
                    },
                    method: "post"
                }
            );
        });

        it("Cancel batch file action", async () => {
            const params = new CancelBatchFileParameters();

            params
                .setFileUri("test_file_uri");

            await jobBatchesApi.cancelBatchFile(projectId, batchUid, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);
            sinon.assert.calledWithExactly(
                jobBatchesApiFetchStub,
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches/${batchUid}`,
                {
                    body: "{\"action\":\"CANCEL_FILE\",\"fileUri\":\"test_file_uri\"}",
                    headers: {
                        Authorization: "test_token_type test_access_token",
                        "Content-Type": "application/json",
                        "User-Agent": "test_user_agent"
                    },
                    method: "put"
                }
            );
        });

        it("should call api when creating job", async () => {
            await jobBatchesApi.createJob(
                projectId,
                "jobNameTemplate",
                new JobBatchesParameters()
                    .setDescription("testDescription")
                    .setMode(JobBatchesParametersMode.CREATE_NEW)
                    .setSalt(JobBatchesParametersSalt.RANDOM_ALPHANUMERIC)
                    .setTargetLocaleIds(["locale1", "locale2"])
                    .setTimeZoneName("testTimeZoneName")
            );

            sinon.assert.calledOnce(jobBatchesApiFetchStub);
            sinon.assert.calledWithExactly(
                jobBatchesApiFetchStub,
                `https://test.com/job-batches-api/v2/projects/${projectId}/jobs`,
                {
                    method: "post",
                    headers: {
                        Authorization: "test_token_type test_access_token",
                        "Content-Type": "application/json",
                        "User-Agent": "test_user_agent"
                    },
                    body: "{\"description\":\"testDescription\",\"mode\":\"CREATE_NEW\",\"salt\":\"RANDOM_ALPHANUMERIC\",\"targetLocaleIds\":[\"locale1\",\"locale2\"],\"timeZoneName\":\"testTimeZoneName\",\"nameTemplate\":\"jobNameTemplate\"}"
                }
            );
        });

        it("Register batch file action", async () => {
            const params = new RegisterBatchFileParameters();

            params
                .setFileUri("test_file_uri");

            await jobBatchesApi.registerBatchFile(projectId, batchUid, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);
            sinon.assert.calledWithExactly(
                jobBatchesApiFetchStub,
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches/${batchUid}`,
                {
                    body: "{\"action\":\"REGISTER_FILE\",\"fileUri\":\"test_file_uri\"}",
                    headers: {
                        Authorization: "test_token_type test_access_token",
                        "Content-Type": "application/json",
                        "User-Agent": "test_user_agent"
                    },
                    method: "put"
                }
            );
        });

        it("Upload batch file: from disk", async () => {
            const params = new UploadBatchFileParameters();

            params
                .setFileFromLocalFilePath("./test/data/file.xml")
                .setFileUri("test-file-uri")
                .setFileType(FileType.XML)
                .setDirective("foo", "bar")
                .setLocalesToApprove(["fr-FR", "de-DE"])
                .setCallbackUrl("testCallbackUrl")
                .setClientLibId("clientLibId", "clientLibVersion");

            await jobBatchesApi.uploadBatchFile(projectId, batchUid, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[0],
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches/${batchUid}/file`
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].method,
                "post"
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].headers.Authorization,
                "test_token_type test_access_token"
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].headers["User-Agent"],
                "test_user_agent"
            );

            assert.equal(
                // eslint-disable-next-line no-underscore-dangle
                await streamToString(jobBatchesApiFetchStub.getCall(0).args[1].body._streams[1]),
                fs.readFileSync(
                    fs.realpathSync("./test/data/file.xml"),
                    "utf8"
                )
            );
        });

        it("Upload batch file: as string", async () => {
            const params = new UploadBatchFileParameters();

            params
                .setFileContent(fs.readFileSync(
                    fs.realpathSync("./test/data/file.xml"),
                    "utf8"
                ))
                .setFileUri("test-file-uri")
                .setFileType(FileType.XML)
                .setDirective("foo", "bar")
                .setLocalesToApprove(["fr-FR", "de-DE"])
                .setCallbackUrl("testCallbackUrl")
                .setClientLibId("clientLibId", "clientLibVersion");

            await jobBatchesApi.uploadBatchFile(projectId, batchUid, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[0],
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches/${batchUid}/file`
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].method,
                "post"
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].headers.Authorization,
                "test_token_type test_access_token"
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].headers["User-Agent"],
                "test_user_agent"
            );

            assert.equal(
                // eslint-disable-next-line no-underscore-dangle
                await streamToString(jobBatchesApiFetchStub.getCall(0).args[1].body._streams[1]),
                fs.readFileSync(
                    fs.realpathSync("./test/data/file.xml"),
                    "utf8"
                )
            );
        });

        it("Upload batch file: from buffer", async () => {
            const params = new UploadBatchFileParameters();

            params
                .setFileContentFromBuffer(fs.readFileSync(
                    fs.realpathSync("./test/data/file.xml")
                ))
                .setFileUri("test-file-uri")
                .setFileType(FileType.XML)
                .setDirective("foo", "bar")
                .setLocalesToApprove(["fr-FR", "de-DE"])
                .setCallbackUrl("testCallbackUrl")
                .setClientLibId("clientLibId", "clientLibVersion");

            await jobBatchesApi.uploadBatchFile(projectId, batchUid, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[0],
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches/${batchUid}/file`
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].method,
                "post"
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].headers.Authorization,
                "test_token_type test_access_token"
            );

            assert.equal(
                jobBatchesApiFetchStub.getCall(0).args[1].headers["User-Agent"],
                "test_user_agent"
            );

            const expectedBuffer = fs.readFileSync(
                fs.realpathSync("./test/data/file.xml")
            );

            assert.ok(
                // eslint-disable-next-line no-underscore-dangle
                jobBatchesApiFetchStub.getCall(0).args[1].body._streams[1].equals(expectedBuffer)
            );

            assert.ok(
                // eslint-disable-next-line no-underscore-dangle
                jobBatchesApiFetchStub.getCall(0).args[1].body._streams[0].includes("filename=")
            );
        });

        it("Get batch status", async () => {
            await jobBatchesApi.getBatchStatus(projectId, batchUid);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);
            sinon.assert.calledWithExactly(
                jobBatchesApiFetchStub,
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches/${batchUid}`,
                {
                    headers: {
                        Authorization: "test_token_type test_access_token",
                        "Content-Type": "application/json",
                        "User-Agent": "test_user_agent"
                    },
                    method: "get"
                }
            );
        });

        it("List batches", async () => {
            const params = new ListBatchesParameters();
            const sortByParam = "status";
            params
                .setTranslationJobUid(jobUid)
                .setLimit(100)
                .setOffset(10)
                .setStatus(BatchStatus.COMPLETED)
                .setSort(sortByParam, Order.ASC);

            await jobBatchesApi.listBatches(projectId, params);

            sinon.assert.calledOnce(jobBatchesApiFetchStub);
            sinon.assert.calledWithExactly(
                jobBatchesApiFetchStub,
                `https://test.com/job-batches-api/v2/projects/${projectId}/batches?translationJobUid=${jobUid}&limit=100&offset=10&status=${BatchStatus.COMPLETED}&sortBy=${sortByParam}&orderBy=${Order.ASC}`,
                {
                    method: "get",
                    headers: {
                        Authorization: "test_token_type test_access_token",
                        "Content-Type": "application/json",
                        "User-Agent": "test_user_agent"
                    }
                }
            );
        });
    });

    describe("path segments", () => {
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`getBatchStatus rejects ${JSON.stringify(bad)} as projectId`, async () => {
                await assert.rejects(
                    jobBatchesApi.getBatchStatus(bad, batchUid), SmartlingException
                );
                sinon.assert.notCalled(jobBatchesApiFetchStub);
            });

            it(`getBatchStatus rejects ${JSON.stringify(bad)} as batchUid`, async () => {
                await assert.rejects(
                    jobBatchesApi.getBatchStatus(projectId, bad), SmartlingException
                );
                sinon.assert.notCalled(jobBatchesApiFetchStub);
            });
        });

        it("getBatchStatus encodes projectId", async () => {
            await jobBatchesApi.getBatchStatus("a b", batchUid);

            sinon.assert.calledWith(jobBatchesApiFetchStub, sinon.match("/a%20b/batches"));
        });

        it("getBatchStatus encodes batchUid", async () => {
            await jobBatchesApi.getBatchStatus(projectId, "a b");

            sinon.assert.calledWith(jobBatchesApiFetchStub, sinon.match("/a%20b"));
        });
    });
});
