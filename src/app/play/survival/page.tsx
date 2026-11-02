import { AuthenticatedGameShell } from "@/components/game/AuthenticatedGameShell";
import { SurvivalBoard } from "@/components/game/SurvivalBoard";
import playersData from "@/data/players.json";
import {
  playersSchema,
} from "@/lib/game/schema";

export const instant = false;

const players =
  playersSchema.parse(
    playersData,
  );

export default function SurvivalPage() {
  return (
    <AuthenticatedGameShell
      totalPlayers={
        players.length
      }
    >
      <SurvivalBoard
        players={
          players
        }
      />
    </AuthenticatedGameShell>
  );
}