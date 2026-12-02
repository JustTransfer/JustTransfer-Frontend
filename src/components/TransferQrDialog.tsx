import { useEffect, useState } from "react";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Switch from "@mui/material/Switch";
import Tooltip from "@mui/material/Tooltip";
import Collapse from "@mui/material/Collapse";
import FormControlLabel from "@mui/material/FormControlLabel";
import LinkIcon from "@mui/icons-material/Link";
import KeyIcon from "@mui/icons-material/Key";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTranslation } from "react-i18next";

import { QRCodeSVG } from "qrcode.react";

import { useNotification } from "../hooks/useNotificationContext";
import { frontendUrl } from "../handlers/config";

type Props = {
    open: boolean;
    onClose: () => void;
    transferId: string;
    password: string;
    title?: string;
    filename?: string;
    baseUrl?: string;
};

export default function TransferQrDialog({
    open,
    onClose,
    transferId,
    password,
    title,
    filename,
}: Props) {

    const { success, error } = useNotification();
    const { t } = useTranslation(["transfer", "auth"]);
    const dialogTitle = title ?? t("transfer:transferLink");

    const [includePasswordInLink, setIncludePasswordInLink] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    // Reset toggles each time the dialog opens
    useEffect(() => {
        if (open) {
            setIncludePasswordInLink(true);
            setShowPassword(false);
        }
    }, [open]);

    const link = includePasswordInLink && password
        ? `${frontendUrl}/link-transfer/${transferId}#${password}`
        : `${frontendUrl}/link-transfer/${transferId}`;

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(link);
            success(t("transfer:copyLink"));
        } catch (e) {
            error(e instanceof Error ? e.message : t("transfer:copyLinkFailed"));
        }
    };

    const handleCopyPassword = async () => {
        if (!password) return;
        try {
            await navigator.clipboard.writeText(password);
            success(t("transfer:copyPassword"));
        } catch (e) {
            error(e instanceof Error ? e.message : t("transfer:copyPasswordFailed"));
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="xs"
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
            <DialogTitle sx={{ pr: 6, fontWeight: 700, color: "#2b0f1f" }}>
                {dialogTitle}
                <IconButton
                    onClick={onClose}
                    sx={{ position: "absolute", right: 8, top: 8 }}
                >
                    <CloseIcon />
                </IconButton>
            </DialogTitle>

            <DialogContent>
                <Stack spacing={3} sx={{ pt: 1, alignItems: "center" }}>
                    {filename && (
                        <Typography sx={{ fontWeight: 600, textAlign: "center", overflowWrap: "anywhere" }}>
                            {filename}
                        </Typography>
                    )}

                    <Box
                        sx={{
                            p: 2,
                            borderRadius: 3,
                            border: "1px solid #f1e7ee",
                            backgroundColor: "#ffffff",
                        }}
                    >
                        <QRCodeSVG value={link} size={180} />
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

                    {password && (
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
                                        value={password}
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
                </Stack>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, flexWrap: "wrap", gap: 1 }}>
                <Button onClick={onClose} fullWidth variant="outlined" sx={{ borderRadius: 2 }}>
                    {t("transfer:close")}
                </Button>
            </DialogActions>
        </Dialog>
    );
}