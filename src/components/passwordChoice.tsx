import React, { useState } from "react";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Collapse from "@mui/material/Collapse";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import { useTranslation } from "react-i18next";
import PasswordStrength from "./passwordStrength";

interface PasswordChoiceProps {
    isUsingPassword: boolean;
    onModeChange: (useManualPassword: boolean) => void;
    password: string;
    onPasswordChange: (password: string) => void;
    onStrengthChange: (isStrong: boolean) => void;
    errorPassword: boolean;
    errorWeakPassword: boolean;
    /** Controlled confirm field; leave out to keep it uncontrolled (read through FormData). */
    confirmPassword?: string;
    onConfirmPasswordChange?: (confirmPassword: string) => void;
    /** Overrides for the defaults used by the file transfer form. */
    autoDescription?: string;
    passwordLabel?: string;
    confirmPasswordLabel?: string;
    /** Render without its own title and frame, to sit inside a panel that already has them. */
    embedded?: boolean;
}

export default function PasswordChoice({
    isUsingPassword,
    onModeChange,
    password,
    onPasswordChange,
    onStrengthChange,
    errorPassword,
    errorWeakPassword,
    confirmPassword,
    onConfirmPasswordChange,
    autoDescription,
    passwordLabel,
    confirmPasswordLabel,
    embedded = false,
}: PasswordChoiceProps) {

    const { t } = useTranslation(["transfer", "errors", "auth"]);

    const [showPassword, setShowPassword] = useState(false);
    const handleTogglePassword = () => {
        setShowPassword(prev => !prev);
    };

    const handlePasswordModeChange = (_event: React.MouseEvent<HTMLElement>, nextValue: string | null) => {
        if (nextValue === null) return; // Clicking the selected option keeps it selected

        const useManualPassword = nextValue === "manual";
        if (!useManualPassword) {
            setShowPassword(false);
        }
        onModeChange(useManualPassword);
    };

    return (
        <Box sx={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            textAlign: "left",
            gap: 1,
            ...(!embedded && {
                p: { xs: 1.5, sm: 2 },
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                backgroundColor: "background.paper",
            }),
        }}>
            {!embedded && (
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {t("transfer:passwordChoice")}
                </Typography>
            )}
            <ToggleButtonGroup
                exclusive
                fullWidth
                value={isUsingPassword ? "manual" : "auto"}
                onChange={handlePasswordModeChange}
                sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 1,
                    "& .MuiToggleButtonGroup-grouped": {
                        border: 0,
                        borderRadius: 2,
                        textTransform: "none",
                        px: { xs: 1, sm: 2 },
                        py: { xs: 1, sm: 1.25 },
                        width: "100%",
                    },
                }}
            >
                <ToggleButton value="auto" aria-label={t("transfer:useGeneratedPassword")} sx={{ textAlign: "left", alignItems: "flex-start" }}>
                    <Box sx={{ width: "100%" }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {t("transfer:auto")}
                        </Typography>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", lineHeight: 1.8 }}
                        >
                            {autoDescription ?? t("transfer:autoDescription")}
                        </Typography>
                    </Box>
                </ToggleButton>

                <ToggleButton value="manual" aria-label={t("transfer:setPasswordManually")} sx={{ textAlign: "left", alignItems: "flex-start" }}>
                    <Box sx={{ width: "100%" }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {t("transfer:manual")}
                        </Typography>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", lineHeight: 1.8 }}
                        >
                            {t("transfer:manualDescription")}
                        </Typography>
                    </Box>
                </ToggleButton>
            </ToggleButtonGroup>

            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, px: 0.5 }}>
                <InfoOutlinedIcon sx={{ fontSize: 18, mt: "1px", color: "text.secondary" }} />
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                    {t("transfer:passwordChoiceHint")}
                </Typography>
            </Box>

            <Collapse in={isUsingPassword} unmountOnExit>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <TextField label={passwordLabel ?? t("auth:password")} name="password" type={showPassword ? "text" : "password"} variant="outlined" fullWidth required
                        value={password}
                        onChange={(e) => onPasswordChange(e.target.value)}
                        error={errorWeakPassword}
                        helperText={errorWeakPassword ? t("errors:errorWeakPassword") : ""}
                        slotProps={{
                            input: {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                            aria-label={showPassword ? t("auth:hidePassword") : t("auth:showPassword")}
                                            onClick={handleTogglePassword}
                                        >
                                            {showPassword ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />

                    <PasswordStrength password={password} onStrengthChange={onStrengthChange} />

                    <TextField label={confirmPasswordLabel ?? t("auth:confirmPassword")} name="confirmPassword" type="password" variant="outlined" fullWidth required
                        value={confirmPassword}
                        onChange={onConfirmPasswordChange && ((e) => onConfirmPasswordChange(e.target.value))}
                        error={errorPassword}
                        helperText={errorPassword ? t("errors:errorPasswordMismatch") : ""}
                    />
                </Box>
            </Collapse>
        </Box>
    );
}
