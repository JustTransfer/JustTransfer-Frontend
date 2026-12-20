import React, { useState, useRef } from "react";
import { Link as RouterLink } from "react-router";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Collapse from "@mui/material/Collapse";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import AddBoxIcon from '@mui/icons-material/AddBox';
import DescriptionIcon from '@mui/icons-material/Description';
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
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

import { useNotification } from "../hooks/useNotificationContext";
import { useLangPath } from "../hooks/useLangNavigate";
import PasswordStrength from "./passwordStrength";
import AcceptTermsService from "./acceptTermsService";
import { formatSize, parseTransferLink } from "../handlers/utils";
import TransferQrDialog from "./TransferQrDialog";
import LinearProgressWithLabel from "./LinearProgressWithLabel";
import { useSpeedMeter } from "../handlers/useSpeedMeter";
import { useTranslation } from "react-i18next";


type CommonProps = {
    maxFileSize: number;
    maxDownloads: number;
    maxLifetime: number;
};

type FileTransferFormProps =
    | (CommonProps & {
        type: "link";
        onSubmit: (
            data: {
                password: string;
                file: File;
                lifetime: number;
                maxDownloads: number;
            },
            onProgress: (percent: number) => void
        ) => Promise<string | void>;
    })
    | (CommonProps & {
        type: "connected";
        onSubmit: (
            data: {
                password: string;
                file: File;
                lifetime: number;
                maxDownloads: number;
                receiver_email?: string;
                isSigned: boolean;
            },
            onProgress: (percent: number) => void
        ) => Promise<string | void>;
    });

export default function FileTransferForm({ type, maxFileSize, maxDownloads, maxLifetime, onSubmit }: FileTransferFormProps) {

    const { success, error } = useNotification();
    const { t } = useTranslation(["transfer", "errors", "auth"]);
    const langPath = useLangPath();

    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isDragging, setIsDragging] = useState(false);

    const [downloadsValue, setDownloadsValue] = useState(String(maxDownloads));
    const [lifetimeValue, setLifetimeValue] = useState(String(maxLifetime));

    // Same rule as the transfer details page: empty, below 1 or above the max is invalid.
    const isOutOfRange = (value: string, max: number) =>
        value === "" || Number(value) < 1 || (!!max && Number(value) > max);

    // Places a unit label right after the typed number (Roboto digits are 1ch wide),
    // so it stays next to the value instead of after the native spin buttons.
    const unitAfterValue = (value: string, unit: string) =>
        value === "" ? undefined : (
            <InputAdornment
                position="end"
                sx={{
                    position: "absolute",
                    left: `calc(14px + ${value.length}ch + 0.5ch)`,
                    pointerEvents: "none",
                    m: 0,
                }}
            >
                {unit}
            </InputAdornment>
        );

    const [isUsingPassword, setIsUsingPassword] = useState(false);
    const [password, setPassword] = useState("");
    const [isStrong, setIsStrong] = useState(false);
    const [isSigned, setIsSigned] = useState(false);

    const canSign = type === "connected"; // Only allow signing for connected users

    const [errorReceiver, setErrorReceiver] = useState(false);

    const [errorPassword, setErrorPassword] = useState(false);
    const [errorWeakPassword, setErrorWeakPassword] = useState(false);

    const [openSignWarning, setOpenSignWarning] = useState(false);

    const [isSending, setIsSending] = useState(false);
    const [progress, setProgress] = useState(0);
    const { speed, updateProgress, reset: resetSpeed } = useSpeedMeter(selectedFile?.size ?? 0);
    const [link, setLink] = useState("");
    const [openDialog, setOpenDialog] = useState(false);

    const [showPassword, setShowPassword] = useState(false);
    const handleTogglePassword = () => {
        setShowPassword(prev => !prev);
    };

    const handlePasswordModeChange = (_event: React.MouseEvent<HTMLElement>, nextValue: string | null) => {
        const useManualPassword = nextValue === "manual";
        setIsUsingPassword(useManualPassword);

        if (!useManualPassword) {
            setPassword("");
            setIsStrong(false);
            setShowPassword(false);
            setErrorPassword(false);
            setErrorWeakPassword(false);
        }
    };

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const formRef = useRef<HTMLFormElement | null>(null);

    const [acceptedTerms, setAcceptedTerms] = useState(false);

    const handleIconClick = () => fileInputRef.current?.click();

    const processFile = (file: File) => {
        if (maxFileSize && file.size > maxFileSize) {
            error(t("transfer:fileTooLarge", { size: formatSize(maxFileSize) }));
            return;
        }
        setSelectedFile(file);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        processFile(file);
    };

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();

        if (!isDragging) {
            setIsDragging(true);
        }
    };

    const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);

        const file = event.dataTransfer.files?.[0];
        if (!file) return;

        processFile(file);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setLink("");
        setSelectedFile(null);
        setProgress(0);
        resetSpeed();
        setIsSending(false);
        formRef.current?.reset();
        setPassword("");
        setIsStrong(false);
        setAcceptedTerms(false);
        setIsSigned(false);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedFile) {
            error(t("transfer:noFile"));
            return;
        }
        const form = event.currentTarget;
        const formData = new FormData(form);

        let data: any = {
            file: selectedFile,
            lifetime: Number(formData.get("lifetime")),
            maxDownloads: Number(formData.get("maxDownloads")),
            isSigned: isSigned && canSign,
        };


        const password = formData.get("password") as string;
        const confirm = formData.get("confirmPassword") as string;

        let hasError = false;

        if (type === "link" && !acceptedTerms) {
            error(t("errors:errorTermsServicesNotAccepted"));
            hasError = true;
        }

        // Validate password fields if using password
        if (isUsingPassword) {
            if (!isStrong) {
                error(t("errors:errorWeakPassword"));
                setErrorWeakPassword(true);
                hasError = true;
            } else {
                setErrorWeakPassword(false);
            }

            if (password !== confirm) {
                error(t("errors:errorPasswordMismatch"));
                setErrorPassword(true);
                hasError = true;
            } else {
                setErrorPassword(false);
            }
        }

        if (hasError) {
            return;
        }

        setErrorPassword(false);
        if (isUsingPassword) {
            data.password = password;
        } else {
            data.password = undefined; // Let the backend generate a random password
        }

        // Get the email of the receiver if provided
        data.receiver_email = (formData.get("receiver") as string) || undefined;

        try {
            setIsSending(true);
            setProgress(0);
            resetSpeed();

            const result = await onSubmit(data, (percent) => {
                setProgress(percent);
                updateProgress(percent);
            }
            );
            setLink(result!);
            setOpenDialog(true);
            success(t("transfer:fileUploaded"));

        } catch (e: any) {
            if (e?.message === t("errors:errorUserNotFound")) {
                setErrorReceiver(true);
            } else {
                setErrorReceiver(false);
            }

            error(e instanceof Error ? e.message : t("errors:errorUnknown"));

            // Only reset sending state and progress
            setIsSending(false);
            setProgress(0);
        }
    };

    return (
        <>
            < Box
                component="form"
                ref={formRef}
                onSubmit={handleSubmit}
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: { xs: 2, sm: 3 },
                    mt: 1,
                    p: 1,
                    width: "100%",
                }
                }
            >

                <input
                    type="file"
                    ref={fileInputRef}
                    aria-label={t("transfer:selectFile")}
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                />

                <Box
                    onClick={handleIconClick}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    sx={{
                        width: "100%",
                        border: "2px dashed",
                        borderColor: isDragging ? "primary.main" : "grey.400",
                        backgroundColor: isDragging ? "primary.50" : "action.hover",
                        borderRadius: 3,
                        p: { xs: 2, sm: 4 },
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        gap: 1,
                        minHeight: { xs: 150, sm: 190 },
                        transition: "0.2s",
                    }}
                >

                    {selectedFile ? (
                        <>
                            <DescriptionIcon sx={{ fontSize: { xs: 56, sm: 80 }, color: "primary.main" }} />
                            <Typography variant="body2" color="subtitle1" sx={{ fontWeight: "bold", wordBreak: "break-word" }}>
                                {`${selectedFile.name} (${formatSize(selectedFile.size)})`}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: "0.78rem", sm: "0.875rem" } }}>
                                {t("transfer:changeFile")}
                            </Typography>
                        </>

                    ) : (
                        <>
                            <AddBoxIcon sx={{ fontSize: { xs: 56, sm: 80 }, color: "primary.main" }} />
                            <Typography variant="subtitle1" sx={{ fontWeight: "bold", fontSize: { xs: "1rem", sm: "1.1rem" } }}>
                                {t("transfer:addFile")}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: "0.78rem", sm: "0.875rem" } }}>
                                {t("transfer:allowed", { size: formatSize(maxFileSize) })}
                            </Typography>
                        </>
                    )}
                </Box>

                <TextField
                    label={t("transfer:recipient")}
                    name="receiver"
                    type="email"
                    fullWidth
                    disabled={type === "link"}
                    error={errorReceiver}
                    helperText={
                        type === "connected"
                            ? t("transfer:recipientOptional")
                            : t("transfer:registeredOnly")
                    }
                />

                <Box sx={{
                    display: "flex",
                    flexDirection: "column",
                    width: "100%",
                    textAlign: "left",
                    gap: 1,
                    p: { xs: 1.5, sm: 2 },

                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: "divider",
                    backgroundColor: "background.paper",
                }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        {t("transfer:passwordChoice")}
                    </Typography>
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
                                    {t("transfer:autoDescription")}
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
                            <TextField label={t("auth:password")} name="password" type={showPassword ? "text" : "password"} variant="outlined" fullWidth required
                                onChange={(e) => setPassword(e.target.value)}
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

                            <PasswordStrength password={password} onStrengthChange={setIsStrong} />

                            <TextField label={t("auth:confirmPassword")} name="confirmPassword" type="password" variant="outlined" fullWidth required
                                error={errorPassword}
                                helperText={errorPassword ? t("errors:errorPasswordMismatch") : ""}
                            />
                        </Box>
                    </Collapse>
                </Box>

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
                                    htmlInput: { min: 1, max: maxDownloads },
                                    input: {
                                        endAdornment: unitAfterValue(downloadsValue, t("transfer:unitDownloads", { count: Number(downloadsValue) })),
                                    },
                                }}
                                variant="outlined"
                                fullWidth
                                required
                                defaultValue={maxDownloads}
                                onChange={(e) => setDownloadsValue(e.target.value)}
                                error={isOutOfRange(downloadsValue, maxDownloads)}
                                helperText={
                                    isOutOfRange(downloadsValue, maxDownloads)
                                        ? t("transfer:between", { max: maxDownloads })
                                        : undefined
                                }
                            />

                            <TextField
                                label={t("transfer:lifetime")}
                                name="lifetime"
                                type="number"
                                slotProps={{
                                    htmlInput: { min: 1, max: maxLifetime },
                                    input: {
                                        endAdornment: unitAfterValue(lifetimeValue, t("transfer:unitDays", { count: Number(lifetimeValue) })),
                                    },
                                }}
                                variant="outlined"
                                fullWidth
                                required
                                defaultValue={maxLifetime}
                                onChange={(e) => setLifetimeValue(e.target.value)}
                                error={isOutOfRange(lifetimeValue, maxLifetime)}
                                helperText={
                                    isOutOfRange(lifetimeValue, maxLifetime)
                                        ? t("transfer:betweenDays", { max: maxLifetime })
                                        : undefined
                                }
                            />
                        </Box>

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
                                                        setIsSigned(false);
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

                {
                    type === "link" ? (
                        <AcceptTermsService
                            accepted={acceptedTerms}
                            onChange={setAcceptedTerms}
                            disabled={isSending}
                        />
                    ) : (
                        null
                    )
                }


                {isSending ? (
                    <LinearProgressWithLabel value={progress} speed={speed} />
                ) : (
                    <Button type="submit" variant="contained" fullWidth>{t("transfer:getLink")}</Button>
                )}

                {
                    type === "link" ? (
                        <Typography variant="body2"
                            sx={{
                                color: "#7a6474",
                                mt: { xs: -1, sm: -2 },
                                textAlign: "center"
                            }}>
                            {t("transfer:notifyPrompt")}
                            <br />
                            <RouterLink to={langPath("/register")}>{t("transfer:createAccount")}</RouterLink> {t("auth:and")} <RouterLink to={langPath("/login")}>{t("transfer:login")}</RouterLink>.
                        </Typography>
                    ) : (
                        null
                    )
                }
            </Box >

            {/* Dialog with link pop up */}
            <TransferQrDialog
                open={openDialog}
                onClose={handleCloseDialog}
                title={t("transfer:linkReady")}
                {...parseTransferLink(link)}
            />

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
                        onClick={() => { setIsSigned(true); setOpenSignWarning(false); }}
                        autoFocus
                    >
                        {t("transfer:continue")}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
