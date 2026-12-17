const WorkspaceLoader = ({ label, compact = false }) => (
    <div
        className={`workspace-loader${compact ? " workspace-loader--compact" : ""}`}
        role="status"
        aria-live="polite"
    >
        <span className="workspace-loader__spinner" aria-hidden="true" />
        <span className="workspace-loader__label">{label}</span>
        <span className="workspace-loader__dots" aria-hidden="true">
            <i />
            <i />
            <i />
        </span>
    </div>
);

export default WorkspaceLoader;
