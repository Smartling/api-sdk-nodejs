import assert from "assert";
import sinon from "sinon";
import { SmartlingException } from "../api/exception/index";
import { REJECTED_PATH_SEGMENTS } from "./path-segment-cases";
import { SmartlingLocaleMappingsApi } from "../api/locale-mappings/index";
import { SmartlingAuthApi } from "../api/auth/index";
import { LocaleMappingParameters } from "../api/locale-mappings/params/locale-mapping-parameters";
import { ListLocaleMappingsParameters } from "../api/locale-mappings/params/list-locale-mappings-parameters";
import { loggerMock, authMock, responseMock } from "./mock";

describe("SmartlingLocaleMappingsApi class tests.", () => {
    let localeMappingsApi;
    let fetchStub;
    let uaStub;
    let responseMockTextStub;

    const headers = {
        Authorization: "test_token_type test_access_token",
        "Content-Type": "application/json",
        "User-Agent": "test_user_agent"
    };
    const mappingParams = () => new LocaleMappingParameters()
        .setExternalLocaleId("zh-hans")
        .setExternalLocaleDescription("Custom Chinese")
        .setExternalLocaleMetadata({ path: "/content/chinese" })
        .setSmartlingLocaleId("zh");
    const mappingBody = JSON.stringify({
        externalLocaleId: "zh-hans",
        externalLocaleDescription: "Custom Chinese",
        externalLocaleMetadata: { path: "/content/chinese" },
        smartlingLocaleId: "zh"
    });

    beforeEach(() => {
        localeMappingsApi = new SmartlingLocaleMappingsApi("https://test.com", authMock as unknown as SmartlingAuthApi, loggerMock);
        fetchStub = sinon.stub(localeMappingsApi, "fetch");
        uaStub = sinon.stub(localeMappingsApi, "ua");
        responseMockTextStub = sinon.stub(responseMock, "text");

        uaStub.returns("test_user_agent");
        fetchStub.returns(responseMock);
        responseMockTextStub.returns("{\"response\": {\"data\": {}}}");
    });

    afterEach(() => {
        sinon.restore();
    });

    it("Create mapping for account", async () => {
        // When
        await localeMappingsApi.createMappingForAccount("test_account", mappingParams());

        // Then
        sinon.assert.calledOnce(fetchStub);
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings",
            { method: "post", headers, body: mappingBody }
        );
    });

    it("Create mapping for account with an empty integrationId keeps the account-level URL", async () => {
        // When
        await localeMappingsApi.createMappingForAccount("test_account", mappingParams(), "");

        // Then
        sinon.assert.calledOnce(fetchStub);
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings",
            { method: "post", headers, body: mappingBody }
        );
    });

    it("Create mapping for account and integration", async () => {
        // When
        await localeMappingsApi.createMappingForAccount("test_account", mappingParams(), "helpshift");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/integrations/helpshift/locale-mappings",
            { method: "post", headers, body: mappingBody }
        );
    });

    it("Create mapping encodes integration id", async () => {
        // When
        await localeMappingsApi.createMappingForProject("test_project", mappingParams(), "a b");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/integrations/a%20b/locale-mappings",
            { method: "post", headers, body: mappingBody }
        );
    });

    it("Create mapping for project", async () => {
        // When
        await localeMappingsApi.createMappingForProject("test_project", mappingParams());

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/locale-mappings",
            { method: "post", headers, body: mappingBody }
        );
    });

    it("Create mapping for project and integration", async () => {
        // When
        await localeMappingsApi.createMappingForProject("test_project", mappingParams(), "helpshift");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/integrations/helpshift/locale-mappings",
            { method: "post", headers, body: mappingBody }
        );
    });

    it("Update mapping for account", async () => {
        // When
        await localeMappingsApi.updateMappingForAccount("test_account", "test_uid", mappingParams());

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings/test_uid",
            { method: "put", headers, body: mappingBody }
        );
    });

    it("Update mapping for project", async () => {
        // When
        await localeMappingsApi.updateMappingForProject("test_project", "test_uid", mappingParams());

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/locale-mappings/test_uid",
            { method: "put", headers, body: mappingBody }
        );
    });

    it("Delete mapping for account", async () => {
        // When
        await localeMappingsApi.deleteMappingForAccount("test_account", "test_uid");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings/test_uid",
            { method: "delete", headers }
        );
    });

    it("Delete mapping for project", async () => {
        // When
        await localeMappingsApi.deleteMappingForProject("test_project", "test_uid");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/locale-mappings/test_uid",
            { method: "delete", headers }
        );
    });

    it("Get mapping for account", async () => {
        // When
        await localeMappingsApi.getMappingForAccount("test_account", "test_uid");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings/test_uid",
            { method: "get", headers }
        );
    });

    it("Get mapping for project", async () => {
        // When
        await localeMappingsApi.getMappingForProject("test_project", "test_uid");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/locale-mappings/test_uid",
            { method: "get", headers }
        );
    });

    it("List mappings for account", async () => {
        // When
        await localeMappingsApi.listMappingsForAccount("test_account");

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings",
            { method: "get", headers }
        );
    });

    it("List mappings for project with params", async () => {
        // Given
        const params = new ListLocaleMappingsParameters()
            .setOffset(5)
            .setLimit(20)
            .setSortBy("modified")
            .setOrderBy("asc")
            .setIntegrationId("helpshift");

        // When
        await localeMappingsApi.listMappingsForProject("test_project", params);

        // Then
        sinon.assert.calledWithExactly(
            fetchStub,
            "https://test.com/locale-mappings-api/v2/projects/test_project/locale-mappings?offset=5&limit=20&sortBy=modified&orderBy=asc&integrationId=helpshift",
            { method: "get", headers }
        );
    });

    describe("path segments", () => {
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`createMappingForAccount rejects ${JSON.stringify(bad)} as accountUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.createMappingForAccount(bad, mappingParams()),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.filter((bad) => bad !== null && bad !== undefined && bad !== "").forEach((bad) => {
            it(`createMappingForAccount rejects ${JSON.stringify(bad)} as integrationId`, async () => {
                await assert.rejects(
                    localeMappingsApi.createMappingForAccount("test_account", mappingParams(), bad),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`createMappingForProject rejects ${JSON.stringify(bad)} as projectId`, async () => {
                await assert.rejects(
                    localeMappingsApi.createMappingForProject(bad, mappingParams()),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`getMappingForAccount rejects ${JSON.stringify(bad)} as accountUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.getMappingForAccount(bad, "uid"),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`getMappingForAccount rejects ${JSON.stringify(bad)} as localeMappingUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.getMappingForAccount("test_account", bad),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`getMappingForProject rejects ${JSON.stringify(bad)} as projectId`, async () => {
                await assert.rejects(
                    localeMappingsApi.getMappingForProject(bad, "uid"),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`getMappingForProject rejects ${JSON.stringify(bad)} as localeMappingUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.getMappingForProject("test_project", bad),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`updateMappingForAccount rejects ${JSON.stringify(bad)} as localeMappingUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.updateMappingForAccount("test_account", bad, mappingParams()),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`deleteMappingForProject rejects ${JSON.stringify(bad)} as localeMappingUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.deleteMappingForProject("test_project", bad),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`listMappingsForAccount rejects ${JSON.stringify(bad)} as accountUid`, async () => {
                await assert.rejects(
                    localeMappingsApi.listMappingsForAccount(bad),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });
        REJECTED_PATH_SEGMENTS.forEach((bad) => {
            it(`listMappingsForProject rejects ${JSON.stringify(bad)} as projectId`, async () => {
                await assert.rejects(
                    localeMappingsApi.listMappingsForProject(bad),
                    SmartlingException
                );
                sinon.assert.notCalled(fetchStub);
            });
        });

        it("getMappingForAccount encodes accountUid", async () => {
            await localeMappingsApi.getMappingForAccount("a b", "uid");

            sinon.assert.calledWith(fetchStub, sinon.match("/accounts/a%20b/locale-mappings/uid"));
        });

        it("getMappingForProject encodes projectId", async () => {
            await localeMappingsApi.getMappingForProject("a b", "uid");

            sinon.assert.calledWith(fetchStub, sinon.match("/projects/a%20b/locale-mappings/uid"));
        });

        it("getMappingForAccount encodes localeMappingUid", async () => {
            await localeMappingsApi.getMappingForAccount("test_account", "a b");

            sinon.assert.calledWith(fetchStub, sinon.match("/locale-mappings/a%20b"));
        });

        it("accepts a numeric localeMappingUid passed from plain JavaScript", async () => {
            await localeMappingsApi.getMappingForAccount("test_account", 42);

            sinon.assert.calledWith(
                fetchStub,
                "https://test.com/locale-mappings-api/v2/accounts/test_account/locale-mappings/42"
            );
        });

        [
            ["accounts", () => localeMappingsApi.createMappingForAccount("test_id", mappingParams(), "x")],
            ["projects", () => localeMappingsApi.createMappingForProject("test_id", mappingParams(), "x")]
        ].forEach(([scope, call]) => {
            it(`keeps the ${scope} scope part of the url unchanged`, async () => {
                await (call as () => Promise<unknown>)();

                sinon.assert.calledWith(
                    fetchStub,
                    `https://test.com/locale-mappings-api/v2/${scope}/test_id/integrations/x/locale-mappings`
                );
            });
        });
    });
});
