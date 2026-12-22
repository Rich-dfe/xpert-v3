import { apiFetch } from "./client";
import { serverFetch } from "./server";
import { Group, GroupActionResponse } from "@/types/group";

export const groupService = {
    server:{

    },
    client:{
      //list: () => apiFetch<Group[]>("/groups"),
    
    //   listByUserId: (userId: string) =>
    //     apiFetch<Group[]>(`/users/${userId}/groups/`),
    // }

    listGroupsByCustomerIdUserId: (cid: string,uid: string,idToken?:string) =>
        apiFetch<Group[]>(`/customers/${cid}/users/${uid}/groups`,{},idToken),

    createGroup: (cid: string, uid: string, groupName: string, idToken?: string) =>
        apiFetch<Group>(
          `/customers/${cid}/users/${uid}/groups`,
          { method: "POST", body: JSON.stringify({ groupName }) },
          idToken,
        ),

    renameGroup: (cid: string, uid: string, groupId: number, groupName: string, idToken?: string) =>
        apiFetch<GroupActionResponse>(
          `/customers/${cid}/users/${uid}/groups/${groupId}`,
          { method: "PATCH", body: JSON.stringify({ groupName }) },
          idToken,
        ),

    deleteGroup: (cid: string, uid: string, groupId: number, idToken?: string) =>
        apiFetch<GroupActionResponse>(
          `/customers/${cid}/users/${uid}/groups/${groupId}`,
          { method: "DELETE" },
          idToken,
        ),

    moveLoggerToGroup: (cid: string, uid: string, loggerId: number, groupId: number, idToken?: string) =>
        apiFetch<GroupActionResponse>(
          `/customers/${cid}/users/${uid}/loggers/${loggerId}/group`,
          { method: "PATCH", body: JSON.stringify({ groupId }) },
          idToken,
        ),
    }
    
    ///loggers?groupId=${groupId}
}