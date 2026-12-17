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

export const getTaskAssigneeNames = (assignedTo) => {
    return getTaskAssignees(assignedTo)
        .map((assignee) =>
            typeof assignee === "object" ? assignee?.name || "" : ""
        )
        .filter(Boolean);
};
