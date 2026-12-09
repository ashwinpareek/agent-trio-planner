import type { Breakdown, ReviewRound } from "@/lib/types";

function roundStamp(round: ReviewRound, isLast: boolean): string {
  if (round.approved) return "APPROVED";
  return isLast ? "NEEDS ATTENTION" : "SENT BACK";
}

/** Mastermind's steps, then every Devil's Advocate round with its issues and Workhorse's fixes. */
export function ReviewTrail({ breakdown, rounds }: { breakdown: Breakdown; rounds: ReviewRound[] }) {
  return (
    <div className="rounds">
      <div className="round">
        <div className="round-head">
          <strong>Mastermind&apos;s steps</strong>
        </div>
        <ol className="steps">
          {breakdown.steps.map((step) => (
            <li key={step.id}>
              <strong>{step.title}</strong> <span className="notice">→ Workhorse · {step.deliverable}</span>
            </li>
          ))}
        </ol>
        {breakdown.assumptions.length > 0 && <p className="notice">Assumptions: {breakdown.assumptions.join(" · ")}</p>}
      </div>

      {rounds.map((round, idx) => (
        <div className="round" key={round.round}>
          <div className="round-head">
            <strong>
              Devil&apos;s Advocate · draft {round.round}{" "}
              <span className="notice">{round.aiReviewed ? "· code checks + AI review" : "· code checks only"}</span>
            </strong>
            <span className={`stamp ${round.approved ? "stamp-approved" : "stamp-rejected"}`}>
              {roundStamp(round, idx === rounds.length - 1)}
            </span>
          </div>
          {round.issues.length === 0 ? (
            <p className="notice">No issues found.</p>
          ) : (
            <ul className="issue-list">
              {round.issues.map((issue, n) => (
                <li key={`${issue.code}-${n}`} className="issue">
                  <div>
                    <span className={`badge badge-${issue.severity}`}>{issue.severity}</span>{" "}
                    <span className="notice">
                      {issue.source === "rule" ? "code check" : "AI review"} · {issue.area}
                    </span>
                  </div>
                  <div>{issue.message}</div>
                  <div className="issue-fix">Fix: {issue.fix}</div>
                </li>
              ))}
            </ul>
          )}
          {round.changes.length > 0 && (
            <div className="changes">
              <span className="mono">Workhorse changed</span>
              <ul>
                {round.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
