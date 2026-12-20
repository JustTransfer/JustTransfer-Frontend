import React, { useState, useRef } from "react";
import { Link as RouterLink } from "react-router";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import AddBoxIcon from '@mui/icons-material/AddBox';
import DescriptionIcon from '@mui/icons-material/Description';

import { useNotification } from "../hooks/useNotificationContext";
import { useLangPath } from "../hooks/useLangNavigate";
import PasswordChoice from "./passwordChoice";
import TransferSettings from "./transferSettings";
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

    const [downloads, setDownloads] = useState<number | "">(maxDownloads);
    const [lifetime, setLifetime] = useState<number | "">(maxLifetime);

    const [isUsingPassword, setIsUsingPassword] = useState(false);
    const [password, setPassword] = useState("");
    const [isStrong, setIsStrong] = useState(false);
    const [isSigned, setIsSigned] = useState(false);

    const canSign = type === "connected"; // Only allow signing for connected users

    const [errorReceiver, setErrorReceiver] = useState(false);

    const [errorPassword, setErrorPassword] = useState(false);
    const [errorWeakPassword, setErrorWeakPassword] = useState(false);

    const handlePasswordModeChange = (useManualPassword: boolean) => {
        setIsUsingPassword(useManualPassword);

        if (!useManualPassword) {
            setPassword("");
            setIsStrong(false);
            setErrorPassword(false);
            setErrorWeakPassword(false);
        }
    };

    const [isSending, setIsSending] = useState(false);
    const [progress, setProgress] = useState(0);
    const { speed, updateProgress, reset: resetSpeed } = useSpeedMeter(selectedFile?.size ?? 0);
    const [link, setLink] = useState("");
    const [openDialog, setOpenDialog] = useState(false);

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
        setDownloads(maxDownloads);
        setLifetime(maxLifetime);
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

                <PasswordChoice
                    isUsingPassword={isUsingPassword}
                    onModeChange={handlePasswordModeChange}
                    password={password}
                    onPasswordChange={setPassword}
                    onStrengthChange={setIsStrong}
                    errorPassword={errorPassword}
                    errorWeakPassword={errorWeakPassword}
                />

                <TransferSettings
                    maxDownloads={downloads}
                    onMaxDownloadsChange={setDownloads}
                    lifetime={lifetime}
                    onLifetimeChange={setLifetime}
                    maxDownloadsLimit={maxDownloads}
                    maxLifetimeLimit={maxLifetime}
                    canSign={canSign}
                    isSigned={isSigned}
                    onSignedChange={setIsSigned}
                />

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
        </>
    );
}
