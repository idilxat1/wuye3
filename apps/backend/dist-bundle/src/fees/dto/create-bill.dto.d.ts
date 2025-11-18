import { BillingCycle } from "./create-fee-rule.dto";
export declare class CreateBillDto {
    ruleId: string;
    houseNumber: string;
    buildingNo?: string;
    unitNo?: string;
    roomNo?: string;
    area: number;
    cycle: BillingCycle;
    startDate: string;
    endDate: string;
    amount: number;
    remark?: string;
}
