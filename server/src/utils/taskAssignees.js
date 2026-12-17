export const getTaskAssigneeIds = (assignedTo) => {
    if (assignedTo === null || assignedTo === undefined || assignedTo === "") {
        return [];
    }

    const values = Array.isArray(assignedTo) ? assignedTo : [assignedTo];
    const ids = values
        .filter(Boolean)
        .map((assignee) =>
            String(assignee?._id || assignee?.id || assignee)
        );

    return [...new Set(ids)];
};

export const isTaskAssignedTo = (assignedTo, userId) => {
    return getTaskAssigneeIds(assignedTo).includes(String(userId));
};
