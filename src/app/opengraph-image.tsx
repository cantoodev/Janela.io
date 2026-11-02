import { ImageResponse } from "next/og";

import {
  APP_DESCRIPTION,
  APP_NAME,
} from "@/config/app";

export const alt =
  `${APP_NAME} — jogo diário de futebol`;

export const size = {
  width: 1200,
  height: 630,
};

export const contentType =
  "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #111827 0%, #1f2937 55%, #374151 100%)",
          color: "#ffffff",
          padding: "72px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 32,
            fontWeight: 600,
            opacity: 0.8,
          }}
        >
          Jogo diário de futebol
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 88,
              fontWeight: 800,
              letterSpacing: "-3px",
            }}
          >
            {APP_NAME}
          </div>

          <div
            style={{
              display: "flex",
              maxWidth: 850,
              fontSize: 38,
              lineHeight: 1.25,
              opacity: 0.9,
            }}
          >
            {APP_DESCRIPTION}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 18,
            alignItems: "center",
            fontSize: 28,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 38,
              height: 38,
              borderRadius: 999,
              border: "4px solid #ffffff",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            1
          </div>

          <div
            style={{
              display: "flex",
              width: 140,
              height: 4,
              background: "#ffffff",
              opacity: 0.7,
            }}
          />

          <div
            style={{
              display: "flex",
              width: 38,
              height: 38,
              borderRadius: 999,
              border: "4px solid #ffffff",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            2
          </div>

          <div
            style={{
              display: "flex",
              width: 140,
              height: 4,
              background: "#ffffff",
              opacity: 0.7,
            }}
          />

          <div
            style={{
              display: "flex",
              width: 38,
              height: 38,
              borderRadius: 999,
              border: "4px solid #ffffff",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            3
          </div>
        </div>
      </div>
    ),
    size,
  );
}