export declare class CreateCommunityDto {
    name: string;
    companyId?: string;
    totalHouses: number;
    actualHouses: number;
    parkingSpots?: number;
    elevators?: number;
    buildingCount?: number;
    ebikeCharging?: number;
    carCharging?: number;
    ebikeCount?: number;
    landArea?: number;
    buildingArea?: number;
    residentialArea?: number;
    commercialArea?: number;
    hasSecondaryWaterSupply?: boolean;
    isTransferElectricity?: boolean;
    hasOwnersCommittee?: boolean;
    ownersCommitteeMembers?: number;
    ownersCommitteeHasParty?: boolean;
    ownersCommitteePartyMembers?: number;
    address?: string;
    latitude?: string;
    longitude?: string;
}
