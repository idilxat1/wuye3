declare class RectificationMeasureDto {
    issueId: string;
    measure: string;
    attachments?: string[];
}
export declare class ReportRectificationDto {
    measures: RectificationMeasureDto[];
}
export {};
