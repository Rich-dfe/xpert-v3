"use client";

import { DropdownBox } from "./DropdownBox";
import type { Session } from "next-auth";
import { Customer } from "@/types/customer";
import { useUsersByCustomer } from "@/hooks/useUser";
import { useListGroupsByUser } from "@/hooks/useGroup";
import {
  useListLoggersByCustomerUser,
  useListLoggersByCustomerUserGroup,
} from "@/hooks/useLogger";
import { isSuperOrAdmin } from "@/lib/helpers";
import { useApplicationContext } from "@/context/ApplicationContext";

interface LoggerSelectorClientProps {
  user: Session["user"];
  customers: Customer[];
}

const LoggerSelectorClient = ({ user, customers }: LoggerSelectorClientProps) => {
  //The customerid can be from the customer drop down menu.
  //THIS NEEDS TO BE DEPENDENT ON THE USER ROLE
  const {
    selectedCustomerId,
    setSelectedCustomerId,
    selectedUserId,
    setSelectedUserId,
    selectedGroupId,
    setSelectedGroupId,
    selectedLoggerId,
    setSelectedLoggerId,
    setSelectedLoggerUid,
    setLoggerTypeId,
    setLatitude,
    setLongitude,
    setSelectedLoggerName,
  } = useApplicationContext();

  const effectiveCustomerId = isSuperOrAdmin(user)
    ? selectedCustomerId
    : user.customerId;

  const effectiveUserId = isSuperOrAdmin(user) ? selectedUserId : user.id;

  // ------------- SELECT HANDLERS ---------------------
  const handleCustomerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCustomerId(e.target.value);
  };

  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedUserId(e.target.value);
  };

  const handleGroupChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedGroupId(e.target.value);
  };

  //------------------------------------------------------

  const customerOptions = customers.map((customer: any) => ({
    value: customer.id,
    label: customer.companyName,
  }));

  // ------ Fetch 'User data based on the selected customer -----------------
  const {
    data: users = [],
    isLoading: isUsersLoading,
    isError: isUsersError,
    error: usersError,
  } = useUsersByCustomer(effectiveCustomerId, isSuperOrAdmin(user));
  //Check that users is an array and map user data for select menu attributes.
  //const userOptions = (Array.isArray(users) ? users : []).map((user: any) => ({
  const userOptions = users.map((user: any) => ({
    value: user.id,
    label: user.name,
  }));
  // -------------------------------------------------------------------------

  // --------- Fetch 'Group' data based on the selected user -----------------

  //If the user has a normal 'user' role set the userId for the groups data to their auth id (user id from xpert RDS).
  //Else set it to the userId determined by the 'Users' select menu which is only available to admin or super-user roles
  const {
    data: groups = [],
    isLoading: isGroupsLoading,
    isError: isGroupsError,
    error: groupsError,
  } = useListGroupsByUser(effectiveCustomerId, effectiveUserId);

  //Add this option to the 'Groups' select menu to give the user an option to view all their loggers without filtering by group.
  const allGroup = {
    id: -1,
    userId: 0,
    groupName: "Show all loggers",
    notes: "A group of all loggers",
    homeGroup: 0,
  };

  let updatedGroups = groups;
  if (groups.length > 0) {
    updatedGroups = [allGroup, ...groups];
  }

  //Map user data for select menu attributes
  const groupOptions = updatedGroups.map((group: any) => ({
    value: group.id,
    label: group.groupName,
  }));
  // -------------------------------------------------------------------------

  // --------- Fetch 'Logger' data based on the selected user -----------------

  //If the group id >= 0 fetch the loggers belonging to the selected group.
  //else fetch all loggers belonging to the selected user

  //If a group is selected: isGroup = true.
  const isGroup = Number(selectedGroupId) >= 0;

  const { data: groupData, isLoading: isGroupLoading } =
    useListLoggersByCustomerUserGroup(
      effectiveCustomerId,
      effectiveUserId,
      selectedGroupId,
      { enabled: isGroup },
    );
  const { data: userData, isLoading: isUserLoading } =
    useListLoggersByCustomerUser(
      effectiveCustomerId,
      effectiveUserId,
      selectedGroupId,
      { enabled: !isGroup },
    );

  //Assign whichever data is returned to the loggers variable for use in the handleLoggerChange function
  const loggers = isGroup ? groupData : userData;

  //This handler because it could be declared before 'loggers' variable was declared (just above).
  const handleLoggerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const loggerId = e.target.value;
    //console.log('LOGGERS', loggers);
    const selectedLogger = loggers?.find(
      (logger) => logger.id.toString() === loggerId,
    );
    console.log('SELECTED LOGGER', selectedLogger);
    setSelectedLoggerId(e.target.value);
    setSelectedLoggerUid(selectedLogger?.loggerUid ?? null);
    setLoggerTypeId(selectedLogger?.typeId!);
    setLatitude(selectedLogger?.lat ?? null);
    setLongitude(selectedLogger?.lng ?? null);
    setSelectedLoggerName(selectedLogger?.loggerName ?? null);
  };

  // Determine the unified loading state based on which query is active
  const isLoggersLoading = isGroup ? isGroupLoading : isUserLoading;

  // 3. Map the data directly out of whichever query is active
  const loggerOptions = isGroup
    ? ((groupData || []) as any[]).map((logger: any) => ({
        value: logger.id,
        label: logger.loggerName,
      }))
    : ((userData || []) as any[]).map((logger: any) => ({
        value: logger.id,
        label: logger.loggerName, // Map user data for select menu attributes here
      }));

  return (
    <div className="grid grid-cols-2 gap-3 md:flex md:flex-wrap">
      {/* Only show the customers and users select menus if the user is an admin or super user */}
      {isSuperOrAdmin(user) && (
        <DropdownBox
          label="Customers"
          options={customerOptions}
          value={selectedCustomerId}
          onChange={handleCustomerChange}
        />
      )}
      {isSuperOrAdmin(user) && (
        <DropdownBox
          label={isUsersLoading ? "Loading..." : "Users"}
          options={userOptions}
          value={selectedUserId}
          onChange={handleUserChange}
        />
      )}
      <DropdownBox
        label={isGroupsLoading ? "Loading..." : "Groups"}
        options={groupOptions}
        value={selectedGroupId}
        onChange={handleGroupChange}
      />
      <DropdownBox
        label={isLoggersLoading ? "Loading..." : "Loggers"}
        options={loggerOptions}
        value={selectedLoggerId}
        onChange={handleLoggerChange}
      />
    </div>
  );
};

export default LoggerSelectorClient;
