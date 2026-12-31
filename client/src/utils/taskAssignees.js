export const getTaskAssignees = (assignedTo) => {
    if (assignedTo === null || assignedTo === undefined || assignedTo === "") {
        return [];
    }

    return (Array.isArray(assignedTo) ? assignedTo : [assignedTo]).filter(Boolean);
};

export const getTaskAssigneeIds = (assignedTo) => {
    return getTaskAssignees(assignedTo)
        .map((assignee) =>
            String(
                typeof assignee === "object"
                    ? assignee?._id || assignee?.id || ""
                    : assignee
            )
        )
        .filter(Boolean);
};

export const isTaskAssignedTo = (assignedTo, userId) => {
    if (!userId) return false;

    return getTaskAssigneeIds(assignedTo).includes(String(userId));
};

export const getTaskAssigneeNames = (assignedTo) => {
    return getTaskAssignees(assignedTo)
        .map((assignee) =>
            typeof assignee === "object" ? assignee?.name || "" : ""
        )
        .filter(Boolean);
};
