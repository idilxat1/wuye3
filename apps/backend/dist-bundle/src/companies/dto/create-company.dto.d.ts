export declare enum PartyType {
    SINGLE = "SINGLE",
    JOINT = "JOINT"
}
export declare class CreateCompanyDto {
    name: string;
    legalPerson: string;
    legalPhone: string;
    leader: string;
    leaderPhone: string;
    unifiedCode: string;
    hasParty: boolean;
    partyType?: PartyType;
    partyMemberCount?: number;
}
