import { JobAsyncProcessState } from "../params/job-async-process-state";

interface JobAsyncProcessStatusDto {
    processUid: string;
    translationJobUid: string;
    processState: JobAsyncProcessState;
    createdDate: Date;
    modifiedDate: Date;
}

export { JobAsyncProcessStatusDto };
