import { BillingCycle } from "./create-fee-rule.dto";
export declare class QueryBillDto {
    page: number;
    size: number;
    ruleId?: string;
    houseNumber?: string;
    buildingNo?: string;
    unitNo?: string;
    roomNo?: string;
    communityId?: string;
    cycle?: BillingCycle;
    startDate?: string;
    endDate?: string;
}
