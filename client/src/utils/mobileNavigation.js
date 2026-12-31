export const MOBILE_NAVIGATION_TOGGLE_EVENT = "taskflow:mobile-navigation-toggle";
export const MOBILE_NAVIGATION_CLOSE_EVENT = "taskflow:mobile-navigation-close";
export const MOBILE_NAVIGATION_STATE_EVENT = "taskflow:mobile-navigation-state";

export const toggleMobileNavigation = () => {
    window.dispatchEvent(new Event(MOBILE_NAVIGATION_TOGGLE_EVENT));
};

export const closeMobileNavigation = () => {
    window.dispatchEvent(new Event(MOBILE_NAVIGATION_CLOSE_EVENT));
};

export const publishMobileNavigationState = (isOpen) => {
    window.dispatchEvent(
        new CustomEvent(MOBILE_NAVIGATION_STATE_EVENT, { detail: isOpen })
    );
};
