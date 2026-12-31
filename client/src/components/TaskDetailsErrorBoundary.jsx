import { Component } from "react";

class TaskDetailsErrorBoundary extends Component {
    state = { error: null };

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error) {
        console.error("Task Details render error:", error);
    }

    render() {
        if (this.state.error) {
            return (
                <main className="dashboard-content task-details-page">
                    <section className="task-details-error" role="alert">
                        <h2>Task details could not be displayed</h2>
                        <p>Reload the task, or return to your task list and open it again.</p>
                        <p className="task-details-error-debug">
                            {this.state.error.message || "Unknown display error."}
                        </p>
                        <div className="task-details-error-actions">
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                            >
                                Reload task
                            </button>
                            <a href="/tasks">Back to Tasks</a>
                        </div>
                    </section>
                </main>
            );
        }

        return this.props.children;
    }
}

export default TaskDetailsErrorBoundary;
