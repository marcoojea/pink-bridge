import {
  findingText,
  hasVariedText,
  type ProblemGroup,
  type ReviewState,
} from "@pink-bridge/shared";
import { useLanguage, useTexts } from "../../i18n/index.js";

/** Lo que necesita quien va a tocar el código: regla, norma, selectores y fragmentos. */
export function TechnicalDetails({
  group,
  review,
}: {
  readonly group: ProblemGroup;
  readonly review: ReviewState | undefined;
}) {
  const t = useTexts();
  const [first] = group.findings;
  const language = useLanguage();
  const text = findingText(first, language);
  const varied = hasVariedText(group);

  return (
    <details className="technical">
      <summary>{t.results.technical}</summary>
      <div className="stack">
        <p className="badges">
          <span className={`badge badge-${group.impact}`}>{t.impacts[group.impact]}</span>
          <span className="badge badge-kind">{t.kinds[group.kind]}</span>
          <span className="badge badge-pending">
            {t.findings.yourReview} {t.reviewStatuses[review?.status ?? "pending"]}
          </span>
        </p>
        {!varied && (
          <>
            <h4>{t.findings.meaning}</h4>
            <p>{text.description}</p>
          </>
        )}
        <h4>{t.findings.wcagTitle}</h4>
        <p>
          {first.wcagReferences.length > 0
            ? t.findings.wcag(first.wcagReferences.join(", "))
            : t.findings.noWcag}
        </p>
        <h4>{t.findings.fix}</h4>
        <p>{text.recommendation}</p>
        {first.helpUrl !== null && (
          <p>
            <a href={first.helpUrl} target="_blank" rel="noopener noreferrer">
              {t.findings.helpLink}
            </a>
          </p>
        )}
        <h4>{t.findings.location}</h4>
        <p className="hint">{t.findings.locationHint}</p>
        {group.findings.map((finding) => (
          <div key={finding.id} className="stack">
            {(finding.pageUrl !== undefined || finding.viewport !== undefined) && (
              <p className="technical-place">
                {[finding.pageUrl, finding.viewport && t.results.size[finding.viewport]]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {varied && <p>{findingText(finding, language).description}</p>}
            <p className="hint">{t.findings.affected(finding.affectedNodeCount)}</p>
            {finding.nodes.length < finding.affectedNodeCount && (
              <p className="hint">
                {t.findings.truncated(finding.nodes.length, finding.affectedNodeCount)}
              </p>
            )}
            <ol className="node-list">
              {finding.nodes.map((node, index) => (
                <li key={node.id}>
                  <p>
                    {t.findings.element(index + 1)} <code>{node.selector}</code>
                  </p>
                  {node.evidence.map((item) => (
                    <div key={`${node.id}-${item.type}`}>
                      {item.type === "html_snippet" ? (
                        <pre>
                          <code>{item.content}</code>
                        </pre>
                      ) : (
                        // axe-core solo da este resumen en inglés.
                        <p className="hint" lang="en">
                          {item.content}
                        </p>
                      )}
                      {item.redacted && <p className="hint">{t.findings.redacted}</p>}
                    </div>
                  ))}
                </li>
              ))}
            </ol>
          </div>
        ))}
        <p className="hint">{t.findings.footer}</p>
      </div>
    </details>
  );
}
