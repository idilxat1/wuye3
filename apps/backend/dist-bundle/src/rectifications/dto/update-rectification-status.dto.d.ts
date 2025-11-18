import { RectificationStatus } from "@prisma/client";
export declare class UpdateRectificationStatusDto {
    status: RectificationStatus;
    rejectReason?: string;
}
