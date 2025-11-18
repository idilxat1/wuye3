export declare enum BillingCycle {
    MONTHLY = "MONTHLY",
    QUARTERLY = "QUARTERLY",
    YEARLY = "YEARLY"
}
export declare class CreateFeeRuleDto {
    communityId: string;
    name: string;
    unitPrice: number;
    cycle: BillingCycle;
    graceDays: number;
    description?: string;
}
