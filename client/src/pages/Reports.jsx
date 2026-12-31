import { useCallback, useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";
import { getReports } from "../services/reportService";
import { getProjects } from "../services/projectService";

const Reports = () => {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedRange, setSelectedRange] = useState("all");
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [projectLoadError, setProjectLoadError] = useState("");
    const [customStartDate, setCustomStartDate] = useState("");
    const [customEndDate, setCustomEndDate] = useState("");
    const [appliedStartDate, setAppliedStartDate] = useState("");
    const [appliedEndDate, setAppliedEndDate] = useState("");

    const fetchReports = useCallback(async (
        startDate = "",
        endDate = "",
        projectId = ""
    ) => {
        try {
            setLoading(true);
            setError("");

            const data = await getReports(startDate, endDate, projectId);
            setReport(data);
        } catch (err) {
            setError(err.message || "Unable to load reports.");
        } finally {
            setLoading(false);
        }
    }, []);

    const formatDateForInput = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    const applyAllTime = () => {
        setSelectedRange("all");
        setAppliedStartDate("");
        setAppliedEndDate("");
        setCustomStartDate("");
        setCustomEndDate("");
        fetchReports("", "", selectedProjectId);
    };

    const applyCustomRange = () => {
        if (!customStartDate || !customEndDate) {
            setError("Please select both start and end dates.");
            return;
        }

        if (customStartDate > customEndDate) {
            setError("Start date cannot be later than end date.");
            return;
        }

        setSelectedRange("custom");
        setAppliedStartDate(customStartDate);
        setAppliedEndDate(customEndDate);
        fetchReports(customStartDate, customEndDate, selectedProjectId);
    };

    const handleProjectChange = (projectId) => {
        setSelectedProjectId(projectId);
        fetchReports(appliedStartDate, appliedEndDate, projectId);
    };

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    useEffect(() => {
        let isCurrent = true;
        getProjects()
            .then((availableProjects) => {
                if (isCurrent) setProjects(availableProjects);
            })
            .catch((projectError) => {
                if (isCurrent) {
                    setProjectLoadError(
                        projectError.message || "Unable to load projects."
                    );
                }
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    const selectedProjectName = selectedProjectId
        ? projects.find((project) => String(project._id) === selectedProjectId)?.name ||
            report?.filters?.projectName || "Selected Project"
        : "All Projects";
    const reportPeriodLabel = appliedStartDate && appliedEndDate
        ? `${appliedStartDate} to ${appliedEndDate}`
        : "All Time";
    const reportScopeLabel = `${selectedProjectName} | ${reportPeriodLabel}`;
    const reportFileScope = reportScopeLabel
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");

    // Excel Export
    const downloadExcelReport = async () => {
        if (!report) return;

        const { default: XLSX } = await import("xlsx-js-style");
        const workbook = XLSX.utils.book_new();
        const generatedAt = new Date().toLocaleString("en-IN");

        const projects = report.projects || {};
        const tasks = report.tasks || {};
        const priorities = report.priorities || {};

        const createSheet = (rows, widths) => {
            const sheet = XLSX.utils.aoa_to_sheet(rows);
            const lastRow = rows.length - 1;
            const lastColumn = widths.length - 1;
            const cellBorder = {
                top: { style: "thin", color: { rgb: "DCE3EC" } },
                bottom: { style: "thin", color: { rgb: "DCE3EC" } },
                left: { style: "thin", color: { rgb: "DCE3EC" } },
                right: { style: "thin", color: { rgb: "DCE3EC" } }
            };
            const columnWidths = widths.map((minimumWidth, columnIndex) => {
                const longestContent = rows.slice(1).reduce((longest, row) => {
                    const value = row[columnIndex];
                    return Math.max(
                        longest,
                        value === null || value === undefined
                            ? 0
                            : String(value).length
                    );
                }, 0);

                return Math.max(minimumWidth, longestContent + 2);
            });

            sheet["!cols"] = columnWidths.map((width) => ({ wch: width }));
            sheet["!rows"] = rows.map((row, rowIndex) => {
                if (rowIndex === 0) return { hpt: 34 };
                if (rowIndex === 3) return { hpt: 28 };

                const lineCount = row.reduce((maximum, value, columnIndex) => {
                    const textLength = value === null || value === undefined
                        ? 0
                        : String(value).length;

                    return Math.max(
                        maximum,
                        Math.ceil(textLength / columnWidths[columnIndex])
                    );
                }, 1);

                return { hpt: Math.max(22, lineCount * 18) };
            });
            sheet["!merges"] = [{
                s: { r: 0, c: 0 },
                e: { r: 0, c: lastColumn }
            }];
            sheet["!autofilter"] = {
                ref: XLSX.utils.encode_range({
                    s: { r: 3, c: 0 },
                    e: { r: lastRow, c: lastColumn }
                })
            };

            const titleStyle = {
                font: {
                    name: "Calibri",
                    sz: 16,
                    bold: true,
                    color: { rgb: "FFFFFF" }
                },
                fill: {
                    patternType: "solid",
                    fgColor: { rgb: "18253B" }
                },
                alignment: {
                    horizontal: "center",
                    vertical: "center"
                },
                border: {
                    bottom: { style: "medium", color: { rgb: "C4F06A" } }
                }
            };

            for (let column = 0; column <= lastColumn; column += 1) {
                const address = XLSX.utils.encode_cell({ r: 0, c: column });
                const cell = sheet[address] || { t: "s", v: "" };
                cell.s = titleStyle;
                sheet[address] = cell;
            }

            sheet.A2.s = {
                font: { bold: true, color: { rgb: "18253B" } },
                fill: {
                    patternType: "solid",
                    fgColor: { rgb: "F2F5FB" }
                },
                alignment: { vertical: "center" },
                border: cellBorder
            };
            sheet.B2.s = {
                alignment: { vertical: "center" },
                border: cellBorder
            };

            for (let column = 0; column <= lastColumn; column += 1) {
                const address = XLSX.utils.encode_cell({ r: 3, c: column });
                sheet[address].s = {
                    font: { bold: true, color: { rgb: "FFFFFF" } },
                    fill: {
                        patternType: "solid",
                        fgColor: { rgb: "263A58" }
                    },
                    alignment: {
                        horizontal: "center",
                        vertical: "center",
                        wrapText: true
                    },
                    border: cellBorder
                };
            }

            for (let row = 4; row <= lastRow; row += 1) {
                for (let column = 0; column <= lastColumn; column += 1) {
                    const address = XLSX.utils.encode_cell({ r: row, c: column });
                    const cell = sheet[address];

                    if (!cell) continue;

                    cell.s = {
                        alignment: {
                            horizontal: column === 0 ? "left" : "right",
                            vertical: "center",
                            wrapText: true
                        },
                        fill: row % 2 === 1
                            ? {
                                patternType: "solid",
                                fgColor: { rgb: "F6F8FC" }
                            }
                            : { patternType: "none" },
                        border: cellBorder
                    };
                }
            }

            return sheet;
        };

        // Sheet 1: Project Overview
        const projectSheet = createSheet([
            ["TASKFLOW - PROJECT OVERVIEW"],
            ["Generated On", generatedAt],
            [],
            ["Metric", "Count"],
            ["Total Projects", projects.total ?? 0],
            ["Active Projects", projects.active ?? 0],
            ["Completed Projects", projects.completed ?? 0]
        ], [28, 20]);

        XLSX.utils.book_append_sheet(
            workbook,
            projectSheet,
            "Project Overview"
        );

        // Sheet 2: Task Overview
        const taskSheet = createSheet([
            ["TASKFLOW - TASK OVERVIEW"],
            ["Generated On", generatedAt],
            [],
            ["Metric", "Count"],
            ["Total Tasks", tasks.total ?? 0],
            ["To Do", tasks.todo ?? 0],
            ["In Progress", tasks.inProgress ?? 0],
            ["Completed", tasks.completed ?? 0]
        ], [28, 20]);

        XLSX.utils.book_append_sheet(
            workbook,
            taskSheet,
            "Task Overview"
        );

        // Sheet 3: Task Status Distribution
        const totalTasks = tasks.total ?? 0;

        const statusSheet = createSheet([
            ["TASKFLOW - TASK STATUS DISTRIBUTION"],
            ["Generated On", generatedAt],
            [],
            ["Task Status", "Task Count", "Percentage"],
            [
                "To Do",
                tasks.todo ?? 0,
                totalTasks
                    ? `${Math.round((tasks.todo / totalTasks) * 100)}%`
                    : "0%"
            ],
            [
                "In Progress",
                tasks.inProgress ?? 0,
                totalTasks
                    ? `${Math.round((tasks.inProgress / totalTasks) * 100)}%`
                    : "0%"
            ],
            [
                "Completed",
                tasks.completed ?? 0,
                totalTasks
                    ? `${Math.round((tasks.completed / totalTasks) * 100)}%`
                    : "0%"
            ]
        ], [24, 18, 18]);

        XLSX.utils.book_append_sheet(
            workbook,
            statusSheet,
            "Task Status"
        );

        // Sheet 4: Priority Analysis
        const prioritySheet = createSheet([
            ["TASKFLOW - PRIORITY ANALYSIS"],
            ["Generated On", generatedAt],
            [],
            ["Priority", "Task Count"],
            ["High Priority", priorities.high ?? 0],
            ["Medium Priority", priorities.medium ?? 0],
            ["Low Priority", priorities.low ?? 0]
        ], [25, 18]);

        XLSX.utils.book_append_sheet(
            workbook,
            prioritySheet,
            "Priority Analysis"
        );

        // Sheet 5: Performance Summary
        const performanceSheet = createSheet([
            ["TASKFLOW - PERFORMANCE SUMMARY"],
            ["Generated On", generatedAt],
            [],
            ["Performance Metric", "Value"],
            ["Total Projects", projects.total ?? 0],
            ["Total Tasks", totalTasks],
            ["Completed Tasks", tasks.completed ?? 0],
            ["Overall Completion", `${report.completionPercentage ?? 0}%`]
        ], [30, 22]);

        XLSX.utils.book_append_sheet(
            workbook,
            performanceSheet,
            "Performance Summary"
        );

        workbook.Props = {
            Title: "TaskFlow Workspace Report",
            Subject: `Project and Task Analytics - ${reportScopeLabel}`,
            Author: "TaskFlow",
            CreatedDate: new Date()
        };

        const fileDate = new Date().toISOString().slice(0, 10);

        XLSX.writeFile(
            workbook,
            `TaskFlow-Report-${reportFileScope}-${fileDate}.xlsx`
        );
    };

    // PDF Export
    const downloadReport = () => {
        if (!report) return;

        const doc = new jsPDF("p", "mm", "a4");
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const navy = [24, 37, 59];
        const lime = [196, 240, 106];
        const lightSurface = [246, 248, 252];
        const slate = [102, 117, 139];

        const generatedAt = new Date().toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });

        const projects = report.projects || {};
        const tasks = report.tasks || {};
        const priorities = report.priorities || {};

        const totalProjects = projects.total ?? 0;
        const totalTasks = tasks.total ?? 0;
        const completedTasks = tasks.completed ?? 0;
        const completion = report.completionPercentage ?? 0;

        doc.setProperties({
            title: `TaskFlow Report - ${reportScopeLabel}`,
            subject: reportScopeLabel,
            author: "TaskFlow"
        });

        // Header
        doc.setFillColor(...navy);
        doc.rect(0, 0, pageWidth, 39, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(24);
        doc.text("TASKFLOW", 15, 19);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...lime);
        doc.text("WORKSPACE REPORT & ANALYTICS", 15, 27);

        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.text(`Generated: ${generatedAt}`, pageWidth - 15, 19, {
            align: "right"
        });

        // Introduction
        doc.setTextColor(...navy);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(17);
        doc.text("Workspace Performance Report", 15, 51);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(...slate);
        doc.text(
            "A consolidated overview of project progress, task status and priorities.",
            15,
            58
        );
        doc.setFontSize(10);
        doc.setTextColor(...slate);
        doc.text(reportScopeLabel, 15, 64);

        // Completion highlight
        doc.setFillColor(...lightSurface);
        doc.roundedRect(15, 70, pageWidth - 30, 24, 3, 3, "F");

        doc.setTextColor(...navy);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(`${completion}%`, 22, 85);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("Overall Task Completion", 43, 85);

        doc.setFont("helvetica", "bold");
        doc.text(
            `${completedTasks} / ${totalTasks} Tasks Completed`,
            pageWidth - 22,
            85,
            { align: "right" }
        );

        const addReportTable = (title, rows, startY) => {
            autoTable(doc, {
                startY,
                pageBreak: "avoid",
                head: [
                    [{
                        content: title,
                        colSpan: 2,
                        styles: {
                            fillColor: [255, 255, 255],
                            textColor: navy,
                            fontStyle: "bold",
                            fontSize: 12,
                            halign: "left",
                            lineColor: [255, 255, 255],
                            lineWidth: 0,
                            cellPadding: { top: 0, right: 0, bottom: 3, left: 0 }
                        }
                    }],
                    ["Metric", "Value"]
                ],
                body: rows,
                theme: "grid",
                margin: { top: 20, left: 15, right: 15, bottom: 32 },
                headStyles: {
                    fillColor: navy,
                    textColor: [255, 255, 255],
                    fontStyle: "bold"
                },
                bodyStyles: {
                    textColor: [38, 55, 80],
                    fontSize: 11,
                    cellPadding: 4
                },
                alternateRowStyles: {
                    fillColor: lightSurface
                },
                styles: {
                    lineColor: [220, 227, 236],
                    lineWidth: 0.2
                },
                columnStyles: {
                    0: { cellWidth: 125 },
                    1: { halign: "right" }
                }
            });

            return doc.lastAutoTable.finalY + 10;
        };

        let currentY = 105;

        currentY = addReportTable(
            "01. PROJECT OVERVIEW",
            [
                ["Total Projects", projects.total ?? 0],
                ["Active Projects", projects.active ?? 0],
                ["Completed Projects", projects.completed ?? 0]
            ],
            currentY
        );

        currentY = addReportTable(
            "02. TASK OVERVIEW",
            [
                ["Total Tasks", tasks.total ?? 0],
                ["To Do", tasks.todo ?? 0],
                ["In Progress", tasks.inProgress ?? 0],
                ["Completed", tasks.completed ?? 0]
            ],
            currentY
        );

        currentY = addReportTable(
            "03. TASK STATUS DISTRIBUTION",
            [
                [
                    "To Do",
                    `${tasks.todo ?? 0} (${totalTasks ? Math.round((tasks.todo / totalTasks) * 100) : 0}%)`
                ],
                [
                    "In Progress",
                    `${tasks.inProgress ?? 0} (${totalTasks ? Math.round((tasks.inProgress / totalTasks) * 100) : 0}%)`
                ],
                [
                    "Completed",
                    `${tasks.completed ?? 0} (${totalTasks ? Math.round((tasks.completed / totalTasks) * 100) : 0}%)`
                ]
            ],
            currentY
        );

        addReportTable(
            "04. TASK PRIORITY ANALYSIS",
            [
                ["High Priority", priorities.high ?? 0],
                ["Medium Priority", priorities.medium ?? 0],
                ["Low Priority", priorities.low ?? 0]
            ],
            currentY
        );

        // Footer on every page
        const totalPages = doc.internal.getNumberOfPages();

        for (let page = 1; page <= totalPages; page++) {
            doc.setPage(page);

            doc.setDrawColor(...lime);
            doc.setLineWidth(0.4);
            doc.line(15, pageHeight - 17, pageWidth - 15, pageHeight - 17);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(...slate);

            doc.text(
                "TaskFlow | Workspace Reports & Analytics",
                15,
                pageHeight - 10
            );

            doc.text(
                `Page ${page} of ${totalPages}`,
                pageWidth - 15,
                pageHeight - 10,
                { align: "right" }
            );
        }

        const fileDate = new Date().toISOString().slice(0, 10);
        doc.save(`TaskFlow-Report-${reportFileScope}-${fileDate}.pdf`);
    };

    const StatCard = ({ label, value, description, accent }) => (
        <article className={`report-stat-card ${accent || ""}`}>
            <span>{label}</span>
            <strong>{value ?? 0}</strong>
            <small>{description}</small>
        </article>
    );

    const ProgressBar = ({ label, value, total, color }) => {
        const percentage = total > 0
            ? Math.round((value / total) * 100)
            : 0;

        return (
            <div className="report-progress-item">
                <div className="report-progress-heading">
                    <span>{label}</span>
                    <strong>
                        {value} <small>({percentage}%)</small>
                    </strong>
                </div>

                <div className="report-progress-track">
                    <div
                        className={`report-progress-fill ${color}`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>
        );
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content reports-page">
                    <section className="dashboard-header reports-header">
                        <div>
                            <span className="reports-eyebrow">
                                WORKSPACE ANALYTICS
                            </span>

                            <h1>Reports & Analytics</h1>

                            <p>
                                Track project progress, task completion
                                and workspace performance.
                            </p>
                        </div>

                        <div className="reports-header-actions">
                            <button
                                type="button"
                                className="reports-refresh-btn"
                                onClick={downloadReport}
                                disabled={loading || !report}
                            >
                                Download PDF
                            </button>

                            <button
                                type="button"
                                className="reports-refresh-btn"
                                onClick={downloadExcelReport}
                                disabled={loading || !report}
                            >
                                Export Excel
                            </button>

                            <button
                                type="button"
                                className="reports-refresh-btn"
                                onClick={() => fetchReports(
                                    appliedStartDate,
                                    appliedEndDate,
                                    selectedProjectId
                                )}
                                disabled={loading}
                            >
                                {loading ? "Refreshing..." : "Refresh Reports"}
                            </button>
                        </div>
                    </section>

                    <section className="reports-date-filter">
                        <div className="reports-date-filter-heading">
                            <div>
                                <h2>Report Filters</h2>
                                <p>
                                    {`Showing ${reportScopeLabel}. Select a project and date range for the report.`}
                                </p>
                            </div>
                        </div>

                        <div className="reports-filter-controls">
                            <div className="reports-date-controls">
                                <button
                                    type="button"
                                    className={`reports-refresh-btn ${selectedRange === "all" ? "active" : ""}`}
                                    onClick={applyAllTime}
                                    disabled={loading}
                                >
                                    All Time
                                </button>
                                <label>
                                    <span>Start date</span>
                                    <input
                                        type="date"
                                        value={customStartDate}
                                        max={customEndDate || undefined}
                                        onChange={(event) => setCustomStartDate(event.target.value)}
                                        disabled={loading}
                                    />
                                </label>
                                <label>
                                    <span>End date</span>
                                    <input
                                        type="date"
                                        value={customEndDate}
                                        min={customStartDate || undefined}
                                        max={formatDateForInput(new Date())}
                                        onChange={(event) => setCustomEndDate(event.target.value)}
                                        disabled={loading}
                                    />
                                </label>
                                <button
                                    type="button"
                                    className={`reports-refresh-btn ${selectedRange === "custom" ? "active" : ""}`}
                                    onClick={applyCustomRange}
                                    disabled={loading || !customStartDate || !customEndDate}
                                >
                                    Apply dates
                                </button>
                            </div>
                            <AppSelect
                                id="reports-project-filter"
                                label="Project"
                                className="reports-project-filter"
                                value={selectedProjectId}
                                onChange={handleProjectChange}
                                menuTitle="Choose a project"
                                disabled={loading || Boolean(projectLoadError)}
                                options={[
                                    {
                                        value: "",
                                        label: "All Projects",
                                        description: "Include every accessible project",
                                        mark: "ALL"
                                    },
                                    ...projects.map((project) => ({
                                        value: String(project._id),
                                        label: project.name,
                                        description: "Include this project"
                                    }))
                                ]}
                            />
                        </div>
                        {projectLoadError && (
                            <p className="reports-filter-error">{projectLoadError}</p>
                        )}
                    </section>

                    {loading ? (
                        <WorkspaceLoader label="Generating reports..." />
                    ) : error ? (
                        <div className="report-state-card">
                            <h2>Unable to load reports</h2>
                            <p>{error}</p>

                            <button
                                type="button"
                                className="reports-refresh-btn"
                                onClick={() => fetchReports(
                                    appliedStartDate,
                                    appliedEndDate,
                                    selectedProjectId
                                )}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : report ? (
                        <>
                            <section className="reports-section">
                                <div className="reports-section-heading">
                                    <h2>Project Overview</h2>
                                    <p>Workspace project summary</p>
                                </div>

                                <div className="reports-stats-grid reports-project-stats-grid">
                                    <StatCard
                                        label="Total Projects"
                                        value={report.projects.total}
                                        description="Accessible projects"
                                        accent="forest"
                                    />

                                    <StatCard
                                        label="Active Projects"
                                        value={report.projects.active}
                                        description="Currently active"
                                        accent="jade"
                                    />

                                    <StatCard
                                        label="Completed Projects"
                                        value={report.projects.completed}
                                        description="Successfully completed"
                                        accent="gold"
                                    />
                                </div>
                            </section>

                            <section className="reports-section">
                                <div className="reports-section-heading">
                                    <h2>Task Overview</h2>
                                    <p>Task status and completion summary</p>
                                </div>

                                <div className="reports-stats-grid reports-task-stats-grid">
                                    <StatCard
                                        label="Total Tasks"
                                        value={report.tasks.total}
                                        description="Tasks in your workspace"
                                        accent="forest"
                                    />

                                    <StatCard
                                        label="To Do"
                                        value={report.tasks.todo}
                                        description="Waiting to be started"
                                        accent="slate"
                                    />

                                    <StatCard
                                        label="In Progress"
                                        value={report.tasks.inProgress}
                                        description="Currently being worked on"
                                        accent="gold"
                                    />

                                    <StatCard
                                        label="Completed"
                                        value={report.tasks.completed}
                                        description="Finished tasks"
                                        accent="jade"
                                    />
                                </div>
                            </section>

                            <section className="reports-analytics-grid">
                                <article className="report-panel">
                                    <div className="reports-section-heading">
                                        <h2>Task Completion</h2>
                                        <p>Overall completion percentage</p>
                                    </div>

                                    <div className="completion-overview">
                                        <div
                                            className="completion-ring"
                                            style={{
                                                "--completion": `${report.completionPercentage}%`
                                            }}
                                        >
                                            <div className="completion-ring-inner">
                                                <strong>
                                                    {report.completionPercentage}%
                                                </strong>
                                                <span>Completed</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="completion-summary">
                                        <span>
                                            {report.tasks.completed} of {report.tasks.total} tasks completed
                                        </span>
                                    </div>
                                </article>

                                <article className="report-panel">
                                    <div className="reports-section-heading">
                                        <h2>Task Status Distribution</h2>
                                        <p>Breakdown by current status</p>
                                    </div>

                                    <div className="report-progress-list">
                                        <ProgressBar
                                            label="To Do"
                                            value={report.tasks.todo}
                                            total={report.tasks.total}
                                            color="todo"
                                        />

                                        <ProgressBar
                                            label="In Progress"
                                            value={report.tasks.inProgress}
                                            total={report.tasks.total}
                                            color="progress"
                                        />

                                        <ProgressBar
                                            label="Completed"
                                            value={report.tasks.completed}
                                            total={report.tasks.total}
                                            color="completed"
                                        />
                                    </div>
                                </article>
                            </section>

                            <section className="reports-section">
                                <div className="reports-section-heading">
                                    <h2>Task Priority Analysis</h2>
                                    <p>Distribution of tasks by priority</p>
                                </div>

                                <div className="reports-stats-grid priority-grid">
                                    <StatCard
                                        label="High Priority"
                                        value={report.priorities.high}
                                        description="Requires more attention"
                                        accent="coral"
                                    />

                                    <StatCard
                                        label="Medium Priority"
                                        value={report.priorities.medium}
                                        description="Normal priority tasks"
                                        accent="gold"
                                    />

                                    <StatCard
                                        label="Low Priority"
                                        value={report.priorities.low}
                                        description="Lower urgency tasks"
                                        accent="jade"
                                    />
                                </div>
                            </section>
                        </>
                    ) : null}
                </main>
            </div>
        </div>
    );
};

export default Reports;
