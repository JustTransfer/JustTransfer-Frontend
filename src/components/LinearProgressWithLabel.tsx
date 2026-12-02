import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import LinearProgress from "@mui/material/LinearProgress";
import type { LinearProgressProps } from "@mui/material/LinearProgress";
import { useTranslation } from "react-i18next";

import InfoTooltip from "./InfoTooltip";

import { formatSpeed } from "../handlers/utils";

type Props = LinearProgressProps & { value: number; speed?: number };

export default function LinearProgressWithLabel({ value, speed, ...rest }: Props) {
    const { t } = useTranslation("transfer");

    return (
        <Box sx={{ display: "flex", alignItems: "center", width: "100%" }}>
            <Box sx={{ width: "100%", mr: 1 }}>
                <LinearProgress variant="determinate" value={value} {...rest} />
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", minWidth: 35 }}>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {`${Math.round(value)}%`}
                </Typography>
                {!!speed && speed > 0 && (
                    <Box sx={{ display: "inline-flex", ml: 0.25 }}>
                        <InfoTooltip title={formatSpeed(speed)} ariaLabel={t("transferSpeed")} />
                    </Box>
                )}
            </Box>
        </Box>
    );
}