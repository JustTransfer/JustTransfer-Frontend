import { useEffect, useState } from "react";
import { useParams } from "react-router";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import Switch from "@mui/material/Switch";
import Tooltip from "@mui/material/Tooltip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import LinkIcon from "@mui/icons-material/Link";
import KeyIcon from "@mui/icons-material/Key";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import DownloadIcon from "@mui/icons-material/Download";
import DeleteIcon from "@mui/icons-material/Delete";
import SaveIcon from "@mui/icons-material/Save";
import PersonIcon from "@mui/icons-material/Person";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Collapse from "@mui/material/Collapse";

import { QRCodeSVG } from "qrcode.react";

import { useNotification } from "../hooks/useNotificationContext";
import { useServerConfig } from "../hooks/useServerConfig";
import { useAuth } from "../hooks/useAuth";
import { useLangNavigate } from "../hooks/useLangNavigate";
import Layout from "../components/layout";
import { getOneLinkMessageMetadata, getOneLinkMessage, updateMessageLink, updateLinkPassword } from "../handlers/crypto_link";
import { getSavedTransfers, addSavedTransfer } from "../handlers/crypto";
import { deleteLinkMessageAPI } from "../handlers/api_link";
import { deleteSavedTransferAPI } from "../handlers/api";
import { formatSize, formatCreated, relativeExpire, expireColor, genericDownloadFile } from "../handlers/utils";
import { frontendUrl } from "../handlers/config";
import PasswordStrength from "../components/passwordStrength";
import LinearProgressWithLabel from "../components/LinearProgressWithLabel";
import { useSpeedMeter } from "../handlers/useSpeedMeter";
import { useTranslation } from "react-i18next";


export default function TransferDetails() {
    const { t } = useTranslation(["transfer", "common", "errors", "auth"]);
    const { id } = useParams<{ id: string }>();
    const navigate = useLangNavigate();
    const theme = useTheme();
    const compact = useMediaQuery(theme.breakpoints.down("sm"));
    const stackedLayout = useMediaQuery(theme.breakpoints.down("md"));

    const { role, exportKey, getLatestKeys } = useAuth();
    const { config } = useServerConfig();
    const { success, error } = useNotification();

    const [keys, setKeys] = useState<any>(null);
    const [message, setMessage] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    const [includePasswordInLink, setIncludePasswordInLink] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    const [isUsingManualPassword, setIsUsingManualPassword] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");
    const [isNewPasswordStrong, setIsNewPasswordStrong] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [errorWeakNewPassword, setErrorWeakNewPassword] = useState(false);
    const [errorNewPasswordMismatch, setErrorNewPasswordMismatch] = useState(false);

    const [maxDownloads, setMaxDownloads] = useState<number | "">(0);
    const [lifetimeDays, setLifetimeDays] = useState<number | "">(0);
    const [saving, setSaving] = useState(false);

    const [downloadProgress, setDownloadProgress] = useState<number | undefined>(undefined);
    const { speed, updateProgress, reset: resetSpeed } = useSpeedMeter(message?.messageData?.file_size ?? 0);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);

    // Account-tier caps, used only to bound the inputs (not as their values)
    const maxDownloadsAccount = role === "premium" ? config?.max_downloads_connected_premium! : config?.max_downloads_connected!;
    const maxLifetimeAccount = role === "premium" ? config?.max_lifetime_connected_premium! : config?.max_lifetime_connected!;

    const contentCardSx = {
        width: "100%",
        maxWidth: 1400,
        mx: "auto",
        borderRadius: 4,
        border: "1px solid #f1e7ee",
        boxShadow: "0 18px 40px rgba(83, 24, 60, 0.08)",
        backgroundColor: "#ffffff",
        p: { xs: 2, md: 3, lg: 4 },
    };

    const headerCardSx = {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        pb: { xs: 2, md: 2.5 },
        mb: { xs: 2.5, md: 3.5 },
        borderBottom: "1px solid #f1e7ee",
    };

    const panelSx = {
        borderRadius: 3,
        border: "1px solid #f1e7ee",
        backgroundColor: "#fff7fb",
        p: { xs: 2, md: 3 },
    };

    async function loadTransfer() {
        if (!id || !exportKey) return;

        setLoading(true);
        setNotFound(false);

        try {
            const saved = await getSavedTransfers(exportKey);
            const entry = saved.find((s: any) => s.transfer_id === id);

            if (!entry) {
                setNotFound(true);
                setLoading(false);
                return;
            }

            const result = await getOneLinkMessageMetadata(entry.password, entry.transfer_id);

            const msg = {
                ...result,
                auth_key: entry.auth_key,
                password: entry.password,
                saved_transfer_id: entry.id,
            };

            setMessage(msg);
            setMaxDownloads(msg.messageData.max_downloads);
            setLifetimeDays(msg.messageData.lifetime ?? 0);
        } catch (e) {
            error(t("transfer:loadFailed", { error: e instanceof Error ? e.message : t("errors:errorUnknown") }));
            setNotFound(true);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadTransfer();
    }, [id, exportKey]);

    useEffect(() => {
        const fetchKeys = async () => {
            try {
                const latestKeys = await getLatestKeys();
                setKeys(latestKeys);
            } catch (err) {
                console.error("Failed to fetch latest keys:", err);
            }
        };

        fetchKeys();
    }, [getLatestKeys]);

    const link = includePasswordInLink && message?.password
        ? `${frontendUrl}/link-transfer/${id}#${message.password}`
        : `${frontendUrl}/link-transfer/${id}`;

    async function handleCopyLink() {
        try {
            await navigator.clipboard.writeText(link);
            success(t("transfer:copyLink"));
        } catch (e) {
            error(t("transfer:copyLinkFailed"));
        }
    }

    async function handleCopyPassword() {
        if (!message?.password) return;
        try {
            await navigator.clipboard.writeText(message.password);
            success(t("transfer:copyPassword"));
        } catch (e) {
            error(t("transfer:copyPasswordFailed"));
        }
    }

    const handlePasswordModeChange = (_event: React.MouseEvent<HTMLElement>, nextValue: string | null) => {
        if (nextValue === null) return;

        const manual = nextValue === "manual";
        setIsUsingManualPassword(manual);

        setNewPassword("");
        setConfirmNewPassword("");
        setIsNewPasswordStrong(false);
        setShowNewPassword(false);
        setErrorWeakNewPassword(false);
        setErrorNewPasswordMismatch(false);
    };

    const settingsChanged = message
        ? maxDownloads !== message.messageData.max_downloads || lifetimeDays !== (message.messageData.lifetime ?? 0)
        : false;

    const maxDownloadsInvalid = maxDownloads === "" || (maxDownloadsAccount ? maxDownloads < 1 || maxDownloads > maxDownloadsAccount : maxDownloads < 1);
    const lifetimeInvalid = lifetimeDays === "" || (maxLifetimeAccount ? lifetimeDays < 1 || lifetimeDays > maxLifetimeAccount : lifetimeDays < 1);

    async function handleSave() {
        if (!message || maxDownloads === "" || lifetimeDays === "") return;

        setSaving(true);
        try {
            const { nonce_filename, cfilename, mac, signature_metadata, signature } = await updateMessageLink(message.messageData.id, message.auth_key, message.AegisKey, message.MacKey, message.messageData.filename, maxDownloads, lifetimeDays, message.messageData.hash_file, message.messageData.file_id, message.messageData.chunk_size, message.messageData.creation_time, message.messageData.file_size, message.messageData.is_signed, keys.sign_private_key, keys.id);

            success(t("transfer:updated"));

            setMessage((prev: any) => ({
                ...prev,
                messageData: {
                    ...prev.messageData,

                    cfilename: cfilename,
                    nonce_filename: nonce_filename,
                    mac: mac,
                    max_downloads: maxDownloads,
                    lifetime: lifetimeDays,
                    signature_metadata: signature_metadata ?? prev.messageData.signature_metadata,
                    signature: signature ?? prev.messageData.signature,
                    sender_pub_key: signature ? keys.sign_public_key : prev.messageData.sender_pub_key,
                },
            }));
        } catch (e) {
            error(t("transfer:updateFailed", { error: e instanceof Error ? e.message : t("errors:errorUnknown") }));
        } finally {
            setSaving(false);
        }
    }

    async function handleChangePassword() {
        if (!message) return;

        let hasError = false;

        if (isUsingManualPassword) {
            if (!isNewPasswordStrong) {
                error(t("errors:errorWeakPassword"));
                setErrorWeakNewPassword(true);
                hasError = true;
            } else {
                setErrorWeakNewPassword(false);
            }

            if (newPassword !== confirmNewPassword) {
                error(t("errors:errorPasswordMismatch"));
                setErrorNewPasswordMismatch(true);
                hasError = true;
            } else {
                setErrorNewPasswordMismatch(false);
            }
        }

        if (hasError) return;

        setChangingPassword(true);
        try {
            const { auth_key, password } = await updateLinkPassword(
                message.messageData.id,
                message.auth_key,
                message.AegisKey,
                message.MacKey,
                isUsingManualPassword ? newPassword : undefined
            );

            await addSavedTransfer(
                message.messageData.id,
                password,
                exportKey!,
                auth_key,
                false
            );

            success(t("transfer:passwordUpdated"));

            setMessage((prev: any) => ({
                ...prev,
                auth_key,
                password,
            }));

            setNewPassword("");
            setConfirmNewPassword("");
            setIsNewPasswordStrong(false);
            setShowNewPassword(false);
        } catch (e) {
            error(t("transfer:passwordUpdateFailed", { error: e instanceof Error ? e.message : t("errors:errorUnknown") }));
        } finally {
            setChangingPassword(false);
        }
    }

    async function handleDownload() {
        if (!message) return;

        setDownloadProgress(0);
        resetSpeed();
        try {
            await genericDownloadFile({
                fileName: message.messageData.filename,
                download: (onChunk: any, onProgress: any) =>
                    getOneLinkMessage(message.AegisKey, message.MacKey, message.messageData, onChunk, onProgress),
                onProgress: (percent: number) => {
                    setDownloadProgress(percent);
                    updateProgress(percent);
                },
                onSuccess: () => {
                    success(t("common:msgFileDownloaded"));
                    setMessage((prev: any) => ({
                        ...prev,
                        messageData: {
                            ...prev.messageData,
                            number_downloads: prev.messageData.number_downloads + 1,
                        },
                    }));
                },
            });
        } catch (e) {
            error(t("transfer:actionFailed", { error: e instanceof Error ? e.message : t("errors:errorUnknown") }));
        } finally {
            setDownloadProgress(undefined);
        }
    }

    async function handleDelete() {
        if (!message) return;

        try {
            await deleteLinkMessageAPI(message.messageData.id, message.auth_key);
            await deleteSavedTransferAPI(message.saved_transfer_id);

            success(t("common:msgMessageDeleted"));
            navigate("/transfers");
        } catch (e) {
            error(t("transfer:actionFailed", { error: e instanceof Error ? e.message : t("errors:errorUnknown") }));
        }
    }

    const downloadsLeft = message ? message.messageData.max_downloads - message.messageData.number_downloads : 0;

    return (
        <Layout
            content={
                <Box sx={{
                    flex: 1,
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    flexDirection: "column",
                    gap: 3,
                    py: { xs: 3, md: 4 },
                    px: { xs: 1.5, sm: 2, md: 3 },
                }}>
                    {loading ? (
                        <Box sx={{ display: "flex", justifyContent: "center", pt: 8 }}>
                            <CircularProgress />
                        </Box>
                    ) : notFound || !message ? (
                        <Box sx={contentCardSx}>
                            <Typography variant="h6" sx={{ textAlign: "center", color: "#2b0f1f" }}>
                                {t("transfer:notFound")}
                            </Typography>
                            <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
                                <Button variant="contained" onClick={() => navigate("/transfers")}>
                                    {t("transfer:backToTransfers")}
                                </Button>
                            </Box>
                        </Box>
                    ) : (
                        <Box sx={contentCardSx}>
                            {/* Header */}
                            <Box sx={headerCardSx}>
                                <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                                    <IconButton onClick={() => navigate("/transfers")} aria-label={t("transfer:backToTransfers")}>
                                        <ArrowBackIcon />
                                    </IconButton>
                                    <Typography variant={compact ? "h6" : "h5"} sx={{ fontWeight: 700, color: "#2b0f1f" }}>
                                        {t("transfer:details")}
                                    </Typography>
                                </Stack>

                                {message.auth_key && (
                                    <IconButton color="primary" onClick={() => setOpenDeleteDialog(true)} aria-label={t("transfer:delete")}>
                                        <DeleteIcon />
                                    </IconButton>
                                )}
                            </Box>

                            {/* File summary */}
                            <Box sx={{ ...panelSx, mb: { xs: 3, md: 4 } }}>
                                <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 1.5, sm: 2 }} sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}>
                                    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
                                        <InsertDriveFileIcon color="primary" />
                                        <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                                            <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                                                {message.messageData.filename}
                                            </Typography>
                                            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                                                <PersonIcon sx={{ fontSize: 14, opacity: 0.7 }} />
                                                <Typography variant="caption" color="text.secondary">
                                                    {t("transfer:from")} <b>{message.messageData.sender}</b> • {t("transfer:sent")} {formatCreated(message.messageData.creation_time)}
                                                </Typography>
                                            </Stack>
                                        </Stack>
                                    </Stack>

                                    <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1, justifyContent: { xs: "flex-start", sm: "flex-end" } }}>
                                        <Chip size="small" label={formatSize(message.messageData.file_size)} />
                                        <Chip
                                            size="small"
                                            label={relativeExpire(message.messageData)}
                                            color={expireColor(message.messageData) === "error.main" ? "error" : expireColor(message.messageData) === "warning.main" ? "warning" : "default"}
                                        />
                                        <Chip
                                            size="small"
                                            label={t("transfer:downloadsRemaining", { count: downloadsLeft })}
                                            color={downloadsLeft <= 1 ? "warning" : "default"}
                                            variant={downloadsLeft <= 1 ? "filled" : "outlined"}
                                        />
                                    </Stack>
                                </Stack>
                            </Box>

                            {/* Body: two columns on md+, stacked on mobile */}
                            <Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 3, md: 5 }} sx={{ alignItems: "stretch" }}>

                                {/* Left column: Share */}
                                <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#2b0f1f" }}>
                                        {t("transfer:share")}
                                    </Typography>

                                    <Stack spacing={3} sx={{ alignItems: "center" }}>
                                        <Box sx={{ p: 2, borderRadius: 3, border: "1px solid #f1e7ee", backgroundColor: "#ffffff" }}>
                                            <QRCodeSVG value={link} size={compact ? 160 : 200} />
                                        </Box>

                                        <TextField
                                            fullWidth
                                            label={t("transfer:transferLink")}
                                            value={link}
                                            slotProps={{
                                                input: {
                                                    readOnly: true,
                                                    startAdornment: (
                                                        <InputAdornment position="start">
                                                            <LinkIcon />
                                                        </InputAdornment>
                                                    ),
                                                    endAdornment: (
                                                        <InputAdornment position="end">
                                                            <IconButton onClick={handleCopyLink} edge="end" size="small">
                                                                <ContentCopyIcon fontSize="small" />
                                                            </IconButton>
                                                        </InputAdornment>
                                                    ),
                                                }
                                            }}
                                        />

                                        {message.password && (
                                            <Box sx={{ width: "100%" }}>
                                                <FormControlLabel
                                                    sx={{
                                                        width: "100%",
                                                        m: 0,
                                                        justifyContent: "space-between",
                                                        px: 1.5,
                                                        py: 0.75,
                                                        borderRadius: 3,
                                                        border: "1px solid #f1e7ee",
                                                        backgroundColor: "#fff7fb",
                                                    }}
                                                    labelPlacement="start"
                                                    control={
                                                        <Switch
                                                            checked={includePasswordInLink}
                                                            onChange={(e) => setIncludePasswordInLink(e.target.checked)}
                                                        />
                                                    }
                                                    label={
                                                        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                                                            <Typography variant="body2" sx={{ fontWeight: 600, color: "#2b0f1f" }}>
                                                                {t("transfer:includePassword")}
                                                            </Typography>
                                                            <Tooltip
                                                                title={t("transfer:includePasswordHint")}
                                                                arrow
                                                                placement="top"
                                                                enterTouchDelay={0}
                                                                leaveTouchDelay={6000}
                                                            >
                                                                <IconButton
                                                                    size="small"
                                                                    aria-label={t("transfer:includePasswordHint")}
                                                                    onClick={(e) => e.preventDefault()}
                                                                    sx={{ p: 0.25, color: "text.secondary" }}
                                                                >
                                                                    <InfoOutlinedIcon sx={{ fontSize: 18 }} />
                                                                </IconButton>
                                                            </Tooltip>
                                                        </Stack>
                                                    }
                                                />

                                                <Collapse in={!includePasswordInLink} timeout={250}>
                                                    <Box sx={{ pt: 3 }}>
                                                        <TextField
                                                            fullWidth
                                                            label={t("auth:password")}
                                                            type={showPassword ? "text" : "password"}
                                                            value={message.password}
                                                            slotProps={{
                                                                input: {
                                                                    readOnly: true,
                                                                    startAdornment: (
                                                                        <InputAdornment position="start">
                                                                            <KeyIcon />
                                                                        </InputAdornment>
                                                                    ),
                                                                    endAdornment: (
                                                                        <InputAdornment position="end">
                                                                            <IconButton onClick={() => setShowPassword((p) => !p)} edge="end" size="small">
                                                                                {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                                                                            </IconButton>
                                                                            <IconButton onClick={handleCopyPassword} edge="end" size="small">
                                                                                <ContentCopyIcon fontSize="small" />
                                                                            </IconButton>
                                                                        </InputAdornment>
                                                                    ),
                                                                }
                                                            }}
                                                        />
                                                    </Box>
                                                </Collapse>
                                            </Box>
                                        )}

                                        {downloadProgress !== undefined ? (
                                            <LinearProgressWithLabel value={downloadProgress} speed={speed} />
                                        ) : (
                                            <Button
                                                fullWidth
                                                variant="contained"
                                                startIcon={<DownloadIcon />}
                                                onClick={handleDownload}
                                                disabled={downloadsLeft <= 0}
                                            >
                                                {t("transfer:download")}
                                            </Button>
                                        )}
                                    </Stack>
                                </Stack>

                                {stackedLayout ? (
                                    <Divider sx={{ width: "100%" }} />
                                ) : (
                                    <Divider orientation="vertical" flexItem sx={{ borderColor: "#f1e7ee" }} />
                                )}

                                {/* Right column: Manage */}
                                <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#2b0f1f" }}>
                                        {t("transfer:manage")}
                                    </Typography>

                                    {message.auth_key ? (
                                        <Stack spacing={3}>
                                            <Box sx={{ ...panelSx, backgroundColor: "#ffffff" }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                                                    {t("transfer:settings")}
                                                </Typography>

                                                <Stack spacing={2}>
                                                    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                                                        <TextField
                                                            label={t("transfer:maxDownloads")}
                                                            name="maxDownloads"
                                                            type="number"
                                                            slotProps={{ htmlInput: { min: 1, max: maxDownloadsAccount } }}
                                                            variant="outlined"
                                                            fullWidth
                                                            required
                                                            value={maxDownloads}
                                                            onChange={(e) => {
                                                                const v = e.target.value;
                                                                setMaxDownloads(v === "" ? "" : Number(v));
                                                            }}
                                                            error={maxDownloadsInvalid}
                                                            helperText={
                                                                maxDownloadsInvalid
                                                                    ? t("transfer:between", { max: maxDownloadsAccount })
                                                                    : maxDownloadsAccount
                                                                        ? t("transfer:maxAllowed", { value: maxDownloadsAccount })
                                                                        : undefined
                                                            }
                                                        />

                                                        <TextField
                                                            label={t("transfer:lifetime")}
                                                            name="lifetime"
                                                            type="number"
                                                            slotProps={{ htmlInput: { min: 1, max: maxLifetimeAccount } }}
                                                            variant="outlined"
                                                            fullWidth
                                                            required
                                                            value={lifetimeDays}
                                                            onChange={(e) => {
                                                                const v = e.target.value;
                                                                setLifetimeDays(v === "" ? "" : Number(v));
                                                            }}
                                                            error={lifetimeInvalid}
                                                            helperText={
                                                                lifetimeInvalid
                                                                    ? t("transfer:betweenDays", { max: maxLifetimeAccount })
                                                                    : maxLifetimeAccount
                                                                        ? t("transfer:maxDays", { value: maxLifetimeAccount })
                                                                        : undefined
                                                            }
                                                        />
                                                    </Stack>

                                                    <Button
                                                        fullWidth
                                                        variant="contained"
                                                        startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                                                        onClick={handleSave}
                                                        disabled={saving || !settingsChanged || maxDownloadsInvalid || lifetimeInvalid}
                                                    >
                                                        {t("transfer:saveChanges")}
                                                    </Button>
                                                </Stack>
                                            </Box>

                                            <Box sx={{ ...panelSx, backgroundColor: "#ffffff" }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                                                    {t("transfer:changePassword")}
                                                </Typography>

                                                <Stack spacing={2}>
                                                    <ToggleButtonGroup
                                                        exclusive
                                                        fullWidth
                                                        value={isUsingManualPassword ? "manual" : "auto"}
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
                                                        <ToggleButton value="auto" aria-label={t("transfer:auto")} sx={{ textAlign: "left", alignItems: "flex-start" }}>
                                                            <Box sx={{ width: "100%" }}>
                                                                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                                    {t("transfer:auto")}
                                                                </Typography>
                                                                <Typography variant="caption" color="text.secondary">
                                                                    {t("transfer:replacePassword")}
                                                                </Typography>
                                                            </Box>
                                                        </ToggleButton>
                                                        <ToggleButton value="manual" aria-label={t("transfer:manual")} sx={{ textAlign: "left", alignItems: "flex-start" }}>
                                                            <Box sx={{ width: "100%" }}>
                                                                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                                    {t("transfer:manual")}
                                                                </Typography>
                                                                <Typography variant="caption" color="text.secondary">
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

                                                    <Collapse in={isUsingManualPassword} unmountOnExit>
                                                        <Stack spacing={2}>
                                                            <TextField
                                                                label={t("auth:newPassword")}
                                                                name="newPassword"
                                                                type={showNewPassword ? "text" : "password"}
                                                                variant="outlined"
                                                                fullWidth
                                                                required
                                                                value={newPassword}
                                                                onChange={(e) => setNewPassword(e.target.value)}
                                                                error={errorWeakNewPassword}
                                                                helperText={errorWeakNewPassword ? t("errors:errorWeakPassword") : ""}
                                                                slotProps={{
                                                                    input: {
                                                                        endAdornment: (
                                                                            <InputAdornment position="end">
                                                                                <IconButton
                                                                                    aria-label={showNewPassword ? t("auth:hidePassword") : t("auth:showPassword")}
                                                                                    onClick={() => setShowNewPassword((p) => !p)}
                                                                                >
                                                                                    {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                                                                                </IconButton>
                                                                            </InputAdornment>
                                                                        ),
                                                                    },
                                                                }}
                                                            />

                                                            <PasswordStrength password={newPassword} onStrengthChange={setIsNewPasswordStrong} />

                                                            <TextField
                                                                label={t("auth:confirmNewPassword")}
                                                                name="confirmNewPassword"
                                                                type="password"
                                                                variant="outlined"
                                                                fullWidth
                                                                required
                                                                value={confirmNewPassword}
                                                                onChange={(e) => setConfirmNewPassword(e.target.value)}
                                                                error={errorNewPasswordMismatch}
                                                                helperText={errorNewPasswordMismatch ? t("errors:errorPasswordMismatch") : ""}
                                                            />
                                                        </Stack>
                                                    </Collapse>

                                                    <Button
                                                        fullWidth
                                                        variant="contained"
                                                        startIcon={changingPassword ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                                                        onClick={handleChangePassword}
                                                        disabled={changingPassword || (isUsingManualPassword && (!newPassword || !confirmNewPassword))}
                                                    >
                                                        {t("transfer:updatePassword")}
                                                    </Button>
                                                </Stack>
                                            </Box>
                                        </Stack>
                                    ) : (
                                        <Typography variant="body2" color="text.secondary">
                                            {t("transfer:noOwnerAccess")}
                                        </Typography>
                                    )}
                                </Stack>
                            </Stack>
                        </Box>
                    )}

                    <Dialog
                        open={openDeleteDialog}
                        onClose={() => setOpenDeleteDialog(false)}
                        maxWidth="xs"
                        fullWidth
                        slotProps={{
                            paper: {
                                sx: {
                                    borderRadius: 4,
                                    border: "1px solid #f1e7ee",
                                    boxShadow: "0 18px 40px rgba(83, 24, 60, 0.12)",
                                }
                            }
                        }}
                    >
                        <DialogContent sx={{ pt: 4, px: 3.5, pb: 2 }}>
                            <Stack spacing={2.5} sx={{ textAlign: "center", alignItems: "center" }}>
                                <Box sx={{
                                    width: 56, height: 56, borderRadius: "50%",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    backgroundColor: "#fdeceb",
                                }}>
                                    <WarningAmberRoundedIcon sx={{ fontSize: 28, color: "#d32f2f" }} />
                                </Box>
                                <Stack spacing={0.75}>
                                    <Typography variant="h6" sx={{ fontWeight: 700, color: "#2b0f1f" }}>
                                        {t("transfer:deleteTransferQuestion")}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {t("transfer:deleteTransferDescription")}
                                    </Typography>
                                </Stack>
                            </Stack>
                        </DialogContent>
                        <DialogActions sx={{ px: 3.5, pb: 3.5, pt: 1, gap: 1.5 }}>
                            <Button fullWidth variant="outlined" onClick={() => setOpenDeleteDialog(false)} sx={{ borderRadius: 2, borderColor: "#f1e7ee", color: "#2b0f1f" }}>
                                {t("transfer:cancel")}
                            </Button>
                            <Button
                                fullWidth
                                variant="contained"
                                color="error"
                                startIcon={<DeleteIcon />}
                                onClick={() => { setOpenDeleteDialog(false); handleDelete(); }}
                                sx={{ borderRadius: 2 }}
                                autoFocus
                            >
                                {t("transfer:delete")}
                            </Button>
                        </DialogActions>
                    </Dialog>
                </Box>
            } />
    );
}