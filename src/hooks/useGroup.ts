'use client'

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { groupService } from "@/service/api/groupService";
import { useSession } from "next-auth/react";

export function useListGroupsByUser(custId?:string, userId?: string) {
    const { data: session } = useSession();

    const idToken = session?.idToken;

    return useQuery({
        queryKey: ["groups", userId],
        queryFn: () => groupService.client.listGroupsByCustomerIdUserId(custId!, userId!,idToken),
        enabled: !!custId && !!userId && !!idToken
    });
}

export function useCreateGroup(custId: string, userId: string) {
    const { data: session } = useSession();
    const idToken = session?.idToken;
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ groupName }: { groupName: string }) =>
            groupService.client.createGroup(custId, userId, groupName, idToken),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["groups", userId] });
        },
    });
}

export function useRenameGroup(custId: string, userId: string) {
    const { data: session } = useSession();
    const idToken = session?.idToken;
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ groupId, groupName }: { groupId: number; groupName: string }) =>
            groupService.client.renameGroup(custId, userId, groupId, groupName, idToken),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["groups", userId] });
        },
    });
}

export function useDeleteGroup(custId: string, userId: string) {
    const { data: session } = useSession();
    const idToken = session?.idToken;
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ groupId }: { groupId: number }) =>
            groupService.client.deleteGroup(custId, userId, groupId, idToken),

        // The deleted group's loggers are now in the Home group so refresh the logger lists too.
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["groups", userId] });
            queryClient.invalidateQueries({ queryKey: ["groupLoggers"] });
        },
    });
}

export function useMoveLoggerToGroup(custId: string, userId: string) {
    const { data: session } = useSession();
    const idToken = session?.idToken;
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ loggerId, groupId }: { loggerId: number; groupId: number }) =>
            groupService.client.moveLoggerToGroup(custId, userId, loggerId, groupId, idToken),

        // Two groups have changed, the one the logger left and the one it joined.
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["groupLoggers"] });
        },
    });
}
