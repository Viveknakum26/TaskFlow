const TaskAssigneePicker = ({
    members = [],
    selectedIds = [],
    onChange,
    disabled = false
}) => {
    const selected = new Set(selectedIds.map(String));

    const handleChange = (event) => {
        const { checked, value } = event.target;
        const nextIds = checked
            ? [...selected, value]
            : selectedIds.filter((memberId) => String(memberId) !== value);

        onChange([...new Set(nextIds)]);
    };

    return (
        <fieldset
            className="task-form-group task-assignee-picker"
            disabled={disabled}
        >
            <legend>Assign to</legend>

            {members.length > 0 ? (
                <div className="task-assignee-picker__list">
                    {members.map((member) => {
                        const memberId = String(member._id || member.id || "");

                        if (!memberId) return null;

                        return (
                            <label
                                className={`task-assignee-picker__option ${
                                    selected.has(memberId) ? "is-selected" : ""
                                }`}
                                key={memberId}
                            >
                                <input
                                    type="checkbox"
                                    value={memberId}
                                    checked={selected.has(memberId)}
                                    onChange={handleChange}
                                    disabled={disabled}
                                />
                                <span
                                    className="task-assignee-picker__avatar"
                                    aria-hidden="true"
                                >
                                    {member.name?.charAt(0).toUpperCase() || "U"}
                                </span>
                                <span className="task-assignee-picker__identity">
                                    <strong>{member.name || "Team member"}</strong>
                                    <small>{member.role || "Member"}</small>
                                </span>
                            </label>
                        );
                    })}
                </div>
            ) : (
                <p className="task-assignee-picker__empty">
                    No project members are available to assign.
                </p>
            )}

            <small className="task-assignee-picker__hint">
                Select one or more teammates. Leave everyone unchecked to keep
                this task unassigned.
            </small>
        </fieldset>
    );
};

export default TaskAssigneePicker;
