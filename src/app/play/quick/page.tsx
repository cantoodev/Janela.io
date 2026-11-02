import { QuickBoard } from "@/components/game/QuickBoard";
import { AuthenticatedGameShell } from "@/components/game/AuthenticatedGameShell";
import playersData from "@/data/players.json";
import {
  playersSchema,
} from "@/lib/game/schema";

export const instant = false;

const players =
  playersSchema.parse(
    playersData,
  );

export default function QuickPage() {
  return (
    <AuthenticatedGameShell
      totalPlayers={
        players.length
      }
    >
      <QuickBoard
        players={
          players
        }
      />
    </AuthenticatedGameShell>
  );
}