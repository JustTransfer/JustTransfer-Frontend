import { useState } from "react";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Tooltip from "@mui/material/Tooltip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";

import { useTranslation } from "react-i18next";
import { isSettingOutOfRange } from "../handlers/utils";

interface TransferSettingsProps {
    maxDownloads: number | "";
    onMaxDownloadsChange: (value: number | "") => void;
    lifetime: number | "";
    onLifetimeChange: (value: number | "") => void;
    maxDownloadsLimit?: number; // Upper limits allowed for the account (or for link transfers).
    maxLifetimeLimit?: number;
    isUpdate?: boolean; // New transfer form only.
    canSign?: boolean; // Sign toggle, new transfer form only.
    isSigned?: boolean;
    onSignedChange?: (isSigned: boolean) => void;
}

// Places a unit label right after the typed number
function unitAfterValue(value: number | "", unit: string) {
    if (value === "") return undefined;

    return (
        <InputAdornment
            position="end"
            sx={{
                position: "absolute",
                left: `calc(14px + ${String(value).length}ch + 0.5ch)`,
                pointerEvents: "none",
                m: 0,
            }}
        >
            {unit}
        </InputAdornment>
    );
}

const toValue = (raw: string): number | "" => (raw === "" ? "" : Number(raw));

export default function TransferSettings({
    maxDownloads,
    onMaxDownloadsChange,
    lifetime,
    onLifetimeChange,
    maxDownloadsLimit,
    maxLifetimeLimit,
    isUpdate = false,
    canSign = false,
    isSigned = false,
    onSignedChange,
}: TransferSettingsProps) {

    const { t } = useTranslation(["transfer"]);

    const [openSignWarning, setOpenSignWarning] = useState(false);

    const maxDownloadsInvalid = isSettingOutOfRange(maxDownloads, maxDownloadsLimit);
    const lifetimeInvalid = isSettingOutOfRange(lifetime, maxLifetimeLimit);

    const fields = (
        <Box
            sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 2,
            }}
        >
            <TextField
                label={t("transfer:maxDownloads")}
                name="maxDownloads"
                type="number"
                slotProps={{
                    htmlInput: { min: 1, max: maxDownloadsLimit },
                    input: {
                        endAdornment: unitAfterValue(maxDownloads, t("transfer:unitDownloads", { count: Number(maxDownloads) })),
                    },
                }}
                variant="outlined"
                fullWidth
                required
                value={maxDownloads}
                onChange={(e) => onMaxDownloadsChange(toValue(e.target.value))}
                error={maxDownloadsInvalid}
                helperText={maxDownloadsInvalid ? t("transfer:betweenDownloads", { max: maxDownloadsLimit }) : undefined}
            />

            <TextField
                label={t("transfer:lifetime")}
                name="lifetime"
                type="number"
                slotProps={{
                    htmlInput: { min: 1, max: maxLifetimeLimit },
                    input: {
                        endAdornment: unitAfterValue(lifetime, t("transfer:unitDays", { count: Number(lifetime) })),
                    },
                }}
                variant="outlined"
                fullWidth
                required
                value={lifetime}
                onChange={(e) => onLifetimeChange(toValue(e.target.value))}
                error={lifetimeInvalid}
                helperText={lifetimeInvalid ? t("transfer:betweenDays", { max: maxLifetimeLimit }) : undefined}
            />
        </Box>
    );

    if (isUpdate) {
        return fields;
    }

    return (
        <>
            <Accordion
                disableGutters
                elevation={0}
                sx={{
                    width: "100%",
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                    "&:before": {
                        display: "none",
                    },
                }}
            >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {t("transfer:settings")}
                    </Typography>
                </AccordionSummary>

                <AccordionDetails
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                    }}
                >
                    {fields}

                    {/* Sign transfer toggle */}
                    <Box
                        sx={{
                            p: { xs: 1.5, sm: 2 },
                            borderRadius: 2,
                            border: "1px solid",
                            borderColor: "divider",
                            textAlign: "left",
                        }}
                    >
                        <Tooltip
                            title={canSign ? "" : t("transfer:signIn")}
                            disableHoverListener={canSign}
                        >
                            <span style={{ display: "inline-flex" }}>
                                <FormControlLabel
                                    sx={{ m: 0, alignItems: "flex-start", gap: 1 }}
                                    control={
                                        <Switch
                                            checked={isSigned}
                                            disabled={!canSign}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setOpenSignWarning(true);
                                                } else {
                                                    onSignedChange?.(false);
                                                }
                                            }}
                                        />
                                    }
                                    label={
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                {t("transfer:sign")}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {canSign
                                                    ? t("transfer:signDescription")
                                                    : t("transfer:accountOnly")}
                                            </Typography>
                                        </Box>
                                    }
                                />
                            </span>
                        </Tooltip>
                    </Box>
                </AccordionDetails>
            </Accordion>

            {/* Sign warning dialog */}
            <Dialog
                open={openSignWarning}
                onClose={() => setOpenSignWarning(false)}
                maxWidth="xs"
                fullWidth
            >
                <DialogContent sx={{ pt: 4, px: 3.5, pb: 2 }}>
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2.5, textAlign: "center" }}>
                        <Box sx={{
                            width: 56, height: 56, borderRadius: "50%",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            backgroundColor: "#fff4e5",
                        }}>
                            <WarningAmberRoundedIcon sx={{ fontSize: 28, color: "#ed6c02" }} />
                        </Box>
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {t("transfer:emailVisible")}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {t("transfer:signWarning")}
                            </Typography>
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions sx={{ px: 3.5, pb: 3.5, pt: 1, gap: 1.5 }}>
                    <Button fullWidth variant="outlined" onClick={() => setOpenSignWarning(false)}>
                        {t("transfer:cancel")}
                    </Button>
                    <Button
                        fullWidth
                        variant="contained"
                        color="warning"
                        onClick={() => { onSignedChange?.(true); setOpenSignWarning(false); }}
                        autoFocus
                    >
                        {t("transfer:continue")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
