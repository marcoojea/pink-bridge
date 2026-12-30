import {
  comparisonLimitationsIn,
  errorMessageFor,
  type AnalysisSummary,
} from "@pink-bridge/shared";
import { count, type Texts } from "./es.js";

const ruleNames: Readonly<Record<string, string>> = {
  "image-alt": "Image without a description",
  "button-name": "Button without a name",
  "link-name": "Link without text",
  "color-contrast": "Text with low contrast",
  "heading-order": "Headings out of order",
  label: "Field without a label",
  "html-has-lang": "Page without a declared language",
  "document-title": "Page without a title",
  list: "Badly built list",
  region: "Content outside regions",
  "landmark-one-main": "Main content is missing",
  "page-has-heading-one": "Main heading is missing",
  "duplicate-id": "Repeated ids",
  "aria-allowed-attr": "ARIA attribute not allowed",
};

/** Respuestas de la API y del cliente, por código: el mensaje que llega está en español. */
const apiErrors: Readonly<Record<string, string>> = {
  network_error: "Could not connect to the server.",
  invalid_response: "The server response does not have the expected format.",
  unexpected: "The server returned an unexpected response.",
  read_only: "This demo is read-only.",
  unauthorized: "You need an access token to use this server.",
  rate_limited: "You have asked for too many checks in a row. Wait a minute and try again.",
  queue_full: "There are too many checks waiting. Try again later.",
  not_found: "We could not find it. It may no longer exist.",
  validation_error: "The request is not valid. Check the details and try again.",
  report_unavailable: "The report is only available for completed checks.",
  analysis_not_completed: "Only completed checks can be compared.",
  incompatible_analyses: "Only checks of the same address can be compared.",
};
const UNEXPECTED = "Something went wrong. Try again in a moment.";

function summarySentence(summary: AnalysisSummary | null): string {
  if (summary === null) {
    return "There are no results yet.";
  }
  const { automaticFindings, needsReview, byImpact } = summary;
  if (automaticFindings === 0 && needsReview === 0) {
    return "We found no automatic problems. That does not guarantee the page is accessible: some checks need a person.";
  }
  const parts: string[] = [];
  if (automaticFindings > 0) {
    parts.push(`We found ${count(automaticFindings, "automatic problem", "automatic problems")}.`);
    const severe = byImpact.critical + byImpact.serious;
    if (severe > 0) {
      parts.push(
        `${count(severe, "is critical or serious", "are critical or serious")}. Start with ${severe === 1 ? "that one" : "those"}.`,
      );
    }
  }
  if (needsReview > 0) {
    parts.push(
      `${count(needsReview, "point also needs", "points also need")} to be reviewed by a person.`,
    );
  }
  return parts.join(" ");
}

export const en: Texts = {
  locale: "en-GB",
  impacts: {
    critical: "Critical",
    serious: "Serious",
    moderate: "Moderate",
    minor: "Minor",
    unknown: "Unclassified",
  },
  impactHelp: {
    critical: "Stops people from using that part of the page.",
    serious: "Makes it very hard to use.",
    moderate: "Gets in the way, but it can be used.",
    minor: "A small detail worth fixing.",
    unknown: "The tool could not rate how severe it is.",
  },
  statuses: {
    queued: "Queued",
    running: "In progress",
    completed: "Completed",
    failed: "Not completed",
  },
  stages: {
    validating: "Checking the address",
    preparing_browser: "Opening the page in an isolated browser",
    navigating: "Loading the page",
    running_checks: "Looking for accessibility problems",
    processing_results: "Sorting the results",
    saving_report: "Saving the check",
    completed: "Check finished",
  },
  kinds: { automatic: "Automatic problem", needs_review: "For manual review" },
  reviewStatuses: {
    pending: "Not reviewed",
    reviewed: "Reviewed",
    accepted: "Accepted, will not be fixed",
    fixed: "Fixed (not verified)",
  },
  viewports: { mobile: "mobile", tablet: "tablet", desktop: "desktop" },
  ruleTitle: (ruleId) => ruleNames[ruleId] ?? `Technical rule ${ruleId}`,

  common: {
    backHome: "Back to the home page",
    loading: "Loading…",
    page: "Page: ",
    unexpectedError: UNEXPECTED,
    apiError: (code, message) => {
      const known = apiErrors[code];
      if (known !== undefined) {
        return known;
      }
      const translated = errorMessageFor(code, message, "en");
      return translated === message ? UNEXPECTED : translated;
    },
  },

  app: {
    description: "Pink Bridge: web accessibility audits and QA reports.",
    skip: "Skip to content",
    nav: "Main",
    check: "New check",
    history: "Checks",
    limits: "It finds some of the problems. It does not certify that a website meets the rules.",
    demo: "Demo with sample data. It is read-only: you cannot run or save anything.",
    notFoundTitle: "We could not find this page",
    notFoundText: "The address may be mistyped, or the page may no longer exist.",
  },

  access: {
    title: "Access token",
    saved: "Access token saved",
    label: "Only if the API requires it",
    save: "Save in this tab",
  },

  home: {
    title: "Can everyone use your website?",
    lead: "We show you what fails, who it affects and how to fix it. No technical words.",
    urlLabel: "Your website address",
    urlPlaceholder: "https://yourwebsite.com",
    urlErrors: {
      empty: "Type the address of the page you want to check.",
      invalid:
        "This does not look like a web address. Start with https:// and type the rest, for example https://example.com",
      protocol: "Only web pages can be checked. The address must start with https:// or http://",
    },
    site: "Check other pages too",
    siteHint:
      "Follows the links on your site and looks at each page on mobile, tablet and desktop. Slower. It never submits forms.",
    maxPages: "Maximum number of pages (1 to 10)",
    submitting: "Checking…",
    submit: "Check",
    noScreenshots: "Do not save screenshots",
    screenshotsHint: "Screenshots are saved only on this computer.",
    example: "See an example",
    opening: "Opening…",
    useIt: "Use it with my website",
    heardBefore: "People who cannot see the screen hear",
    heard: "“Button”",
    heardAfter: "and cannot tell that it is for searching.",
  },

  glossary: {
    title: "What do these words mean?",
    terms: [
      ["Check", "One look at a page at a given moment. The API calls it an “analysis”."],
      [
        "Automatic problem",
        "A failure the tool can confirm on its own, such as an image without a description.",
      ],
      [
        "For manual review",
        "Something the tool cannot decide. A person has to look at it to know whether the page passes.",
      ],
      [
        "Severity",
        "How much it gets in the way. Critical stops people from using that part; serious makes it very hard; moderate is annoying; minor is a detail.",
      ],
      [
        "Screen reader",
        "A program that reads the page aloud. It is used by blind people and people with low vision.",
      ],
      ["WCAG", "The international web accessibility guidelines. Level AA is the usual target."],
      [
        "Element",
        "A specific part of the page where the problem was found, such as a button or an image.",
      ],
      ["Selector", "A technical path that locates the element in the page code. For developers."],
      ["Technical rule", "The internal name of the axe-core check, for example image-alt."],
      [
        "Screen sizes",
        "Mobile (390 pixels), tablet (768) and desktop (1280). Each size can show different problems.",
      ],
    ],
  },

  analysis: {
    openErrorTitle: "This check could not be opened",
    openingTitle: "Opening the check",
    openingText: "One moment, we are loading the information.",
    failedTitle: "The check could not be completed",
    failedUnknown: "The check ended with an error.",
    failedHint:
      "An unfinished check does not mean the page has no problems: it could not be tested. You can try again.",
    errorCode: "Technical code:",
    checkAnother: "Check another page",
    resultsTitle: "Results of the check",
    summarySentence,
    disclaimer:
      "Pink Bridge helps you find problems. It does not certify that the page meets WCAG, and it does not replace testing with people who use assistive technology.",
    nextTitle: "What to do now",
    nextSteps: [
      "Go through the problems, starting with the critical ones. Use the “Severity” filter in the list below.",
      "Fix them in your project. If you use a coding assistant, download the instructions for it.",
      "Check the page again to make sure the problems are gone.",
    ],
    saveTitle: "Save or share",
    reportHtml: "Report to share (HTML)",
    reportHtmlHint: "Opens in any browser. Send it to your team.",
    reportHtmlFile: "report",
    reportJson: "Full data (JSON)",
    reportJsonHint: "For programs that need to process the results.",
    reportJsonFile: "data",
    prompts: "Instructions for a coding assistant (Markdown)",
    promptsHint: "Use them to ask Claude Code or Codex to fix the problems.",
    promptsFile: "instructions",
    downloadFailed: "The download failed. Check the access token.",
    metaUrl: "Page checked",
    metaStatus: "Status",
    metaDate: "Date",
    metaDuration: "Time taken",
    metaEngine: "Checking engine",
    progressTitle: "We are checking the page",
    progressLead: "This takes a few seconds. You do not need to do anything while you wait.",
    queued: "Queued, waiting for its turn",
    stageDone: "done",
    stageCurrent: "in progress",
    stagePending: "pending",
  },

  prompt: {
    copy: "Copy instructions for the assistant",
    copied: "Instructions copied. Paste them into Claude Code or Codex.",
    noClipboard: "This browser does not allow copying to the clipboard.",
    copyFailed: "The text could not be copied automatically.",
    copyByHand: "Select the text below and copy it with Ctrl+C or Cmd+C.",
    textLabel: "Instructions for the assistant",
    downloadHint: "Download the file with the link above.",
    fileSuffix: "agent",
    file: "FILE",
    terminalTitle: "How to use them from the terminal",
    terminalBefore: "First download the file",
    terminalMiddle:
      "Then, in the terminal and inside the folder of the project you want to fix, replace",
    terminalAfter: "with the path to that file and run one of these commands.",
    warning:
      "The instructions include text from the website that was checked. Review every change the assistant proposes before accepting it.",
  },

  summary: {
    title: "Summary in numbers",
    automatic: "Automatic problems",
    affected: "Affected parts of the page",
    review: "For manual review",
    passed: "Checks it did pass",
    hint: "The same problem can affect several parts of the page.",
    bySeverity: "By severity",
    none: "No automatic problems were found.",
  },

  findings: {
    title: "Problems found",
    loading: "Loading the list of problems…",
    none: "We found no automatic problems and no checks waiting for review.",
    intro: "Each card is a problem. Press “See how to fix it” to see where it is and what to do.",
    filters: "Show only",
    kind: "Type of problem",
    allKinds: "All",
    impact: "Severity",
    allImpacts: "All",
    rule: "Technical rule (for developers)",
    allRules: "All",
    showing: (visible, total) =>
      `Showing ${String(visible)} of ${count(total, "problem", "problems")}.`,
    noMatch: "No problems match these filters.",
    clear: "Clear filters",
    where: "Where:",
    affected: (value) => count(value, "affected element", "affected elements"),
    show: "See how to fix it",
    hide: "Hide",
    detailTitle: "How to fix:",
    yourReview: "Your review:",
    needsReviewHelp:
      "The tool cannot decide this on its own. A person has to check whether the page passes.",
    meaning: "What it means",
    wcagTitle: "Related WCAG criterion",
    wcag: (references) =>
      `WCAG ${references}. These are the international web accessibility guidelines.`,
    noWcag: "It is not tied to a specific WCAG criterion: it is a best practice.",
    fix: "How to fix it",
    helpLink: "Read about this rule (opens in a new tab)",
    location: "Where it is",
    locationHint:
      "Each element is a specific part of the page. The selector helps you find it in the code.",
    truncated: (shown, total) => `Showing the first ${String(shown)} of ${String(total)} elements.`,
    element: (position) => `Element ${String(position)}. Selector:`,
    redacted: "Some sensitive values have been hidden.",
    footer:
      "This list shows what the check found. Your follow-up is saved separately and does not change the result.",
  },

  results: {
    headline: {
      blocks: (n: number): string =>
        `${count(n, "thing stops", "things stop")} people from using this site`,
      hard: (n: number): string =>
        `${count(n, "thing makes", "things make")} this site hard to use`,
      annoying: (n: number): string => `${count(n, "detail", "details")} to improve`,
      unknown: (n: number): string => `${count(n, "detail", "details")} to improve`,
      none: (): string => "We found no automatic problems",
    },
    rest: (n: number): string =>
      n === 1
        ? "One more thing makes it less comfortable."
        : `${String(n)} more things make it less comfortable.`,
    toReview: (n: number): string =>
      n === 1
        ? "One point needs a person to look at it."
        : `${String(n)} points need a person to look at them.`,
    level: {
      blocks: "Stops people using it",
      hard: "Makes it hard to use",
      annoying: "A bit annoying",
      unknown: "Severity not rated",
    },
    listTitle: "Problems, from most to least serious",
    reviewTitle: "For a person to look at",
    showing: (visible: number, total: number): string =>
      `Showing ${String(visible)} of ${count(total, "problem", "problems")}.`,
    captureTitle: "Screenshot of the page",
    captureHint: "Choose a number to see what’s wrong there.",
    captureAlt: (size: string, page: string): string => `Screenshot of ${page} on ${size}`,
    captureScroll: "Scrollable screenshot of the page",
    captureLoading: "Loading the screenshot…",
    captureFailed: "The screenshot could not be loaded.",
    captureNone: "This check has no screenshots.",
    chooseCapture: "Page and size",
    size: { mobile: "Mobile", tablet: "Tablet", desktop: "Desktop" },
    pin: (n: number, title: string): string => `${String(n)}: ${title}`,
    detailImage: (title: string): string => `Close-up of the screenshot: ${title}`,
    wholePage: "It affects the whole page.",
    notVisible: "It can’t be marked on the screenshot: it’s hidden or outside it.",
    now: { heard: "Now you hear", seen: "Now you see", outline: "Outline now" },
    fixed: "Fixed, for example",
    howToFix: "How to fix it.",
    where: "Where it happens.",
    onlyIn: { mobile: "Only on mobile", tablet: "Only on tablet", desktop: "Only on desktop" },
    everySize: "On every size checked",
    technical: "Details for developers",
    followUp: "Record my follow-up",
    followUpHint: "It is saved for every place where this problem appears.",
    share: "Share report",
    includeCaptures: "Include the screenshots",
    capturesWarning:
      "Screenshots may show data from the page, such as names or prices. Look at them before you share the report.",
    downloadReport: "Download report",
    more: "More options",
    deleteCaptures: "Delete the screenshots",
    deleteHint:
      "The images from this check are deleted and can’t be recovered. The problems and your follow-up stay.",
    deleteConfirm: "Yes, delete the screenshots",
    deleteCancel: "No, keep them",
    deleting: "Deleting…",
    deleted: "The screenshots have been deleted.",
    dataTitle: "About this check",
  },

  review: {
    options: {
      pending: "I have not looked at it yet",
      reviewed: "I have reviewed it",
      accepted: "I accept it as it is, I will not fix it",
      fixed: "I have already fixed it",
    },
    title: "Your follow-up",
    hint: "It lets your team know how this problem is going. It does not change the result of the check.",
    status: "Where are you with this?",
    note: "Note (optional)",
    fixedNotice:
      "Pink Bridge does not verify on its own that the problem is fixed. To confirm it, check the page again once you have made the change.",
    saving: "Saving…",
    save: "Save my follow-up",
    saved: "Your follow-up has been saved.",
    lastSaved: "Last saved:",
  },

  history: {
    title: "Checks",
    lead: "Every check you run is saved here. You can open one, repeat it or compare two.",
    hint: "Repeating a check creates a new one. The previous one stays as it was, so you can see how the page changes over time.",
    loading: "Loading your checks…",
    empty: "You have not checked any page yet.",
    first: "Check my first page",
    automatic: (value) => count(value, "automatic problem", "automatic problems"),
    repeat: "Repeat check",
    repeatOf: (url) => `Repeat check of ${url}`,
    comparePrevious: "Compare with previous",
    comparePreviousOf: (url, date) => `Compare with previous: ${url}, ${date}`,
    pages: "History pages",
    previous: "Previous",
    next: "Next",
    position: (page, total) => `Page ${String(page)} of ${String(total)}`,
  },

  compareForm: {
    title: "Want to see what changed?",
    hint: "Choose two completed checks of the same page. We will tell you which problems are new, which are gone and which are still there.",
    first: "First check (the older one)",
    second: "Second check (the more recent one)",
    choose: "Choose…",
    submit: "Compare",
  },

  comparison: {
    matches: {
      exact: "Same problem, same part of the page",
      approximate: "It looks like the same problem, but in another position",
    },
    affected: (value) => `${count(value, "part", "parts")} of the page affected`,
    errorTitle: "The checks could not be compared",
    backToHistory: "Back to my checks",
    loadingTitle: "Comparing the checks",
    loading: "Working out the differences…",
    title: "What changed",
    notice:
      "“Resolved” means the problem no longer appears in the most recent check. It does not mean the fix has been verified: confirm it by reviewing the page.",
    summary: "Summary of changes",
    newTitle: "New problems",
    newHint: "They are in the most recent check and were not in the previous one.",
    newEmpty: "There are no new problems.",
    resolvedTitle: "Resolved (not verified)",
    resolvedHint: "They were in the previous check and no longer appear.",
    resolvedEmpty: "No problems have stopped appearing.",
    persistentTitle: "Still there",
    persistentHint: "They appear in both checks: they have not been fixed yet.",
    persistentEmpty: "No problem is still there.",
    automaticDelta: "Change in automatic problems",
    affectedDelta: "Change in affected parts",
    limits: "Limits of this comparison",
    limitations: (fromApi) => comparisonLimitationsIn(fromApi, "en"),
  },
};
