import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CheckIcon from "@mui/icons-material/Check";

import { useServerConfig } from "../hooks/useServerConfig";
import { useLangNavigate } from "../hooks/useLangNavigate";
import { formatSize } from "../handlers/utils";
import { emailAddress } from "../handlers/config";

export type Plan = "user" | "premium";

export type PricingProps = {
    isLoggedIn: boolean;
    currentPlan?: Plan;
    currentPeriodEnd?: string | null;
    onSelectPlan?: (plan: Plan) => void;
    headingId?: string;
};

type Stat = { label: string; value: string | number };

type PlanTileProps = {
    title: string;
    price: ReactNode;
    tagline: string;
    stats: Stat[];
    // Label of the plan this one builds on ("Everything in X, plus:")
    inherits?: string;
    features: string[];
    highlighted?: boolean;
    badge?: ReactNode;
    status?: ReactNode;
    action?: ReactNode;
};

function PlanTile({ title, price, tagline, stats, inherits, features, highlighted, badge, status, action }: PlanTileProps) {
    const { t } = useTranslation("pricing");

    return (
        <Box
            sx={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                gap: 2,
                p: { xs: 2.5, md: 3 },
                borderRadius: 4,
                border: "1px solid",
                borderColor: highlighted ? "primary.main" : "#ead3e1",
                backgroundColor: highlighted ? "#fff0f8" : "#ffffff",
                boxShadow: highlighted ? "0 20px 50px rgba(83, 24, 60, 0.18)" : "0 10px 30px rgba(83, 24, 60, 0.08)",
                flex: { xs: "1 1 100%", sm: "1 1 280px", lg: "1 1 0" },
                minWidth: 0,
            }}
        >
            {badge}

            <Box>
                <Typography variant="h6" component="h3" sx={{ fontWeight: 600 }}>
                    {title}
                </Typography>
                <Box sx={{ minHeight: 48, display: "flex", alignItems: "center" }}>
                    {price}
                </Box>
                <Typography variant="body2" sx={{ color: "#7a6474", minHeight: { lg: 40 } }}>
                    {tagline}
                </Typography>
            </Box>

            {/* Limits: same rows in every tile so plans compare at a glance */}
            <Box component="dl" sx={{ m: 0, minHeight: { lg: 4 * 30 } }}>
                {stats.map(({ label, value }) => (
                    <Box
                        key={label}
                        sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 1,
                            py: 0.5,
                            borderBottom: "1px dashed #ecd9e4",
                        }}
                    >
                        <Typography component="dt" variant="body2" sx={{ color: "#7a6474" }}>{label}</Typography>
                        <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 700, textAlign: "right" }}>{value}</Typography>
                    </Box>
                ))}
            </Box>

            {/* Only what this plan adds on top of the previous one */}
            <Box sx={{ flexGrow: 1 }}>
                {inherits && (
                    <Typography variant="caption" component="p" sx={{ fontWeight: 600, color: "#9a7f8f", mb: 1 }}>
                        {t("everythingIn", { plan: inherits })}
                    </Typography>
                )}
                <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 0.75 }}>
                    {features.map((feature) => (
                        <Typography key={feature} component="li" variant="body2" sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
                            <CheckIcon sx={{ fontSize: 18, color: "primary.main", mt: "1px", flexShrink: 0 }} />
                            {feature}
                        </Typography>
                    ))}
                </Box>
            </Box>

            {status}
            {action}
        </Box>
    );
}

export default function Pricing({ isLoggedIn, currentPlan, currentPeriodEnd, onSelectPlan, headingId }: PricingProps) {

    const { t } = useTranslation(["pricing", "auth"]);

    const navigate = useLangNavigate();
    const { config } = useServerConfig();

    const maxWidthPage = 1400;

    const show = (value: number | undefined, formatter?: (value: number) => string) => {
        if (!config || value === undefined) {
            return "...";
        }
        return formatter ? formatter(value) : value;
    };
    const days = (value: number) => t("days", { value });

    const linkStats = (maxFileSize?: number, maxLifetime?: number, maxDownloads?: number): Stat[] => [
        { label: t("statFileSize"), value: show(maxFileSize, formatSize) },
        { label: t("statLifetime"), value: show(maxLifetime, days) },
        { label: t("statDownloads"), value: show(maxDownloads) },
    ];

    const accountStats = (maxFileSize?: number, maxLifetime?: number, maxDownloads?: number, maxTransfers?: number): Stat[] => [
        ...linkStats(maxFileSize, maxLifetime, maxDownloads),
        { label: t("statTransfers"), value: show(maxTransfers) },
    ];

    const isCurrentPlan = (plan: Plan) => currentPlan === plan;

    // Only meaningful while still on premium
    const isCancelling = currentPlan === "premium" && !!currentPeriodEnd;

    const formattedPeriodEnd = currentPeriodEnd
        ? new Date(currentPeriodEnd).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
        })
        : null;

    const chipSx = {
        alignSelf: "flex-start",
        fontWeight: 600,
        backgroundColor: "#fff1f8",
        border: "1px solid #e7bfd7",
        color: "#7a4a66",
    };

    const cancellingChipSx = {
        ...chipSx,
        backgroundColor: "#fff4e5",
        border: "1px solid #f0c987",
        color: "#8a5a00",
    };

    const priceText = (text: ReactNode) => (
        <Typography variant="h4" component="p" sx={{ color: "primary.main", fontWeight: 700 }}>
            {text}
        </Typography>
    );

    // Logged-out users to register page, logged-in users to checkout for selected plan
    const handlePlanAction = (plan: Plan) => {
        if (!isLoggedIn) {
            navigate("/register");
            return;
        }
        onSelectPlan?.(plan);
    };

    const planButton = (plan: Plan) => (
        <Button variant={plan === "premium" ? "contained" : "outlined"} fullWidth onClick={() => handlePlanAction(plan)}>
            {!isLoggedIn ? t("auth:createAccount") : plan === "user" ? t("switchFree") : t("upgradePremium")}
        </Button>
    );

    const freePrice = config?.price_connected;

    return (
        <Box
            sx={{
                width: "100%",
                maxWidth: maxWidthPage,
                mx: "auto",
                py: { xs: 2.5, md: 6 },
                px: { xs: 2, md: 4 },
                backgroundColor: "#fff7fb",
                borderRadius: 4,
                border: "1px solid #f1e7ee",
                boxShadow: "0 18px 40px rgba(83, 24, 60, 0.08)",
            }}
        >
            <Box sx={{ textAlign: "center", mb: 4 }}>
                <Typography id={headingId} variant="h4" component="h2" sx={{ fontWeight: 700, mb: 1, fontSize: { xs: "1.5rem", md: "2.125rem" } }}>
                    {t("pageTitle")}
                </Typography>
                <Typography variant="body2" sx={{ color: "#7a6474" }}>
                    {t("pageSubtitle")}
                </Typography>
            </Box>

            <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "stretch", gap: 2 }}>

                {/* Link transfer */}
                <PlanTile
                    title={t("linkTransfer")}
                    price={priceText(t("free"))}
                    tagline={t("linkTagline")}
                    stats={linkStats(config?.max_file_size_link, config?.max_lifetime_link, config?.max_downloads_link)}
                    features={[t("encryption"), t("noSignUp")]}
                    action={!isLoggedIn && (
                        <Button variant="outlined" fullWidth onClick={() => navigate("/register")}>
                            {t("getStarted")}
                        </Button>
                    )}
                />

                {/* Free account */}
                <PlanTile
                    title={t("freeAccount")}
                    price={priceText(freePrice ? `${show(freePrice)} ${t("perMonth")}` : t("free"))}
                    tagline={t("freeTagline")}
                    stats={accountStats(
                        config?.max_file_size_connected,
                        config?.max_lifetime_connected,
                        config?.max_downloads_connected,
                        config?.max_transfer_month_connected,
                    )}
                    inherits={t("linkTransfer")}
                    features={t("accountFeatures", { returnObjects: true }) as string[]}
                    status={
                        isCancelling ? <Chip label={t("starts", { date: formattedPeriodEnd })} size="small" sx={cancellingChipSx} />
                            : isCurrentPlan("user") ? <Chip label={t("currentPlan")} size="small" sx={chipSx} />
                                : null
                    }
                    action={
                        isCancelling ? (
                            <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                {t("moveAutomatically")}
                            </Typography>
                        ) : !isCurrentPlan("user") && planButton("user")
                    }
                />

                {/* Premium account */}
                <PlanTile
                    highlighted
                    badge={
                        <Chip
                            label={t("recommended")}
                            size="small"
                            sx={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", backgroundColor: "primary.main", color: "white", fontWeight: 600 }}
                        />
                    }
                    title={t("premiumAccount")}
                    price={priceText(`${show(config?.price_premium)} ${t("perMonth")}`)}
                    tagline={t("premiumTagline")}
                    stats={accountStats(
                        config?.max_file_size_connected_premium,
                        config?.max_lifetime_connected_premium,
                        config?.max_downloads_connected_premium,
                        config?.max_transfer_month_connected_premium,
                    )}
                    inherits={t("freeAccount")}
                    features={t("premiumFeatures", { returnObjects: true }) as string[]}
                    status={
                        isCancelling ? <Chip label={t("ends", { date: formattedPeriodEnd })} size="small" sx={cancellingChipSx} />
                            : isCurrentPlan("premium") ? <Chip label={t("currentPlan")} size="small" sx={chipSx} />
                                : null
                    }
                    action={!isCurrentPlan("premium") && planButton("premium")}
                />

                {/* Enterprise account */}
                <PlanTile
                    title={t("enterprise")}
                    price={<Chip label={t("launchingSoon")} size="small" color="primary" />}
                    tagline={t("enterpriseTagline")}
                    stats={[
                        { label: t("statFileSize"), value: t("custom") },
                        { label: t("statLifetime"), value: t("custom") },
                        { label: t("statDownloads"), value: t("custom") },
                        { label: t("statTransfers"), value: t("custom") },
                    ]}
                    inherits={t("premiumAccount")}
                    features={[t("prioritySupport"), t("dedicatedInfrastructure")]}
                    action={
                        <Button variant="outlined" fullWidth href={`mailto:${emailAddress}`}>
                            {t("contactSales")}
                        </Button>
                    }
                />
            </Box>
        </Box>
    );
}
