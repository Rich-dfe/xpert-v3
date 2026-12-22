export interface Group {
    id: number;
    userId: number;
    groupName: string | null;
    notes: string | null;
    homeGroup: number; // 1 = home group (cannot be renamed or deleted), 0 = user defined
}

export interface GroupActionResponse {
    success: boolean;
}