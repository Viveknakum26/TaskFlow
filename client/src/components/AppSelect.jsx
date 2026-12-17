import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const AppSelect = ({
    id,
    label,
    ariaLabel,
    value,
    options = [],
    onChange,
    disabled = false,
    required = false,
    className = "",
    variant = "default",
    menuTitle,
    showMarks = true,
    placeholder = "Select an option"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [menuPosition, setMenuPosition] = useState(null);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const activeOptionRef = useRef(null);
    const selectedOption =
        options.find((option) => String(option.value) === String(value)) ||
        options[0] ||
        { value: "", label: placeholder };
    const selectedLabel = String(selectedOption.label ?? placeholder);
    const selectedIndex = Math.max(
        options.findIndex((option) => String(option.value) === String(value)),
        0
    );
    const safeActiveIndex = Math.min(
        activeIndex,
        Math.max(options.length - 1, 0)
    );

    const getMenuPosition = useCallback(() => {
        const trigger = triggerRef.current;
        if (!trigger) return null;

        const rect = trigger.getBoundingClientRect();
        const viewportPadding = 8;
        const minimumWidth =
            variant === "kanban" ? 160 : variant === "compact" ? 180 : 220;
        const maximumWidth =
            variant === "kanban" ? 220 : variant === "compact" ? 260 : 360;
        const width = Math.min(
            Math.max(rect.width, minimumWidth),
            maximumWidth,
            window.innerWidth - viewportPadding * 2
        );
        const left = Math.max(
            viewportPadding,
            Math.min(rect.left, window.innerWidth - width - viewportPadding)
        );
        const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
        const aboveGap = label ? 28 : viewportPadding;
        const spaceAbove = rect.top - aboveGap;
        const preferredHeight = Math.min(300, options.length * 49 + 55);
        const opensAbove =
            spaceBelow < Math.min(preferredHeight, 180) &&
            spaceAbove > spaceBelow;
        const availableSpace = opensAbove ? spaceAbove : spaceBelow;

        return {
            left,
            width,
            maxHeight: Math.max(80, Math.min(320, availableSpace - viewportPadding)),
            ...(opensAbove
                ? { bottom: window.innerHeight - rect.top + aboveGap }
                : { top: rect.bottom + viewportPadding })
        };
    }, [label, options.length, variant]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handlePointerDown = (event) => {
            if (
                !rootRef.current?.contains(event.target) &&
                !menuRef.current?.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        const updateMenuPosition = () => {
            setMenuPosition(getMenuPosition());
        };

        document.addEventListener("pointerdown", handlePointerDown);
        window.addEventListener("resize", updateMenuPosition);
        window.addEventListener("scroll", updateMenuPosition, true);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            window.removeEventListener("resize", updateMenuPosition);
            window.removeEventListener("scroll", updateMenuPosition, true);
        };
    }, [getMenuPosition, isOpen]);

    useEffect(() => {
        if (isOpen) {
            activeOptionRef.current?.scrollIntoView({ block: "nearest" });
        }
    }, [activeIndex, isOpen]);

    const openMenu = () => {
        setActiveIndex(selectedIndex);
        setMenuPosition(getMenuPosition());
        setIsOpen(true);
    };

    const selectOption = (option) => {
        onChange(option.value);
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    const handleKeyDown = (event) => {
        if (event.key === "Escape" && isOpen) {
            event.preventDefault();
            setIsOpen(false);
            return;
        }

        if (event.key === "Tab") {
            setIsOpen(false);
            return;
        }

        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();

            if (!isOpen) {
                openMenu();
                return;
            }

            if (options.length === 0) return;

            const direction = event.key === "ArrowDown" ? 1 : -1;
            setActiveIndex((current) =>
                (current + direction + options.length) % options.length
            );
            return;
        }

        if (event.key === "Home" || event.key === "End") {
            if (!isOpen || options.length === 0) return;
            event.preventDefault();
            setActiveIndex(event.key === "Home" ? 0 : options.length - 1);
            return;
        }

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();

            if (!isOpen) {
                openMenu();
                return;
            }

            const option = options[safeActiveIndex];
            if (option && !option.disabled) selectOption(option);
        }
    };

    const rootClassName = [
        "app-select",
        `app-select--${variant}`,
        className,
        isOpen ? "is-open" : "",
        disabled ? "is-disabled" : ""
    ].filter(Boolean).join(" ");

    const menu = isOpen && menuPosition && (
        <div
            ref={menuRef}
            className={`app-select-menu app-select-menu--${variant}`}
            style={menuPosition}
        >
            <div className="app-select-menu-heading">
                <span>
                    {menuTitle || (label ? `Choose ${label.toLowerCase()}` : "Choose an option")}
                </span>
                <span>
                    {options.length} {options.length === 1 ? "option" : "options"}
                </span>
            </div>

            <div
                className="app-select-options"
                id={`${id}-listbox`}
                role="listbox"
                aria-labelledby={label ? `${id}-label` : undefined}
                aria-label={!label ? ariaLabel : undefined}
            >
                {options.map((option, index) => {
                    const isSelected =
                        String(option.value) === String(value);
                    const isActive = index === safeActiveIndex;
                    const optionLabel = String(option.label ?? "");
                    const mark =
                        option.mark || optionLabel.trim().charAt(0).toUpperCase();

                    return (
                        <div
                            key={String(option.value)}
                            ref={isActive ? activeOptionRef : undefined}
                            id={`${id}-option-${index}`}
                            className={`app-select-option ${
                                isSelected ? "is-selected" : ""
                            } ${isActive ? "is-active" : ""}`}
                            role="option"
                            aria-selected={isSelected}
                            aria-disabled={option.disabled || undefined}
                            onMouseMove={() => setActiveIndex(index)}
                            onClick={() => {
                                if (!option.disabled) selectOption(option);
                            }}
                        >
                            {showMarks && (
                                <span className="app-select-mark" aria-hidden="true">
                                    {mark}
                                </span>
                            )}
                            <span className="app-select-option-copy">
                                <span>{optionLabel}</span>
                                {option.description && (
                                    <small>{option.description}</small>
                                )}
                            </span>
                            <span
                                className="app-select-check"
                                aria-hidden="true"
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div className={rootClassName} ref={rootRef}>
            {label && (
                <label
                    className="app-select-label"
                    id={`${id}-label`}
                    htmlFor={id}
                >
                    {label}
                    {required && <span aria-hidden="true"> *</span>}
                </label>
            )}

            <button
                ref={triggerRef}
                id={id}
                type="button"
                className="app-select-trigger"
                role="combobox"
                aria-labelledby={label ? `${id}-label ${id}-value` : undefined}
                aria-label={!label ? (ariaLabel || placeholder) : undefined}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={`${id}-listbox`}
                aria-activedescendant={
                    isOpen ? `${id}-option-${safeActiveIndex}` : undefined
                }
                aria-required={required || undefined}
                disabled={disabled}
                onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
                onKeyDown={handleKeyDown}
            >
                {showMarks && (
                    <span className="app-select-mark app-select-trigger-mark" aria-hidden="true">
                        {selectedOption.mark ||
                            selectedLabel.trim().charAt(0).toUpperCase()}
                    </span>
                )}
                <span className="app-select-value" id={`${id}-value`}>
                    {selectedLabel}
                </span>
                <span className="app-select-chevron" aria-hidden="true" />
            </button>

            {typeof document !== "undefined" && createPortal(menu, document.body)}
        </div>
    );
};

export default AppSelect;
