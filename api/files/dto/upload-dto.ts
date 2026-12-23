import { FileType } from "../params/file-type";
import { UploadStatus } from "../params/upload-status";

// Reason of a FAILED upload.
// Known keys: "parse.error", "file.no.strings", "file.processing.failed".
interface UploadErrorDto {
    key: string;
    message: string;
    details?: Record<string, unknown> | null;
}

// File of an upload.
// For a PDF upload it is the converted file: fileUri "<uri>.docx", fileType "docx".
interface UploadFileInfoDto {
    fileUri: string;
    // Absent until known; always present once the upload has SUCCEEDED.
    fileUid?: string;
    fileType: FileType;
    // Present only once the upload has SUCCEEDED.
    directives?: Record<string, string>;
}

// Answer of createUpload (uploadUid and file only)
// and of getUpload (all fields that apply to the status).
interface UploadDto {
    uploadUid: string;
    status?: UploadStatus;
    createdDate?: Date;
    // SUCCEEDED and FAILED only.
    processedDate?: Date;
    // FAILED only, when known.
    previousVersionKept?: boolean;
    // FAILED only.
    error?: UploadErrorDto;
    file: UploadFileInfoDto;
}

export { UploadErrorDto, UploadFileInfoDto, UploadDto };
