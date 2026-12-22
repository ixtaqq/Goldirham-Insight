import { FACTORS } from "@/lib/explorer";
import type { Scores } from "@/lib/types";
import { ScoreTower } from "./ScaleTower";

/** The three editorial scores drawn to scale against a frame that marks 10. */
export function ScoreTowers({ scores }: { scores: Scores }) {
  return (
    <dl className="score-towers">
      {FACTORS.map(({ key, label }) => (
        <div key={key} className="score">
          <dt className="score-label">{label}</dt>
          <dd className="score-value"><span>{scores[key].toFixed(1)}</span></dd>
          <ScoreTower score={scores[key]} lead />
        </div>
      ))}
    </dl>
  );
}
