import { IssueType } from "@prisma/client";
declare class RectificationIssueDto {
    content: string;
    type: IssueType;
}
export declare class CreateRectificationDto {
    companyId: string;
    communityId: string;
    issueDate: string;
    deadlineDays: number;
    issues: RectificationIssueDto[];
}
export {};
