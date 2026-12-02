import React, { useRef, useState } from "react";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import type { TooltipProps } from "@mui/material/Tooltip";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

interface InfoTooltipProps {
    title: string;
    /** Accessible label, when the title is not a good one (e.g. it changes constantly). */
    ariaLabel?: string;
    placement?: TooltipProps["placement"];
    iconSize?: number;
    color?: string;
}

/**
 * Info icon whose tooltip opens on hover/focus (desktop) and on a simple tap (touch),
 * instead of MUI's default long-press on touch devices.
 */
export default function InfoTooltip({
    title,
    ariaLabel,
    placement = "top",
    iconSize = 16,
    color = "text.secondary",
}: InfoTooltipProps) {
    const [open, setOpen] = useState(false);
    const lastPointerType = useRef<string>("mouse");

    const handleClick = (e: React.MouseEvent) => {
        // The icon often sits inside a FormControlLabel: don't toggle the control.
        e.preventDefault();
        e.stopPropagation();
        // With a mouse, hover already opened it: a click must not close it.
        setOpen((prev) => (lastPointerType.current === "mouse" ? true : !prev));
    };

    return (
        <ClickAwayListener onClickAway={() => setOpen(false)}>
            <Tooltip
                title={title}
                arrow
                placement={placement}
                open={open}
                onOpen={() => setOpen(true)}
                onClose={(e) => {
                    // Ignore mouseleave/blur events if the last pointer was not a mouse,
                    // to avoid closing the tooltip on touch devices when the user taps elsewhere.
                    const type = (e as Event).type;
                    if (lastPointerType.current !== "mouse" && (type === "mouseleave" || type === "blur")) return;
                    setOpen(false);
                }}
                disableTouchListener
            >
                <IconButton
                    size="small"
                    aria-label={ariaLabel ?? title}
                    onPointerEnter={(e) => { lastPointerType.current = e.pointerType; }}
                    onPointerDown={(e) => { lastPointerType.current = e.pointerType; }}
                    onClick={handleClick}
                    sx={{ p: 0.25, color }}
                >
                    <InfoOutlinedIcon sx={{ fontSize: iconSize }} />
                </IconButton>
            </Tooltip>
        </ClickAwayListener>
    );
}
