import { ImageResponse } from "next/og";

import {
  APP_DESCRIPTION,
  APP_NAME,
} from "@/config/app";

export const alt =
  `${APP_NAME} — descubra o jogador pela trajetória da carreira`;

export const size = {
  width: 1200,
  height: 630,
};

export const contentType =
  "image/png";

function RouteNode({
  x,
  y,
  label,
  active = false,
}: {
  x: number;
  y: number;
  label: string;
  active?: boolean;
}) {
  return (
    <div
      style={{
        position:
          "absolute",
        left:
          x,
        top:
          y,
        width:
          58,
        height:
          58,
        borderRadius:
          999,
        display:
          "flex",
        alignItems:
          "center",
        justifyContent:
          "center",
        border:
          active
            ? "3px solid #34d399"
            : "2px solid rgba(255,255,255,0.28)",
        background:
          active
            ? "#10b981"
            : "#111827",
        color:
          active
            ? "#052e22"
            : "#ffffff",
        fontSize:
          20,
        fontWeight:
          800,
        boxShadow:
          active
            ? "0 0 0 8px rgba(16,185,129,0.12)"
            : "none",
      }}
    >
      {label}
    </div>
  );
}

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          position:
            "relative",
          width:
            "100%",
          height:
            "100%",
          display:
            "flex",
          overflow:
            "hidden",
          background:
            "linear-gradient(135deg, #070b10 0%, #0b1118 48%, #0f1722 100%)",
          color:
            "#f8fafc",
          padding:
            "64px 68px",
        }}
      >
        <div
          style={{
            position:
              "absolute",
            width:
              520,
            height:
              520,
            borderRadius:
              999,
            right:
              -150,
            top:
              -190,
            background:
              "radial-gradient(circle, rgba(16,185,129,0.20) 0%, rgba(16,185,129,0.05) 48%, rgba(16,185,129,0) 72%)",
            display:
              "flex",
          }}
        />

        <div
          style={{
            position:
              "absolute",
            width:
              420,
            height:
              420,
            borderRadius:
              999,
            left:
              -170,
            bottom:
              -250,
            background:
              "radial-gradient(circle, rgba(52,211,153,0.10) 0%, rgba(52,211,153,0) 72%)",
            display:
              "flex",
          }}
        />

        <div
          style={{
            position:
              "absolute",
            inset:
              0,
            opacity:
              0.08,
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)",
            backgroundSize:
              "42px 42px",
            display:
              "flex",
          }}
        />

        <div
          style={{
            position:
              "relative",
            zIndex:
              2,
            width:
              "57%",
            height:
              "100%",
            display:
              "flex",
            flexDirection:
              "column",
            justifyContent:
              "space-between",
          }}
        >
          <div
            style={{
              display:
                "flex",
              alignItems:
                "center",
              gap:
                14,
            }}
          >
            <div
              style={{
                width:
                  44,
                height:
                  44,
                borderRadius:
                  14,
                display:
                  "flex",
                alignItems:
                  "center",
                justifyContent:
                  "center",
                border:
                  "1px solid rgba(52,211,153,0.35)",
                background:
                  "rgba(16,185,129,0.12)",
              }}
            >
              <div
                style={{
                  width:
                    22,
                  height:
                    22,
                  display:
                    "flex",
                  alignItems:
                    "center",
                  justifyContent:
                    "center",
                  borderRadius:
                    999,
                  border:
                    "2px solid #34d399",
                  color:
                    "#34d399",
                  fontSize:
                    12,
                  fontWeight:
                    800,
                }}
              >
                J
              </div>
            </div>

            <div
              style={{
                display:
                  "flex",
                fontSize:
                  31,
                fontWeight:
                  800,
                letterSpacing:
                  "-1px",
              }}
            >
              {APP_NAME}
            </div>

            <div
              style={{
                display:
                  "flex",
                alignItems:
                  "center",
                marginLeft:
                  8,
                borderRadius:
                  999,
                border:
                  "1px solid rgba(255,255,255,0.10)",
                background:
                  "rgba(255,255,255,0.05)",
                padding:
                  "7px 13px",
                color:
                  "#94a3b8",
                fontSize:
                  15,
                fontWeight:
                  700,
              }}
            >
              JOGO DIÁRIO
            </div>
          </div>

          <div
            style={{
              display:
                "flex",
              flexDirection:
                "column",
            }}
          >
            <div
              style={{
                display:
                  "flex",
                color:
                  "#34d399",
                fontSize:
                  17,
                fontWeight:
                  800,
                letterSpacing:
                  "3px",
                textTransform:
                  "uppercase",
                marginBottom:
                  18,
              }}
            >
              FUTEBOL · MEMÓRIA · GEOGRAFIA
            </div>

            <div
              style={{
                display:
                  "flex",
                flexDirection:
                  "column",
                fontSize:
                  67,
                lineHeight:
                  0.98,
                fontWeight:
                  900,
                letterSpacing:
                  "-3.8px",
              }}
            >
              <div
                style={{
                  display:
                    "flex",
                }}
              >
                Reconheça o craque
              </div>

              <div
                style={{
                  display:
                    "flex",
                  color:
                    "#94a3b8",
                }}
              >
                só pelo caminho.
              </div>
            </div>

            <div
              style={{
                display:
                  "flex",
                marginTop:
                  25,
                maxWidth:
                  610,
                color:
                  "#cbd5e1",
                fontSize:
                  24,
                lineHeight:
                  1.38,
              }}
            >
              {APP_DESCRIPTION}
            </div>
          </div>

          <div
            style={{
              display:
                "flex",
              gap:
                10,
            }}
          >
            {[
              "Daily",
              "6 tentativas",
              "300 jogadores",
            ].map(
              (item) => (
                <div
                  key={
                    item
                  }
                  style={{
                    display:
                      "flex",
                    alignItems:
                      "center",
                    borderRadius:
                      999,
                    border:
                      "1px solid rgba(255,255,255,0.12)",
                    background:
                      "rgba(255,255,255,0.045)",
                    padding:
                      "9px 14px",
                    color:
                      "#cbd5e1",
                    fontSize:
                      15,
                    fontWeight:
                      700,
                  }}
                >
                  {item}
                </div>
              ),
            )}
          </div>
        </div>

        <div
          style={{
            position:
              "relative",
            zIndex:
              2,
            width:
              "43%",
            height:
              "100%",
            display:
              "flex",
            alignItems:
              "center",
            justifyContent:
              "flex-end",
          }}
        >
          <div
            style={{
              position:
                "relative",
              width:
                430,
              height:
                450,
              display:
                "flex",
              borderRadius:
                34,
              border:
                "1px solid rgba(255,255,255,0.12)",
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.025) 100%)",
              boxShadow:
                "0 24px 80px rgba(0,0,0,0.35)",
              overflow:
                "hidden",
            }}
          >
            <div
              style={{
                position:
                  "absolute",
                left:
                  28,
                top:
                  26,
                display:
                  "flex",
                flexDirection:
                  "column",
              }}
            >
              <div
                style={{
                  display:
                    "flex",
                  color:
                    "#94a3b8",
                  fontSize:
                    13,
                  fontWeight:
                    800,
                  letterSpacing:
                    "2px",
                }}
              >
                TRAJETÓRIA
              </div>

              <div
                style={{
                  display:
                    "flex",
                  marginTop:
                    5,
                  fontSize:
                    25,
                  fontWeight:
                    800,
                }}
              >
                Quem é este jogador?
              </div>
            </div>

            <div
              style={{
                position:
                  "absolute",
                left:
                  78,
                top:
                  137,
                width:
                  276,
                height:
                  3,
                background:
                  "linear-gradient(90deg, rgba(52,211,153,0.22), #34d399 42%, rgba(255,255,255,0.20) 100%)",
                transform:
                  "rotate(29deg)",
                transformOrigin:
                  "left center",
                display:
                  "flex",
              }}
            />

            <div
              style={{
                position:
                  "absolute",
                left:
                  116,
                top:
                  250,
                width:
                  226,
                height:
                  3,
                background:
                  "linear-gradient(90deg, #34d399 0%, rgba(255,255,255,0.22) 100%)",
                transform:
                  "rotate(-31deg)",
                transformOrigin:
                  "left center",
                display:
                  "flex",
              }}
            />

            <RouteNode
              x={
                48
              }
              y={
                112
              }
              label="1"
            />

            <RouteNode
              x={
                184
              }
              y={
                182
              }
              label="2"
              active
            />

            <RouteNode
              x={
                321
              }
              y={
                264
              }
              label="3"
            />

            <div
              style={{
                position:
                  "absolute",
                left:
                  42,
                right:
                  42,
                bottom:
                  30,
                display:
                  "flex",
                alignItems:
                  "center",
                justifyContent:
                  "space-between",
                borderRadius:
                  18,
                border:
                  "1px solid rgba(255,255,255,0.10)",
                background:
                  "rgba(4,9,15,0.72)",
                padding:
                  "15px 18px",
              }}
            >
              <div
                style={{
                  display:
                    "flex",
                  flexDirection:
                    "column",
                }}
              >
                <div
                  style={{
                    display:
                      "flex",
                    color:
                      "#94a3b8",
                    fontSize:
                      12,
                    fontWeight:
                      700,
                  }}
                >
                  DESAFIO DIÁRIO
                </div>

                <div
                  style={{
                    display:
                      "flex",
                    marginTop:
                      2,
                    fontSize:
                      18,
                    fontWeight:
                      800,
                  }}
                >
                  Descubra em até 6 palpites
                </div>
              </div>

              <div
                style={{
                  width:
                    38,
                  height:
                    38,
                  borderRadius:
                    12,
                  background:
                    "#10b981",
                  color:
                    "#052e22",
                  display:
                    "flex",
                  alignItems:
                    "center",
                  justifyContent:
                    "center",
                  fontSize:
                    19,
                  fontWeight:
                    900,
                }}
              >
                →
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
