import { SmartlingJobsApi } from "../../../api/jobs/index";
import { AddFileParameters } from "../../../api/jobs/params/add-file-parameters";
import { AddedFileDto } from "../../../api/jobs/dto/added-file-dto";
import { JobAsyncProcessDto } from "../../../api/jobs/dto/job-async-process-dto";
import { SmartlingException } from "../../../api/exception/index";

const LOCKED_STATUS_CODE = 423;
const RETRY_DELAY_MS = 1000;
const MAX_ATTEMPTS = 60;

function isFileLocked(e: unknown): boolean {
    return e instanceof SmartlingException && e.getPayload().statusCode === LOCKED_STATUS_CODE;
}

// A freshly uploaded file stays locked (HTTP 423) while Smartling processes it.
export async function addFileToJobWhenUnlocked(
    jobsApi: SmartlingJobsApi,
    projectId: string,
    translationJobUid: string,
    params: AddFileParameters,
    attempt = 1
): Promise<AddedFileDto | JobAsyncProcessDto> {
    try {
        return await jobsApi.addFileToJob(projectId, translationJobUid, params);
    } catch (e) {
        if (!isFileLocked(e) || attempt >= MAX_ATTEMPTS) {
            throw e;
        }

        await new Promise((resolve) => { setTimeout(resolve, RETRY_DELAY_MS); });

        return addFileToJobWhenUnlocked(jobsApi, projectId, translationJobUid, params, attempt + 1);
    }
}
