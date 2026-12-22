"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import GroupList from "@/components/GroupList";
import GroupLoggers from "@/components/GroupLoggers";
import { FormCard } from "@/components/forms/FormCard";
import { useApplicationContext } from "@/context/ApplicationContext";
import { useListGroupsByUser } from "@/hooks/useGroup";
import { getApiErrorMessage, isSuperOrAdmin } from "@/lib/helpers";

export default function GroupsPage() {
  const { data: session } = useSession();
  const { selectedCustomerId, selectedUserId } = useApplicationContext();
  const [activeGroupId, setActiveGroupId] = useState<number | null>(null);

  const user = session?.user;

  // Admins and super users manage the groups of the user picked in the sidebar. Users manage their own.
  const custId = (isSuperOrAdmin(user) ? selectedCustomerId : user?.customerId) ?? "";
  const userId = (isSuperOrAdmin(user) ? selectedUserId : user?.id) ?? "";

  const {
    data: groups = [],
    isLoading,
    isError,
    error,
  } = useListGroupsByUser(custId, userId);

  // Show the Home group until one is clicked, or if the clicked group has been deleted.
  const activeGroup =
    groups.find((group) => group.id === activeGroupId) ??
    groups.find((group) => group.homeGroup === 1) ??
    groups[0];

  if (!user || isLoading) {
    return <div>Loading...</div>;
  }

  if (!custId || !userId) {
    return <div>Select a customer and user to manage their groups.</div>;
  }

  if (isError) {
    return (
      <div className="text-destructive">
        Failed to load groups. {getApiErrorMessage(error)}
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <FormCard
        title="Groups"
        description="Organise loggers into groups. The Home group can't be renamed or deleted."
      >
        {/* The key resets any open rename or delete when a different user is picked */}
        <GroupList
          key={userId}
          custId={custId}
          userId={userId}
          groups={groups}
          activeGroupId={activeGroup?.id}
          onSelectGroup={setActiveGroupId}
        />
      </FormCard>

      {activeGroup && (
        <FormCard
          title={activeGroup.groupName ?? "Loggers"}
          description="Select a logger to move it to another group."
        >
          <GroupLoggers
            key={activeGroup.id}
            custId={custId}
            userId={userId}
            group={activeGroup}
            groups={groups}
          />
        </FormCard>
      )}
    </div>
  );
}
