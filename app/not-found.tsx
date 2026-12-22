import Link from "next/link";
import { ScoreTower } from "@/components/ScaleTower";

export default function NotFound() {
  return (
    <div className="not-found">
      <ScoreTower score={null} />
      <h1 className="display">Nothing stands on this plot</h1>
      <p>We couldn’t find that asset or page. The ticker may be misspelled, or the asset may not be in the catalog.</p>
      <Link href="/#markets" className="btn btn-primary">Back to the research desk</Link>
    </div>
  );
}
